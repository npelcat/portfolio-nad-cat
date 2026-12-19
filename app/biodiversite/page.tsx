import type { Metadata } from "next";
import { Suspense } from "react";
import BiodiversityOverview, {
  type BiodiversityResult,
} from "@/components/BiodiversityOverview";
import CommuneSearch from "@/components/CommuneSearch";
import HowItIsBuilt from "@/components/HowItIsBuilt";
import Section from "@/components/ui/Section";
import {
  BIODIVERSITY_BUILD,
  BIODIVERSITY_NOTE,
  BIODIVERSITY_PAGE,
  BIODIVERSITY_WHY,
} from "@/content/biodiversity";
import { getCommune } from "@/lib/communes";
import { getSpeciesNear } from "@/lib/inaturalist";
import { BASE_OPEN_GRAPH } from "@/lib/site";
import { getCommuneCode } from "./commune-code";

export const metadata: Metadata = {
  title: BIODIVERSITY_PAGE.title,
  description: BIODIVERSITY_PAGE.description,
  openGraph: {
    ...BASE_OPEN_GRAPH,
    title: BIODIVERSITY_PAGE.title,
    description: BIODIVERSITY_PAGE.description,
    url: BIODIVERSITY_PAGE.href,
  },
};

async function getBiodiversity(code: string): Promise<BiodiversityResult> {
  const commune = await getCommune(code);
  if (!commune.ok) {
    return commune.reason === "not-found"
      ? { status: "unknown-commune" }
      : { status: "unavailable", code };
  }

  const species = await getSpeciesNear(commune.data.center);
  if (!species.ok) return { status: "unavailable", code };

  return { status: "ok", commune: commune.data, groups: species.data };
}

async function BiodiversityData({ code }: { code: string }) {
  return <BiodiversityOverview result={await getBiodiversity(code)} />;
}

function BiodiversityLoading() {
  return (
    <Section id="chargement" title="Espèces observées">
      <p className="text-sm text-fg-muted">Chargement des observations d&apos;iNaturalist…</p>
    </Section>
  );
}

type BiodiversityPageProps = {
  searchParams: Promise<{ commune?: string | string[] }>;
};

export default async function BiodiversityPage({ searchParams }: BiodiversityPageProps) {
  const code = getCommuneCode((await searchParams).commune);

  return (
    <>
      {/* The top padding leaves room for the fixed header. */}
      <div className="container-page pt-28 pb-16 md:pt-32">
        <h1 className="max-w-3xl text-4xl font-medium leading-[1.1] tracking-tight md:text-5xl">
          {BIODIVERSITY_PAGE.heading}
        </h1>
        <p className="mt-6 max-w-2xl text-fg-muted">{BIODIVERSITY_PAGE.intro}</p>
        <div className="mt-10">
          <CommuneSearch currentCode={code} />
        </div>
      </div>
      {/* The key shows the loading state again when the commune changes. */}
      <Suspense key={code} fallback={<BiodiversityLoading />}>
        <BiodiversityData code={code} />
      </Suspense>
      <Section id="a-savoir" title={BIODIVERSITY_NOTE.title}>
        <ul className="flex max-w-2xl list-disc flex-col gap-3 pl-5 leading-relaxed">
          {BIODIVERSITY_NOTE.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </Section>
      <Section id="pourquoi" title={BIODIVERSITY_WHY.title}>
        <div className="flex max-w-2xl flex-col gap-4 leading-relaxed">
          {BIODIVERSITY_WHY.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </Section>
      <HowItIsBuilt {...BIODIVERSITY_BUILD} />
    </>
  );
}
