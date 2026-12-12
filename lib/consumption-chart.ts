import type { ConsumptionPoint } from "./eco2mix";

// Coordinates are percentages (0-100) of the plot area: the SVG uses
// viewBox="0 0 100 100" and the HTML labels use the same values for left/top.
export type ChartPoint = ConsumptionPoint & { x: number; y: number };

export type ConsumptionChart = {
  path: string;
  last: ChartPoint;
  min: ChartPoint;
  max: ChartPoint;
  yTicks: { megawatts: number; y: number }[];
  xTicks: { measuredAt: string; x: number }[];
};

const parisHour = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  hour: "numeric",
  hourCycle: "h23",
});

const X_TICK_EVERY_HOURS = 6;

function isParisTickHour(isoDate: string) {
  const date = new Date(isoDate);
  // format() gives "12 h" in French, so read only the hour part.
  const hour = parisHour.formatToParts(date).find((part) => part.type === "hour");
  return (
    date.getUTCMinutes() === 0 &&
    Number(hour?.value) % X_TICK_EVERY_HOURS === 0
  );
}

// Round gridlines: every 5 GW, or 10 GW when the day has a wide range.
function yStep(minMw: number, maxMw: number) {
  return maxMw - minMw > 30_000 ? 10_000 : 5_000;
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

// Expects points oldest first, like toDaySeries returns them.
export function buildConsumptionChart(
  points: ConsumptionPoint[],
): ConsumptionChart | null {
  if (points.length === 0) return null;

  const values = points.map((p) => p.consumptionMw);
  const minMw = Math.min(...values);
  const maxMw = Math.max(...values);
  const step = yStep(minMw, maxMw);
  const lower = Math.floor(minMw / step) * step;
  // A flat series still needs a range, or every y would divide by zero.
  const upper = Math.max(Math.ceil(maxMw / step) * step, lower + step);

  // x follows real time, so a gap in the data keeps its real width.
  const startMs = Date.parse(points[0].measuredAt);
  const spanMs = Date.parse(points[points.length - 1].measuredAt) - startMs;

  const toX = (isoDate: string) =>
    spanMs === 0 ? 100 : round(((Date.parse(isoDate) - startMs) / spanMs) * 100);
  const toY = (megawatts: number) =>
    round(((upper - megawatts) / (upper - lower)) * 100);

  const chartPoints = points.map((p) => ({
    ...p,
    x: toX(p.measuredAt),
    y: toY(p.consumptionMw),
  }));

  const yTicks = [];
  for (let megawatts = lower; megawatts <= upper; megawatts += step) {
    yTicks.push({ megawatts, y: toY(megawatts) });
  }

  return {
    path: chartPoints
      .map((p, index) => `${index === 0 ? "M" : "L"}${p.x},${p.y}`)
      .join(" "),
    last: chartPoints[chartPoints.length - 1],
    min: chartPoints[values.indexOf(minMw)],
    max: chartPoints[values.indexOf(maxMw)],
    yTicks,
    xTicks: chartPoints
      .filter((p) => isParisTickHour(p.measuredAt))
      .map((p) => ({ measuredAt: p.measuredAt, x: p.x })),
  };
}
