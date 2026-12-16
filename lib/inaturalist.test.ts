import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getSpeciesNear,
  groupTopSpecies,
  speciesCountsUrl,
  toSpeciesCard,
  type SpeciesCount,
} from "./inaturalist";
import parisResponse from "./__fixtures__/inaturalist-paris.json";

const PARIS = { lat: 48.8589, lng: 2.347 };

const OPEN_PHOTO = {
  medium_url: "https://inaturalist-open-data.s3.amazonaws.com/photos/1/medium.jpg",
  attribution: "(c) Someone, some rights reserved (CC BY)",
  license_code: "cc-by",
};

function speciesCount(
  overrides: Partial<SpeciesCount["taxon"]> = {},
  count = 10,
): SpeciesCount {
  return {
    count,
    taxon: {
      id: 1,
      name: "Turdus merula",
      preferred_common_name: "Merle noir",
      iconic_taxon_name: "Aves",
      default_photo: OPEN_PHOTO,
      ...overrides,
    },
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

describe("toSpeciesCard", () => {
  it("keeps the names, the count, the taxon id and the photo credit", () => {
    expect(toSpeciesCard(speciesCount({ id: 12716 }, 1186))).toEqual({
      taxonId: 12716,
      name: "Merle noir",
      scientificName: "Turdus merula",
      count: 1186,
      photo: {
        url: "https://inaturalist-open-data.s3.amazonaws.com/photos/1/medium.jpg",
        credit: "(c) Someone, some rights reserved (CC BY)",
        license: "cc-by",
      },
    });
  });

  it.each([undefined, null, ""])(
    "uses the scientific name when the French name is %j",
    (frenchName) => {
      const card = toSpeciesCard(speciesCount({ preferred_common_name: frenchName }));

      expect(card.name).toBe("Turdus merula");
    },
  );

  it.each(["cc0", "cc-by", "cc-by-sa", "cc-by-nc", "cc-by-nc-sa"])(
    "keeps a photo under %s",
    (license) => {
      const card = toSpeciesCard(
        speciesCount({ default_photo: { ...OPEN_PHOTO, license_code: license } }),
      );

      expect(card.photo?.license).toBe(license);
    },
  );

  it.each([null, "cc-by-nd", "cc-by-nc-nd", "pd"])(
    "drops a photo under the licence %j",
    (license) => {
      const card = toSpeciesCard(
        speciesCount({ default_photo: { ...OPEN_PHOTO, license_code: license } }),
      );

      expect(card.photo).toBeNull();
    },
  );

  it("has no photo when the taxon has none", () => {
    expect(toSpeciesCard(speciesCount({ default_photo: null })).photo).toBeNull();
  });
});

describe("groupTopSpecies", () => {
  it("leaves out an empty group", () => {
    const groups = groupTopSpecies([
      speciesCount({ iconic_taxon_name: "Aves" }),
      speciesCount({ iconic_taxon_name: "Plantae" }),
    ]);

    expect(groups.map((group) => group.key)).toEqual(["oiseaux", "plantes"]);
  });

  it("puts the other animals together and ignores the rest", () => {
    const groups = groupTopSpecies([
      speciesCount({ id: 1, iconic_taxon_name: "Mammalia" }),
      speciesCount({ id: 2, iconic_taxon_name: "Fungi" }),
      speciesCount({ id: 3, iconic_taxon_name: "Arachnida" }),
      speciesCount({ id: 4, iconic_taxon_name: null }),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].key).toBe("autres-animaux");
    expect(groups[0].species.map((card) => card.taxonId)).toEqual([1, 3]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(groupTopSpecies([])).toEqual([]);
    expect(groupTopSpecies([speciesCount({ iconic_taxon_name: "Fungi" })])).toEqual([]);
  });
});

describe("getSpeciesNear", () => {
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

  it("asks for 200 wild, research grade species within 5 km, cached for 24 hours", async () => {
    fetchMock.mockResolvedValue(jsonResponse(parisResponse));

    await getSpeciesNear(PARIS);

    const url = new URL(speciesCountsUrl(PARIS));
    expect(Object.fromEntries(url.searchParams)).toEqual({
      lat: "48.8589",
      lng: "2.347",
      radius: "5",
      captive: "false",
      quality_grade: "research",
      locale: "fr",
      per_page: "200",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      speciesCountsUrl(PARIS),
      expect.objectContaining({
        next: { revalidate: 86400 },
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it("returns the 3 most observed species of each group, with a real Paris answer", async () => {
    fetchMock.mockResolvedValue(jsonResponse(parisResponse));

    const result = await getSpeciesNear(PARIS);
    const names = result.ok
      ? result.data.map((group) => [group.key, group.species.map((card) => card.name)])
      : null;

    expect(names).toEqual([
      ["oiseaux", ["Corneille noire", "Pigeon biset", "Pigeon ramier"]],
      ["insectes", ["Abeille domestique", "Coccinelle asiatique", "Gendarme"]],
      ["plantes", ["Pariétaire des murs", "Pâquerette vivace", "Cymbalaire des murs"]],
      ["autres-animaux", ["Zoropse à pattes épineuses", "Petit-gris", "Rat surmulot"]],
    ]);
  });

  it("drops the photo of the real bee, which has no licence", async () => {
    fetchMock.mockResolvedValue(jsonResponse(parisResponse));

    const result = await getSpeciesNear(PARIS);
    const bee = result.ok
      ? result.data[1].species.find((card) => card.scientificName === "Apis mellifera")
      : undefined;

    expect(bee).toMatchObject({ name: "Abeille domestique", photo: null });
  });

  it("leaves out a group with no species in the real answer", async () => {
    const withoutInsects = {
      ...parisResponse,
      results: parisResponse.results.filter(
        (result) => result.taxon.iconic_taxon_name !== "Insecta",
      ),
    };
    fetchMock.mockResolvedValue(jsonResponse(withoutInsects));

    const result = await getSpeciesNear(PARIS);

    expect(result.ok && result.data.map((group) => group.key)).toEqual([
      "oiseaux",
      "plantes",
      "autres-animaux",
    ]);
  });

  it("returns 'network' when fetch fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    expect(await getSpeciesNear(PARIS)).toEqual({ ok: false, reason: "network" });
  });

  it("returns 'timeout' when the request takes too long", async () => {
    fetchMock.mockRejectedValue(
      new DOMException("The operation timed out.", "TimeoutError"),
    );

    expect(await getSpeciesNear(PARIS)).toEqual({ ok: false, reason: "timeout" });
  });

  it("returns 'http' for a 429 status (too many requests)", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 429));

    expect(await getSpeciesNear(PARIS)).toEqual({ ok: false, reason: "http" });
  });

  it("returns 'invalid' when the answer has an unexpected shape", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ results: [{ count: "12" }] }));

    expect(await getSpeciesNear(PARIS)).toEqual({ ok: false, reason: "invalid" });
  });
});
