import { z } from "zod";

// Production sources shown on the page. The percentages use the sum of these
// sources: pumping (a consumption), cross-border exchanges and batteries are left out.
// "Low carbon" follows RTE: nuclear + renewables.
export const SOURCES = [
  { key: "nucleaire", label: "Nucléaire", lowCarbon: true },
  { key: "hydraulique", label: "Hydraulique", lowCarbon: true },
  { key: "eolien", label: "Éolien", lowCarbon: true },
  { key: "solaire", label: "Solaire", lowCarbon: true },
  { key: "bioenergies", label: "Bioénergies", lowCarbon: true },
  { key: "gaz", label: "Gaz", lowCarbon: false },
  { key: "fioul", label: "Fioul", lowCarbon: false },
  { key: "charbon", label: "Charbon", lowCarbon: false },
] as const;

export type SourceKey = (typeof SOURCES)[number]["key"];

// The API returns null for quarter-hours that are not measured yet.
const nullableNumber = z.number().nullable();

const sourceFields = Object.fromEntries(
  SOURCES.map((source) => [source.key, nullableNumber]),
) as Record<SourceKey, typeof nullableNumber>;

const recordSchema = z.object({
  // UTC with an explicit offset, e.g. "2026-12-04T14:15:00+00:00".
  date_heure: z.iso.datetime({ offset: true }),
  consommation: nullableNumber,
  taux_co2: nullableNumber,
  ...sourceFields,
});

const responseSchema = z.object({ results: z.array(recordSchema) });

export type Eco2mixRecord = z.infer<typeof recordSchema>;

export type SourceShare = {
  key: SourceKey;
  label: string;
  megawatts: number;
  percent: number;
};

export type Eco2mixSnapshot = {
  measuredAt: string;
  consumptionMw: number;
  co2GramsPerKwh: number;
  lowCarbonPercent: number;
  sources: SourceShare[];
};

function toSnapshotIfComplete(record: Eco2mixRecord): Eco2mixSnapshot | null {
  const { consommation, taux_co2 } = record;
  if (consommation === null || taux_co2 === null) return null;

  const productions = [];
  for (const source of SOURCES) {
    const megawatts = record[source.key];
    if (megawatts === null) return null;
    productions.push({ ...source, megawatts });
  }

  const total = productions.reduce((sum, p) => sum + p.megawatts, 0);
  if (total <= 0) return null;

  const sources = productions.map(({ key, label, megawatts }) => ({
    key,
    label,
    megawatts,
    percent: (megawatts / total) * 100,
  }));
  const lowCarbonMw = productions
    .filter((p) => p.lowCarbon)
    .reduce((sum, p) => sum + p.megawatts, 0);

  return {
    measuredAt: record.date_heure,
    consumptionMw: consommation,
    co2GramsPerKwh: taux_co2,
    lowCarbonPercent: (lowCarbonMw / total) * 100,
    sources,
  };
}

// Expects records sorted newest first, as requested from the API.
// Percentages are not rounded here, so they add up to 100: the UI rounds them.
export function toSnapshot(records: Eco2mixRecord[]): Eco2mixSnapshot | null {
  for (const record of records) {
    const snapshot = toSnapshotIfComplete(record);
    if (snapshot) return snapshot;
  }
  return null;
}

export type ConsumptionPoint = { measuredAt: string; consumptionMw: number };

// Oldest first, ready to draw. Expects records sorted newest first, like toSnapshot.
export function toDaySeries(records: Eco2mixRecord[]): ConsumptionPoint[] {
  return records
    .flatMap((record) =>
      record.consommation === null
        ? []
        : [{ measuredAt: record.date_heure, consumptionMw: record.consommation }],
    )
    .reverse();
}

const ONE_HOUR_MS = 60 * 60 * 1000;

// Returns null while the data is less than one hour old (RTE publishes with ~30 min delay).
export function getDelayHours(measuredAt: string, now: Date): number | null {
  const delayMs = now.getTime() - Date.parse(measuredAt);
  return delayMs > ONE_HOUR_MS ? Math.floor(delayMs / ONE_HOUR_MS) : null;
}

const API_URL =
  "https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/eco2mix-national-tr/records";
const REVALIDATE_SECONDS = 900;
const TIMEOUT_MS = 5000;
// Shorter: if the API hangs, every visit makes this call, and cached data is already there.
const RETRY_TIMEOUT_MS = 2000;

const query = new URLSearchParams({
  select: [
    "date_heure",
    "consommation",
    "taux_co2",
    ...SOURCES.map((source) => source.key),
  ].join(","),
  // The dataset already holds tomorrow's quarter-hours, with empty values.
  where: "consommation is not null",
  order_by: "date_heure desc",
  // 24 hours of quarter-hours, the most one call can return (max 100).
  limit: "96",
});

export const ECO2MIX_URL = `${API_URL}?${query}`;

export type Eco2mixFailure = "network" | "timeout" | "http" | "invalid" | "empty";

export type Eco2mixData = {
  snapshot: Eco2mixSnapshot;
  series: ConsumptionPoint[];
};

export type Eco2mixResult =
  | { ok: true; data: Eco2mixData }
  | { ok: false; reason: Eco2mixFailure };

function fail(reason: Eco2mixFailure, detail?: unknown): Eco2mixResult {
  const message = `eco2mix fetch failed (${reason})`;
  if (detail === undefined) {
    console.error(message);
  } else {
    console.error(`${message}:`, detail);
  }
  return { ok: false, reason };
}

function isTimeout(error: unknown) {
  return error instanceof DOMException && error.name === "TimeoutError";
}

async function requestData(
  cacheOptions: RequestInit,
  timeoutMs: number,
): Promise<Eco2mixResult> {
  let response: Response;
  try {
    response = await fetch(ECO2MIX_URL, {
      ...cacheOptions,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    return fail(isTimeout(error) ? "timeout" : "network", error);
  }

  if (!response.ok) return fail("http", response.status);

  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    // The timeout also covers reading the body.
    return fail(isTimeout(error) ? "timeout" : "invalid", error);
  }

  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) return fail("invalid", z.prettifyError(parsed.error));

  const snapshot = toSnapshot(parsed.data.results);
  if (!snapshot) return fail("empty");

  return {
    ok: true,
    data: { snapshot, series: toDaySeries(parsed.data.results) },
  };
}

// Never throws: the page must render even when the API is down.
export async function getEco2mixData(now: Date): Promise<Eco2mixResult> {
  const cached = await requestData(
    { next: { revalidate: REVALIDATE_SECONDS } },
    TIMEOUT_MS,
  );
  if (!cached.ok || getDelayHours(cached.data.snapshot.measuredAt, now) === null) {
    return cached;
  }

  // After a quiet period, the cache serves an old entry while it refreshes in
  // the background. Ask RTE directly, so a delay shown on the page is a real one.
  // "no-store" neither reads nor overwrites the cached entry.
  const fresh = await requestData({ cache: "no-store" }, RETRY_TIMEOUT_MS);
  return fresh.ok ? fresh : cached;
}
