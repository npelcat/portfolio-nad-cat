import Image from "next/image";
import { ExternalLink, Leaf } from "lucide-react";
import { INATURALIST_URL } from "@/content/biodiversity";
import { formatInteger } from "@/lib/format";
import type { OpenLicense, SpeciesCard as SpeciesCardData } from "@/lib/inaturalist";

// iNaturalist does not give the licence version: 4.0 is the one it uses today.
const LICENSES: Record<OpenLicense, { label: string; href: string }> = {
  cc0: { label: "CC0", href: "https://creativecommons.org/publicdomain/zero/1.0/deed.fr" },
  pd: { label: "Domaine public", href: "https://creativecommons.org/publicdomain/mark/1.0/deed.fr" },
  "cc-by": { label: "CC BY", href: "https://creativecommons.org/licenses/by/4.0/deed.fr" },
  "cc-by-sa": { label: "CC BY-SA", href: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr" },
  "cc-by-nc": { label: "CC BY-NC", href: "https://creativecommons.org/licenses/by-nc/4.0/deed.fr" },
  "cc-by-nc-sa": {
    label: "CC BY-NC-SA",
    href: "https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr",
  },
};

function formatObservations(count: number) {
  return `${formatInteger(count)} observation${count > 1 ? "s" : ""}`;
}

type SpeciesCardProps = {
  species: SpeciesCardData;
  // The first photo is likely in the first screen: loading it lazily would show it later.
  isFirstPhoto?: boolean;
};

export default function SpeciesCard({ species, isFirstPhoto = false }: SpeciesCardProps) {
  const { name, scientificName, count, photo, taxonId } = species;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface">
      {photo ? (
        <figure>
          <div className="relative aspect-[4/3] bg-line">
            {/* Unoptimized: iNaturalist already serves a medium size photo. */}
            <Image
              src={photo.url}
              alt={name}
              fill
              unoptimized
              loading={isFirstPhoto ? "eager" : "lazy"}
              className="object-cover"
            />
          </div>
          <figcaption className="px-4 pt-3 text-xs leading-relaxed text-fg-muted">
            {photo.credit}. Licence :{" "}
            <a
              href={LICENSES[photo.license].href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-fg"
            >
              {LICENSES[photo.license].label}
            </a>
          </figcaption>
        </figure>
      ) : (
        <div className="flex aspect-[4/3] items-center justify-center bg-line text-fg-muted">
          <Leaf className="h-10 w-10" aria-hidden="true" />
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-lg font-medium tracking-tight">{name}</h3>
        <p className="mt-1 text-sm text-fg-muted">
          <i lang="la">{scientificName}</i>
        </p>
        <p className="mt-3 text-sm">{formatObservations(count)}</p>
        <a
          href={`${INATURALIST_URL}/taxa/${taxonId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 self-start text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          Voir sur iNaturalist{" "}
          {/* Twelve links named "Voir sur iNaturalist" would be useless in a list of links. */}
          <span className="sr-only">: {name}</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
