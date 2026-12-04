import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ECO2MIX_URL,
  getEco2mixSnapshot,
  toSnapshot,
  type Eco2mixRecord,
} from "./eco2mix";

// Simple values: the production total is 1000 MW, so each MW value is also a per mille.
function completeRecord(overrides: Partial<Eco2mixRecord> = {}): Eco2mixRecord {
  return {
    date_heure: "2026-12-04T14:15:00+00:00",
    consommation: 900,
    taux_co2: 57,
    nucleaire: 500,
    hydraulique: 150,
    eolien: 100,
    solaire: 50,
    bioenergies: 50,
    gaz: 100,
    fioul: 50,
    charbon: 0,
    ...overrides,
  };
}

// A quarter-hour of the forecast period: every measured value is still null.
function emptyRecord(dateHeure: string): Eco2mixRecord {
  return {
    date_heure: dateHeure,
    consommation: null,
    taux_co2: null,
    nucleaire: null,
    hydraulique: null,
    eolien: null,
    solaire: null,
    bioenergies: null,
    gaz: null,
    fioul: null,
    charbon: null,
  };
}

describe("toSnapshot", () => {
  it("skips the empty rows at the top and uses the newest complete one", () => {
    const snapshot = toSnapshot([
      emptyRecord("2026-12-04T14:45:00+00:00"),
      emptyRecord("2026-12-04T14:30:00+00:00"),
      completeRecord(),
      completeRecord({ date_heure: "2026-12-04T14:00:00+00:00" }),
    ]);

    expect(snapshot?.measuredAt).toBe("2026-12-04T14:15:00+00:00");
  });

  it("skips a row where only one source is null", () => {
    const snapshot = toSnapshot([
      completeRecord({ solaire: null }),
      completeRecord({ date_heure: "2026-12-04T14:00:00+00:00" }),
    ]);

    expect(snapshot?.measuredAt).toBe("2026-12-04T14:00:00+00:00");
  });

  it("returns null when no row is complete", () => {
    expect(toSnapshot([emptyRecord("2026-12-04T14:30:00+00:00")])).toBeNull();
    expect(toSnapshot([completeRecord({ taux_co2: null })])).toBeNull();
    expect(toSnapshot([])).toBeNull();
  });

  it("returns null when every source is 0, instead of dividing by zero", () => {
    const allZero = completeRecord({
      nucleaire: 0,
      hydraulique: 0,
      eolien: 0,
      solaire: 0,
      bioenergies: 0,
      gaz: 0,
      fioul: 0,
      charbon: 0,
    });

    expect(toSnapshot([allZero])).toBeNull();
  });

  it("computes the share of each source from the production total", () => {
    const snapshot = toSnapshot([completeRecord()]);
    const percents = Object.fromEntries(
      snapshot?.sources.map((s) => [s.key, s.percent]) ?? [],
    );

    expect(percents).toEqual({
      nucleaire: 50,
      hydraulique: 15,
      eolien: 10,
      solaire: 5,
      bioenergies: 5,
      gaz: 10,
      fioul: 5,
      charbon: 0,
    });
  });

  it("gives percentages that add up to 100 with real values", () => {
    // Real row from 2026-12-04 14:15 UTC.
    const snapshot = toSnapshot([
      completeRecord({
        nucleaire: 46459,
        hydraulique: 11869,
        eolien: 721,
        solaire: 5592,
        bioenergies: 1005,
        gaz: 7511,
        fioul: 659,
        charbon: 0,
      }),
    ]);
    const total = snapshot?.sources.reduce((sum, s) => sum + s.percent, 0);

    expect(total).toBeCloseTo(100, 9);
  });

  it("returns the key figures, with low carbon = nuclear + renewables", () => {
    expect(toSnapshot([completeRecord()])).toMatchObject({
      consumptionMw: 900,
      co2GramsPerKwh: 57,
      lowCarbonPercent: 85,
    });
  });
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

describe("getEco2mixSnapshot", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    // Keeps the test output clean: failures are logged on purpose.
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns the snapshot for a valid response, with the API date format", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        total_count: 2,
        results: [emptyRecord("2026-12-04T14:30:00+00:00"), completeRecord()],
      }),
    );

    const result = await getEco2mixSnapshot();

    expect(result).toMatchObject({
      ok: true,
      data: { measuredAt: "2026-12-04T14:15:00+00:00", consumptionMw: 900 },
    });
  });

  it("asks for a 15 minute cache and sets a timeout signal", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ results: [completeRecord()] }));

    await getEco2mixSnapshot();

    expect(fetchMock).toHaveBeenCalledWith(
      ECO2MIX_URL,
      expect.objectContaining({
        next: { revalidate: 900 },
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it.each([
    ["a wrong field type", { results: [{ ...completeRecord(), nucleaire: "500" }] }],
    ["no results array", { error_code: "InvalidRESTParameterError" }],
    ["a date without offset", { results: [completeRecord({ date_heure: "2026-12-04 14:15" })] }],
  ])("returns 'invalid' for %s", async (_, body) => {
    fetchMock.mockResolvedValue(jsonResponse(body));

    expect(await getEco2mixSnapshot()).toEqual({ ok: false, reason: "invalid" });
  });

  it("returns 'invalid' when the body is not JSON", async () => {
    fetchMock.mockResolvedValue(new Response("<html>Maintenance</html>"));

    expect(await getEco2mixSnapshot()).toEqual({ ok: false, reason: "invalid" });
  });

  it("returns 'empty' when no row is complete", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ results: [emptyRecord("2026-12-04T14:30:00+00:00")] }),
    );

    expect(await getEco2mixSnapshot()).toEqual({ ok: false, reason: "empty" });
  });

  it("returns 'http' for a 500 status", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 500));

    expect(await getEco2mixSnapshot()).toEqual({ ok: false, reason: "http" });
  });

  it("returns 'network' when fetch fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    expect(await getEco2mixSnapshot()).toEqual({ ok: false, reason: "network" });
  });

  it("returns 'timeout' when the request takes too long", async () => {
    fetchMock.mockRejectedValue(
      new DOMException("The operation timed out.", "TimeoutError"),
    );

    expect(await getEco2mixSnapshot()).toEqual({ ok: false, reason: "timeout" });
  });
});
