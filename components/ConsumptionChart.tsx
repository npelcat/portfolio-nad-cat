import { buildConsumptionChart } from "@/lib/consumption-chart";
import type { ConsumptionPoint } from "@/lib/eco2mix";
import {
  formatGigawatts,
  formatInteger,
  formatParisDateTime,
  formatParisTime,
} from "@/lib/format";

// A time label centered on the very first or last point would overflow the plot.
const X_LABEL_MARGIN = 6;

type ConsumptionChartProps = {
  series: ConsumptionPoint[];
};

export default function ConsumptionChart({ series }: ConsumptionChartProps) {
  const chart = buildConsumptionChart(series);
  if (!chart) return null;

  const { last, min, max } = chart;
  const summary =
    `Courbe de consommation sur 24 heures. ` +
    `Minimum : ${formatGigawatts(min.consumptionMw)}, le ${formatParisDateTime(min.measuredAt)}. ` +
    `Maximum : ${formatGigawatts(max.consumptionMw)}, le ${formatParisDateTime(max.measuredAt)}. ` +
    `Dernière valeur : ${formatGigawatts(last.consumptionMw)}, le ${formatParisDateTime(last.measuredAt)}.`;
  // Near the top of the plot, the value goes under the point to stay visible.
  const valueBelow = last.y < 20;

  return (
    <div className="animate-fade-in">
      {/* The padding leaves room for the axis labels, drawn outside the plot. */}
      <div className="pb-8 pl-14">
        <div
          role="img"
          aria-label={summary}
          className="relative h-52 sm:h-64 md:h-72"
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            {chart.yTicks.map((tick) => (
              <line
                key={tick.megawatts}
                x1={0}
                x2={100}
                y1={tick.y}
                y2={tick.y}
                stroke="var(--line)"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path
              d={chart.path}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Labels are HTML, not SVG text, so they keep their size when the SVG stretches. */}
          {chart.yTicks.map((tick) => (
            <span
              key={tick.megawatts}
              className="absolute right-full mr-3 -translate-y-1/2 whitespace-nowrap font-mono text-xs text-fg-muted"
              style={{ top: `${tick.y}%` }}
            >
              {`${formatInteger(tick.megawatts / 1000)} GW`}
            </span>
          ))}
          {chart.xTicks
            .filter((tick) => tick.x > X_LABEL_MARGIN && tick.x < 100 - X_LABEL_MARGIN)
            .map((tick) => (
              <span
                key={tick.measuredAt}
                className="absolute top-full mt-2 -translate-x-1/2 font-mono text-xs text-fg-muted"
                style={{ left: `${tick.x}%` }}
              >
                {formatParisTime(tick.measuredAt)}
              </span>
            ))}

          <span
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-4 ring-bg"
            style={{ left: `${last.x}%`, top: `${last.y}%` }}
          />
          {/* The last point sits on the right edge, so its value goes on its left. */}
          <span
            className={`absolute right-4 whitespace-nowrap rounded bg-bg px-1 text-sm font-medium ${
              valueBelow ? "translate-y-2" : "-translate-y-[calc(100%+0.5rem)]"
            }`}
            style={{ top: `${last.y}%` }}
          >
            {formatGigawatts(last.consumptionMw)}
          </span>
        </div>
      </div>

      <details className="mt-6 text-sm">
        <summary className="w-fit cursor-pointer text-fg-muted transition-colors hover:text-fg">
          Voir les données
        </summary>
        <table className="mt-4 w-full max-w-md text-left">
          <caption className="sr-only">
            Consommation par quart d&apos;heure, en heure de Paris
          </caption>
          <thead className="text-fg-muted">
            <tr className="border-b border-line">
              <th scope="col" className="py-2 font-normal">
                Heure (Paris)
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                Consommation
              </th>
            </tr>
          </thead>
          <tbody>
            {series.map((point) => (
              <tr key={point.measuredAt} className="border-b border-line">
                <th scope="row" className="py-1.5 font-normal">
                  <time dateTime={point.measuredAt}>
                    {formatParisDateTime(point.measuredAt)}
                  </time>
                </th>
                <td className="py-1.5 text-right font-mono">
                  {formatGigawatts(point.consumptionMw)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
