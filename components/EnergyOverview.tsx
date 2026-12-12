import ConsumptionChart from "@/components/ConsumptionChart";
import Section from "@/components/ui/Section";
import { getDelayHours, type Eco2mixData } from "@/lib/eco2mix";
import {
  formatGigawatts,
  formatInteger,
  formatParisDateTime,
  formatPercent,
} from "@/lib/format";

const RTE_URL =
  "https://www.rte-france.com/donnees-publications/eco2mix-donnees-temps-reel";

type EnergyOverviewProps = {
  data: Eco2mixData | null;
  now: Date;
};

export default function EnergyOverview({ data, now }: EnergyOverviewProps) {
  if (!data) {
    return (
      <Section id="donnees" title="Données">
        <p className="max-w-2xl">
          Les données de RTE ne sont pas disponibles pour le moment. Réessayez
          dans quelques minutes, ou consultez-les directement sur{" "}
          <a
            href={RTE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-4 hover:text-accent-hover"
          >
            le site de RTE
          </a>
          .
        </p>
        <SourceNote />
      </Section>
    );
  }

  const { snapshot, series } = data;
  const delayHours = getDelayHours(snapshot.measuredAt, now);
  const sources = snapshot.sources.toSorted((a, b) => b.percent - a.percent);

  const keyFigures = [
    { label: "Consommation", value: formatGigawatts(snapshot.consumptionMw) },
    {
      label: "Intensité carbone",
      value: `${formatInteger(snapshot.co2GramsPerKwh)} g CO₂/kWh`,
    },
    {
      label: "Production bas carbone",
      value: formatPercent(snapshot.lowCarbonPercent),
    },
  ];

  return (
    <>
      <Section id="chiffres" title="Chiffres clés">
        <p className="text-sm text-fg-muted">
          Relevé du{" "}
          <time dateTime={snapshot.measuredAt}>
            {formatParisDateTime(snapshot.measuredAt)}
          </time>{" "}
          (heure de Paris)
        </p>
        {delayHours !== null && (
          <p className="mt-3 border-l-2 border-accent pl-3 text-sm">
            Les données de RTE ont du retard : dernier relevé il y a{" "}
            {delayHours}&nbsp;h.
          </p>
        )}
        <dl className="mt-8 grid gap-8 sm:grid-cols-3">
          {keyFigures.map((figure) => (
            <div key={figure.label}>
              <dt className="text-sm text-fg-muted">{figure.label}</dt>
              <dd className="mt-2 text-3xl font-medium tracking-tight">
                {figure.value}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="consommation" title="Consommation sur 24 heures">
        <ConsumptionChart series={series} />
      </Section>

      <Section id="production" title="Production par filière">
        <table
          aria-labelledby="production-title"
          className="w-full max-w-2xl text-left text-sm"
        >
          <thead className="text-fg-muted">
            <tr className="border-b border-line">
              <th scope="col" className="w-full py-2 font-normal">
                Filière
              </th>
              <th scope="col" className="py-2 pl-4 text-right font-normal">
                Puissance
              </th>
              <th scope="col" className="py-2 pl-4 text-right font-normal">
                Part
              </th>
            </tr>
          </thead>
          <tbody>
            {sources.map((source) => (
              <tr key={source.key} className="border-b border-line">
                <th scope="row" className="py-3 font-normal">
                  {source.label}
                  {/* Decorative: the share is already written in the last column. */}
                  <span
                    aria-hidden="true"
                    className="animate-grow-x mt-2 block h-1 rounded-full bg-accent"
                    style={{ width: `${source.percent}%` }}
                  />
                </th>
                <td className="whitespace-nowrap py-3 pl-4 text-right align-top font-mono">
                  {`${formatInteger(source.megawatts)} MW`}
                </td>
                <td className="whitespace-nowrap py-3 pl-4 text-right align-top font-mono">
                  {formatPercent(source.percent)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-sm text-fg-muted">
          Part calculée sur la production des filières, hors pompage et
          échanges avec les pays voisins.
        </p>
        <SourceNote />
      </Section>
    </>
  );
}

function SourceNote() {
  return (
    <p className="mt-12 text-sm text-fg-muted">
      France métropolitaine continentale (hors Corse et DOM). Source :{" "}
      <a
        href={RTE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-4 hover:text-fg"
      >
        RTE éCO2mix
      </a>
      , Licence Ouverte 2.0.
    </p>
  );
}
