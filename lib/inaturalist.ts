import { z } from "zod";
import type { LatLng } from "./communes";
import { fetchJson, type FetchResult } from "./fetch-json";

// Photos we may show, with their credit. Photos without licence (all rights
// reserved) or "ND" (no derivatives) get an icon instead.
const openLicenseSchema = z.enum([
  "cc0",
  "pd",
  "cc-by",
  "cc-by-sa",
  "cc-by-nc",
  "cc-by-nc-sa",
]);

export type OpenLicense = z.infer<typeof openLicenseSchema>;

// Groups shown on the page, in this order. Other iconic taxa (fungi, chromista...) are ignored.
export const GROUPS = [
  { key: "oiseaux", label: "Oiseaux", iconicTaxa: ["Aves"] },
  { key: "insectes", label: "Insectes", iconicTaxa: ["Insecta"] },
  { key: "plantes", label: "Plantes", iconicTaxa: ["Plantae"] },
  {
    key: "autres-animaux",
    label: "Autres animaux",
    iconicTaxa: [
      "Mammalia",
      "Reptilia",
      "Amphibia",
      "Actinopterygii",
      "Mollusca",
      "Arachnida",
      "Animalia",
    ],
  },
] as const;

export type GroupKey = (typeof GROUPS)[number]["key"];

const SPECIES_PER_GROUP = 3;

const photoSchema = z.object({
  medium_url: z.url(),
  attribution: z.string(),
  license_code: z.string().nullable(),
});

const speciesCountSchema = z.object({
  count: z.number().int(),
  taxon: z.object({
    id: z.number().int(),
    name: z.string(),
    preferred_common_name: z.string().nullish(),
    iconic_taxon_name: z.string().nullish(),
    default_photo: photoSchema.nullish(),
  }),
});

const responseSchema = z.object({ results: z.array(speciesCountSchema) });

export type SpeciesCount = z.infer<typeof speciesCountSchema>;

export type SpeciesPhoto = { url: string; credit: string; license: OpenLicense };

export type SpeciesCard = {
  // Used to link to https://www.inaturalist.org/taxa/{taxonId}.
  taxonId: number;
  name: string;
  scientificName: string;
  count: number;
  // null when the photo has no open licence: the UI shows an icon instead.
  photo: SpeciesPhoto | null;
};

export type SpeciesGroup = { key: GroupKey; label: string; species: SpeciesCard[] };

function toPhoto(photo: SpeciesCount["taxon"]["default_photo"]): SpeciesPhoto | null {
  if (!photo) return null;

  const license = openLicenseSchema.safeParse(photo.license_code);
  if (!license.success) return null;

  return { url: photo.medium_url, credit: photo.attribution, license: license.data };
}

export function toSpeciesCard({ count, taxon }: SpeciesCount): SpeciesCard {
  return {
    taxonId: taxon.id,
    name: taxon.preferred_common_name || taxon.name,
    scientificName: taxon.name,
    count,
    photo: toPhoto(taxon.default_photo),
  };
}

// Expects results sorted by count, most observed first, as the API returns them.
// Empty groups are left out.
export function groupTopSpecies(results: SpeciesCount[]): SpeciesGroup[] {
  return GROUPS.map((group) => {
    const iconicTaxa: readonly string[] = group.iconicTaxa;
    const species = results
      .filter((result) => iconicTaxa.includes(result.taxon.iconic_taxon_name ?? ""))
      .slice(0, SPECIES_PER_GROUP)
      .map(toSpeciesCard);

    return { key: group.key, label: group.label, species };
  }).filter((group) => group.species.length > 0);
}

const API_URL = "https://api.inaturalist.org/v1/observations/species_counts";
// Short enough that a bad answer kept in cache (e.g. a 200 maintenance page) does not last all day.
const CACHE_SECONDS = 6 * 60 * 60;
const TIMEOUT_MS = 5000;
// Also shown on the page, so the text always matches the request.
export const RADIUS_KM = 5;

export function speciesCountsUrl({ lat, lng }: LatLng) {
  const query = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radius: String(RADIUS_KM),
    captive: "false",
    quality_grade: "research",
    locale: "fr",
    // Many more than 12, so that each group can get its 3 species.
    per_page: "200",
  });
  return `${API_URL}?${query}`;
}

// An empty list is a success: the commune may simply have no observations.
export async function getSpeciesNear(center: LatLng): Promise<FetchResult<SpeciesGroup[]>> {
  const result = await fetchJson(speciesCountsUrl(center), responseSchema, {
    cacheSeconds: CACHE_SECONDS,
    timeoutMs: TIMEOUT_MS,
  });
  if (!result.ok) return result;

  return { ok: true, data: groupTopSpecies(result.data.results) };
}
