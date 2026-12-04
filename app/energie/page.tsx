import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import EnergyOverview from "@/components/EnergyOverview";
import Footer from "@/components/Footer";
import { getEco2mixSnapshot } from "@/lib/eco2mix";

export const metadata: Metadata = {
  title: "Électricité en France, en direct",
  description:
    "Consommation, mix de production et intensité carbone de l'électricité en France, d'après RTE éCO2mix.",
  // Not linked from the site yet: hidden from search engines until it is ready.
  robots: { index: false, follow: false },
};

export default async function EnergyPage() {
  // Renders at request time, so the build never depends on the API.
  // The fetch itself stays cached for 15 minutes.
  await connection();
  const result = await getEco2mixSnapshot();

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
        <EnergyOverview snapshot={result.ok ? result.data : null} />
      </main>
      <Footer />
    </>
  );
}
