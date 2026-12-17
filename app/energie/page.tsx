import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import EnergyOverview from "@/components/EnergyOverview";
import HowItIsBuilt from "@/components/HowItIsBuilt";
import Section from "@/components/ui/Section";
import { ENERGY_BUILD, ENERGY_PAGE } from "@/content/energy";
import { getEco2mixData } from "@/lib/eco2mix";
import { BASE_OPEN_GRAPH } from "@/lib/site";

export const metadata: Metadata = {
  title: ENERGY_PAGE.title,
  description: ENERGY_PAGE.description,
  openGraph: {
    ...BASE_OPEN_GRAPH,
    title: ENERGY_PAGE.title,
    description: ENERGY_PAGE.description,
    url: ENERGY_PAGE.href,
  },
};

// Renders at request time, so the build never depends on the API.
// The fetch itself stays cached for 15 minutes.
async function EnergyData() {
  await connection();
  const now = new Date();
  const result = await getEco2mixData(now);

  return <EnergyOverview data={result.ok ? result.data : null} now={now} />;
}

function EnergyLoading() {
  return (
    // Close to the height of the loaded sections (~1 850 px on mobile and desktop),
    // so the content below does not jump when the data arrives.
    <div className="min-h-[116rem]">
      <Section id="chargement" title="Données">
        <p className="text-sm text-fg-muted">Chargement des données de RTE…</p>
      </Section>
    </div>
  );
}

export default function EnergyPage() {
  return (
    <>
      {/* The top padding leaves room for the fixed header. */}
      <div className="container-page pt-28 pb-16 md:pt-32">
        <h1 className="max-w-3xl text-4xl font-medium leading-[1.1] tracking-tight md:text-5xl">
          {ENERGY_PAGE.heading}
        </h1>
        <p className="mt-6 max-w-2xl text-fg-muted">{ENERGY_PAGE.intro}</p>
      </div>
      {/* The title shows at once; only the data sections wait for RTE. */}
      <Suspense fallback={<EnergyLoading />}>
        <EnergyData />
      </Suspense>
      <HowItIsBuilt {...ENERGY_BUILD} />
    </>
  );
}
