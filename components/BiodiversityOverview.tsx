import Link from "next/link";
import type { ReactNode } from "react";
import SpeciesCard from "@/components/SpeciesCard";
import Section from "@/components/ui/Section";
import { BIODIVERSITY_PAGE, INATURALIST_URL } from "@/content/biodiversity";
import type { Commune } from "@/lib/communes";
import { RADIUS_KM, type SpeciesGroup } from "@/lib/inaturalist";

export type BiodiversityResult =
  | { status: "ok"; commune: Commune; groups: SpeciesGroup[] }
  | { status: "unknown-commune" }
  | { status: "unavailable"; code: string };

const linkClassName = "text-accent underline underline-offset-4 hover:text-accent-hover";

export default function BiodiversityOverview({ result }: { result: BiodiversityResult }) {
  if (result.status === "unavailable") {
    return (
      <MessageSection>
        Les observations ne sont pas disponibles pour le moment. Réessayez dans
        quelques minutes, ou consultez-les directement sur{" "}
        <a href={INATURALIST_URL} target="_blank" rel="noopener noreferrer" className={linkClassName}>
          le site d&apos;iNaturalist
        </a>
        .{" "}
        {/* A plain link reloads the whole page, so the server asks the APIs again. */}
        <a
          href={`${BIODIVERSITY_PAGE.href}?${new URLSearchParams({ commune: result.code })}`}
          className={linkClassName}
        >
          Réessayer
        </a>
      </MessageSection>
    );
  }

  if (result.status === "unknown-commune") {
    return (
      <MessageSection>
        Cette commune est introuvable.{" "}
        <Link href={BIODIVERSITY_PAGE.href} className={linkClassName}>
          Voir les espèces autour de Paris
        </Link>
        .
      </MessageSection>
    );
  }

  const { commune, groups } = result;
  const firstPhotoTaxonId = groups
    .flatMap((group) => group.species)
    .find((species) => species.photo)?.taxonId;

  return (
    <>
      <p className="container-page pb-12 text-lg font-medium">
        {/* The non-breaking space keeps the unit on the same line as the number. */}
        {`${commune.name} : les espèces les plus observées dans un rayon de ${RADIUS_KM} km`}
      </p>
      {groups.length === 0 ? (
        <MessageSection>
          Aucune espèce sauvage n&apos;a encore été observée et vérifiée dans ce
          rayon sur iNaturalist.
        </MessageSection>
      ) : (
        groups.map((group) => (
          <Section key={group.key} id={group.key} title={group.label}>
            <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {group.species.map((species) => (
                <li key={species.taxonId}>
                  <SpeciesCard
                    species={species}
                    isFirstPhoto={species.taxonId === firstPhotoTaxonId}
                  />
                </li>
              ))}
            </ul>
          </Section>
        ))
      )}
    </>
  );
}

function MessageSection({ children }: { children: ReactNode }) {
  return (
    <Section id="especes" title="Espèces observées">
      <p className="max-w-2xl">{children}</p>
    </Section>
  );
}
