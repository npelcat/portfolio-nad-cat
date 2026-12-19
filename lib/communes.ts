import { z } from "zod";
import { DEFAULT_COMMUNE } from "@/content/biodiversity";
import { fetchJson, type FetchFailure, type FetchResult } from "./fetch-json";

export type LatLng = { lat: number; lng: number };

// GeoJSON stores a point as [longitude, latitude]. This is the only place that swaps them.
export function toLatLng([lng, lat]: [number, number]): LatLng {
  return { lat, lng };
}

// INSEE code: 2 digits, or 2A/2B for Corsica, then 3 digits.
const communeCodeSchema = z.string().regex(/^(\d{2}|2[AB])\d{3}$/);

const communeSchema = z.object({
  nom: z.string(),
  code: z.string(),
  centre: z.object({
    type: z.literal("Point"),
    coordinates: z.tuple([z.number(), z.number()]),
  }),
  // Optional: a missing department must not hide the commune.
  departement: z.object({ code: z.string(), nom: z.string() }).optional(),
});

// The /communes endpoint always returns a list, even when filtered by code.
const responseSchema = z.array(communeSchema);

export type Department = { code: string; name: string };

export type Commune = {
  name: string;
  code: string;
  center: LatLng;
  department?: Department;
};

// What the search sends to the browser: the center is only needed on the server.
export type CommuneMatch = Omit<Commune, "center">;

function toCommune(raw: z.infer<typeof communeSchema>): Commune {
  return {
    name: raw.nom,
    code: raw.code,
    center: toLatLng(raw.centre.coordinates),
    department: raw.departement && {
      code: raw.departement.code,
      name: raw.departement.nom,
    },
  };
}

const API_URL = "https://geo.api.gouv.fr/communes";
// Short enough that a bad answer kept in cache (e.g. a 200 maintenance page) does not last all day.
const CACHE_SECONDS = 6 * 60 * 60;
const TIMEOUT_MS = 5000;
const SEARCH_LIMIT = 5;
const FIELDS = "nom,code,centre,departement";

export function communeByCodeUrl(code: string) {
  return `${API_URL}?${new URLSearchParams({ code, fields: FIELDS })}`;
}

export function communeSearchUrl(name: string) {
  const query = new URLSearchParams({
    nom: name,
    fields: FIELDS,
    // Big towns first: "Paris" before "Parisot".
    boost: "population",
    limit: String(SEARCH_LIMIT),
  });
  return `${API_URL}?${query}`;
}

function requestCommunes(url: string) {
  return fetchJson(url, responseSchema, {
    cacheSeconds: CACHE_SECONDS,
    timeoutMs: TIMEOUT_MS,
  });
}

export type CommuneFailure = FetchFailure | "not-found";

// "not-found" means a wrong code, not an API problem: the page can say so to the visitor.
export async function getCommune(
  code: string,
): Promise<FetchResult<Commune, CommuneFailure>> {
  if (!communeCodeSchema.safeParse(code).success) {
    return { ok: false, reason: "not-found" };
  }
  if (code === DEFAULT_COMMUNE.code) return { ok: true, data: DEFAULT_COMMUNE };

  const result = await requestCommunes(communeByCodeUrl(code));
  if (!result.ok) return result;

  const [commune] = result.data;
  if (!commune) return { ok: false, reason: "not-found" };

  return { ok: true, data: toCommune(commune) };
}

export async function searchCommunes(name: string): Promise<FetchResult<Commune[]>> {
  const result = await requestCommunes(communeSearchUrl(name));
  if (!result.ok) return result;

  return { ok: true, data: result.data.map(toCommune) };
}
