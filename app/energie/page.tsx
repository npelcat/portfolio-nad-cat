import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import EnergyOverview from "@/components/EnergyOverview";
import Footer from "@/components/Footer";
import Section from "@/components/ui/Section";
import { getEco2mixData } from "@/lib/eco2mix";

export const metadata: Metadata = {
  title: "Électricité en France, en direct",
  description:
    "Consommation, mix de production et intensité carbone de l'électricité en France, d'après RTE éCO2mix.",
  // Not linked from the site yet: hidden from search engines until it is ready.
  robots: { index: false, follow: false },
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
    // so the footer does not jump when the data arrives.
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
      <main id="main">
        <div className="container-page pt-12 pb-16 md:pt-16">
          <Link
            href="/"
            className="text-sm text-fg-muted underline-offset-4 transition-colors hover:text-fg hover:underline"
          >
            <span aria-hidden="true">← </span>Retour à l&apos;accueil
          </Link>
          <h1 className="mt-12 max-w-3xl text-4xl font-medium leading-[1.1] tracking-tight md:text-5xl">
            L&apos;électricité en France, en direct
          </h1>
          <p className="mt-6 max-w-2xl text-fg-muted">
            Consommation, sources de production et intensité carbone, mises à
            jour tous les quarts d&apos;heure à partir des données publiques
            de RTE.
          </p>
        </div>
        {/* The title shows at once; only the data sections wait for RTE. */}
        <Suspense fallback={<EnergyLoading />}>
          <EnergyData />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
