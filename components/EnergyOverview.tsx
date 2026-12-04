import Section from "@/components/ui/Section";
import type { Eco2mixSnapshot } from "@/lib/eco2mix";

const RTE_URL =
  "https://www.rte-france.com/donnees-publications/eco2mix-donnees-temps-reel";

// The server runs in UTC (Vercel), so the time zone must be explicit.
const parisDateTime = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "long",
  timeStyle: "short",
});
const oneDecimal = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const integer = new Intl.NumberFormat("fr-FR");
const percentFormat = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// Shares are stored as 0-100, but the "percent" style expects a fraction (0-1).
function formatPercent(value: number) {
  return percentFormat.format(value / 100);
}

type EnergyOverviewProps = {
  snapshot: Eco2mixSnapshot | null;
};

export default function EnergyOverview({ snapshot }: EnergyOverviewProps) {
  if (!snapshot) {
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

  const keyFigures = [
    {
      label: "Consommation",
      value: `${oneDecimal.format(snapshot.consumptionMw / 1000)} GW`,
    },
    {
      label: "Intensité carbone",
      value: `${integer.format(snapshot.co2GramsPerKwh)} g CO₂/kWh`,
    },
    {
      label: "Production bas carbone",
      value: formatPercent(snapshot.lowCarbonPercent),
    },
  ];

  return (
    <>
      <Section id="chiffres" title="Chiffres clés">
        <p className="mb-8 text-sm text-fg-muted">
          Relevé du{" "}
          <time dateTime={snapshot.measuredAt}>
            {parisDateTime.format(new Date(snapshot.measuredAt))}
          </time>{" "}
          (heure de Paris)
        </p>
        <dl className="grid gap-8 sm:grid-cols-3">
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

      <Section id="production" title="Production par filière">
        <table
          aria-labelledby="production-title"
          className="w-full max-w-xl text-left text-sm"
        >
          <thead className="text-fg-muted">
            <tr className="border-b border-line">
              <th scope="col" className="py-2 font-normal">
                Filière
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                Puissance
              </th>
              <th scope="col" className="py-2 text-right font-normal">
                Part
              </th>
            </tr>
          </thead>
          <tbody>
            {snapshot.sources.map((source) => (
              <tr key={source.key} className="border-b border-line">
                <th scope="row" className="py-2 font-normal">
                  {source.label}
                </th>
                <td className="py-2 text-right font-mono">
                  {`${integer.format(source.megawatts)} MW`}
                </td>
                <td className="py-2 text-right font-mono">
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
