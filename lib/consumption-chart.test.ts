import { describe, expect, it } from "vitest";
import { buildConsumptionChart } from "./consumption-chart";
import type { ConsumptionPoint } from "./eco2mix";

const QUARTER_HOUR_MS = 15 * 60 * 1000;

// One point every 15 minutes from `start`, with the given consumptions.
function series(start: string, values: number[]): ConsumptionPoint[] {
  return values.map((consumptionMw, index) => ({
    measuredAt: new Date(Date.parse(start) + index * QUARTER_HOUR_MS).toISOString(),
    consumptionMw,
  }));
}

describe("buildConsumptionChart", () => {
  it("returns null for an empty series", () => {
    expect(buildConsumptionChart([])).toBeNull();
  });

  it("handles a single point", () => {
    const chart = buildConsumptionChart(series("2026-12-04T14:00:00Z", [60000]));

    expect(chart?.last.x).toBe(100);
    expect(Number.isFinite(chart?.last.y)).toBe(true);
  });

  it("handles a flat series without dividing by zero", () => {
    const chart = buildConsumptionChart(
      series("2026-12-04T14:00:00Z", [60000, 60000, 60000]),
    );

    expect(chart?.path).not.toContain("NaN");
    expect(chart?.yTicks.length).toBeGreaterThan(1);
  });

  it("puts the first point on the left and the last one on the right", () => {
    const chart = buildConsumptionChart(
      series("2026-12-04T14:00:00Z", [60000, 52000, 67000, 61000]),
    );

    expect(chart?.path.startsWith("M0,")).toBe(true);
    expect(chart?.last).toMatchObject({ x: 100, consumptionMw: 61000 });
  });

  it("places x by real time, so a gap keeps its width", () => {
    // Points at +0, +15 and +60 minutes: the 45 minute gap takes 3/4 of the width.
    const chart = buildConsumptionChart([
      { measuredAt: "2026-12-04T14:00:00Z", consumptionMw: 60000 },
      { measuredAt: "2026-12-04T14:15:00Z", consumptionMw: 61000 },
      { measuredAt: "2026-12-04T15:00:00Z", consumptionMw: 62000 },
    ]);

    expect(chart?.path).toMatch(/^M0,\S+ L25,\S+ L100,\S+$/);
  });

  it("puts the min low and the max high, at the right time", () => {
    // Range 50-70 GW: y is 0 at 70 GW (top) and 100 at 50 GW (bottom).
    const chart = buildConsumptionChart(
      series("2026-12-04T14:00:00Z", [60000, 52000, 67000, 61000]),
    );

    expect(chart?.min).toMatchObject({ consumptionMw: 52000, x: 33.33, y: 90 });
    expect(chart?.max).toMatchObject({ consumptionMw: 67000, x: 66.67, y: 15 });
  });

  it("draws one segment per point", () => {
    const chart = buildConsumptionChart(
      series("2026-12-04T14:00:00Z", [60000, 52000, 67000, 61000]),
    );

    expect(chart?.path.split(" ")).toHaveLength(4);
  });

  it("places gridlines every 5 GW around the values", () => {
    const chart = buildConsumptionChart(
      series("2026-12-04T14:00:00Z", [52000, 67000]),
    );

    expect(chart?.yTicks).toEqual([
      { megawatts: 50000, y: 100 },
      { megawatts: 55000, y: 75 },
      { megawatts: 60000, y: 50 },
      { megawatts: 65000, y: 25 },
      { megawatts: 70000, y: 0 },
    ]);
  });

  it("places gridlines every 10 GW when the range is wide", () => {
    const chart = buildConsumptionChart(
      series("2026-12-04T14:00:00Z", [42000, 78000]),
    );

    expect(chart?.yTicks.map((tick) => tick.megawatts)).toEqual([
      40000, 50000, 60000, 70000, 80000,
    ]);
  });

  it.each([
    // Winter: Paris is UTC+1, so Paris noon is 11:00 UTC.
    ["winter", "2026-12-04T09:45:00Z", ["11:00", "17:00", "23:00", "05:00"]],
    // Summer: Paris is UTC+2, so Paris noon is 10:00 UTC.
    ["summer", "2026-07-04T09:45:00Z", ["10:00", "16:00", "22:00", "04:00"]],
  ])(
    "places time ticks at 0, 6, 12 and 18 h in Paris (%s)",
    (_, start, expectedUtcHours) => {
      const chart = buildConsumptionChart(series(start, Array(96).fill(60000)));

      expect(chart?.xTicks.map((tick) => tick.measuredAt.slice(11, 16))).toEqual(
        expectedUtcHours,
      );
    },
  );
});
