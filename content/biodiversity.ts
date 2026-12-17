import type { Commune } from "@/lib/communes";

export const BIODIVERSITY_PAGE = {
  href: "/biodiversite",
  title: "Biodiversité près de chez vous",
  description:
    "Les oiseaux, insectes, plantes et autres animaux les plus observés autour d'une commune française, d'après les observations publiques d'iNaturalist.",
  heading: "La biodiversité près de chez vous",
  intro:
    "Les espèces sauvages les plus observées autour d'une commune, d'après les observations vérifiées par la communauté iNaturalist.",
};

// Same values as geo.api.gouv.fr: the default page does not need to call it.
export const DEFAULT_COMMUNE: Commune = {
  name: "Paris",
  code: "75056",
  center: { lat: 48.8589, lng: 2.347 },
  department: { code: "75", name: "Paris" },
};

export const DEFAULT_COMMUNE_CODE = DEFAULT_COMMUNE.code;

export const INATURALIST_URL = "https://www.inaturalist.org";
