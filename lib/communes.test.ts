import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  communeByCodeUrl,
  communeSearchUrl,
  getCommune,
  searchCommunes,
  toLatLng,
} from "./communes";
import parisResponse from "./__fixtures__/geo-paris.json";

// Real answer of geo.api.gouv.fr for code 2A004.
const ajaccioResponse = [
  {
    nom: "Ajaccio",
    code: "2A004",
    centre: { type: "Point", coordinates: [8.7058, 41.9228] },
    departement: { code: "2A", nom: "Corse-du-Sud" },
  },
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

describe("toLatLng", () => {
  it("swaps the GeoJSON [longitude, latitude] order", () => {
    expect(toLatLng([2.347, 48.8589])).toEqual({ lat: 48.8589, lng: 2.347 });
  });
});

describe("communeSearchUrl", () => {
  it("encodes the name and puts big towns first", () => {
    const params = new URL(communeSearchUrl("Saint-Étienne")).searchParams;

    expect(params.get("nom")).toBe("Saint-Étienne");
    expect(params.get("boost")).toBe("population");
    expect(params.get("fields")).toBe("nom,code,centre,departement");
  });
});

describe("communes API calls", () => {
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

  describe("getCommune", () => {
    it("returns the commune with its center as lat/lng, cached for 6 hours", async () => {
      fetchMock.mockResolvedValue(jsonResponse(parisResponse));

      const result = await getCommune("75056");

      expect(result).toEqual({
        ok: true,
        data: {
          name: "Paris",
          code: "75056",
          center: { lat: 48.8589, lng: 2.347 },
          department: { code: "75", name: "Paris" },
        },
      });
      expect(fetchMock).toHaveBeenCalledWith(
        communeByCodeUrl("75056"),
        expect.objectContaining({
          next: { revalidate: 21600 },
          signal: expect.any(AbortSignal),
        }),
      );
    });

    it("accepts a Corsican code", async () => {
      fetchMock.mockResolvedValue(jsonResponse(ajaccioResponse));

      const result = await getCommune("2A004");

      expect(fetchMock).toHaveBeenCalledWith(communeByCodeUrl("2A004"), expect.anything());
      expect(result).toMatchObject({
        ok: true,
        data: { name: "Ajaccio", department: { code: "2A", name: "Corse-du-Sud" } },
      });
    });

    it("accepts a commune without department", async () => {
      const { nom, code, centre } = ajaccioResponse[0];
      fetchMock.mockResolvedValue(jsonResponse([{ nom, code, centre }]));

      const result = await getCommune("2A004");

      expect(result).toMatchObject({ ok: true, data: { name: "Ajaccio" } });
      expect(result.ok && result.data.department).toBeUndefined();
    });

    it.each(["", "7505", "750560", "75O56", "2C004", "2a004", "../75056"])(
      "returns 'not-found' for the invalid code %j, without calling the API",
      async (code) => {
        expect(await getCommune(code)).toEqual({ ok: false, reason: "not-found" });
        expect(fetchMock).not.toHaveBeenCalled();
      },
    );

    it("returns 'not-found' when no commune has this code", async () => {
      fetchMock.mockResolvedValue(jsonResponse([]));

      expect(await getCommune("99999")).toEqual({ ok: false, reason: "not-found" });
    });

    it("returns 'network' when fetch fails", async () => {
      fetchMock.mockRejectedValue(new TypeError("fetch failed"));

      expect(await getCommune("75056")).toEqual({ ok: false, reason: "network" });
    });

    it("returns 'timeout' when the request takes too long", async () => {
      fetchMock.mockRejectedValue(
        new DOMException("The operation timed out.", "TimeoutError"),
      );

      expect(await getCommune("75056")).toEqual({ ok: false, reason: "timeout" });
    });

    it("returns 'http' for a 500 status", async () => {
      fetchMock.mockResolvedValue(jsonResponse({}, 500));

      expect(await getCommune("75056")).toEqual({ ok: false, reason: "http" });
    });

    it("returns 'invalid' when the center is missing", async () => {
      fetchMock.mockResolvedValue(jsonResponse([{ nom: "Paris", code: "75056" }]));

      expect(await getCommune("75056")).toEqual({ ok: false, reason: "invalid" });
    });
  });

  describe("searchCommunes", () => {
    it("returns every match in the API order", async () => {
      fetchMock.mockResolvedValue(
        jsonResponse([
          ...parisResponse,
          {
            nom: "Parisot",
            code: "81202",
            centre: { type: "Point", coordinates: [1.8296, 43.7968] },
          },
        ]),
      );

      const result = await searchCommunes("Paris");

      expect(fetchMock).toHaveBeenCalledWith(communeSearchUrl("Paris"), expect.anything());
      expect(result).toMatchObject({
        ok: true,
        data: [{ code: "75056" }, { code: "81202" }],
      });
    });

    it("returns 'http' for a 500 status", async () => {
      fetchMock.mockResolvedValue(jsonResponse({}, 500));

      expect(await searchCommunes("Paris")).toEqual({ ok: false, reason: "http" });
    });
  });
});
