import { z } from "zod";

export type FetchFailure = "network" | "timeout" | "http" | "invalid";

export type FetchResult<T, Failure extends string = FetchFailure> =
  | { ok: true; data: T }
  | { ok: false; reason: Failure };

type FetchJsonOptions = {
  // "no-store" neither reads nor overwrites the cached entry.
  cacheSeconds: number | "no-store";
  timeoutMs: number;
};

function fail(url: string, reason: FetchFailure, detail: unknown): FetchResult<never> {
  console.error(`fetch failed (${reason}) for ${url}:`, detail);
  return { ok: false, reason };
}

function isTimeout(error: unknown) {
  return error instanceof DOMException && error.name === "TimeoutError";
}

// Never throws: pages must render even when an API is down.
export async function fetchJson<T>(
  url: string,
  schema: z.ZodType<T>,
  { cacheSeconds, timeoutMs }: FetchJsonOptions,
): Promise<FetchResult<T>> {
  const cacheOptions: RequestInit =
    cacheSeconds === "no-store"
      ? { cache: "no-store" }
      : { next: { revalidate: cacheSeconds } };

  let response: Response;
  try {
    response = await fetch(url, {
      ...cacheOptions,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    return fail(url, isTimeout(error) ? "timeout" : "network", error);
  }

  if (!response.ok) {
    // An unread body keeps the connection busy until garbage collection.
    try {
      await response.body?.cancel();
    } catch {
      // Nothing to do: the request already failed and is reported below.
    }
    return fail(url, "http", response.status);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    // The timeout also covers reading the body.
    return fail(url, isTimeout(error) ? "timeout" : "invalid", error);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(url, "invalid", z.prettifyError(parsed.error));

  return { ok: true, data: parsed.data };
}
