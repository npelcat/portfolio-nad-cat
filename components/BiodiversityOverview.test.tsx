// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Commune } from "@/lib/communes";
import { RADIUS_KM, type SpeciesCard, type SpeciesGroup } from "@/lib/inaturalist";
import BiodiversityOverview from "./BiodiversityOverview";

const PARIS: Commune = { name: "Paris", code: "75056", center: { lat: 48.86, lng: 2.35 } };

function makeSpecies(overrides: Partial<SpeciesCard> = {}): SpeciesCard {
  return {
    taxonId: 3017,
    name: "Pigeon biset",
    scientificName: "Columba livia",
    count: 1234,
    photo: {
      url: "https://inaturalist-open-data.s3.amazonaws.com/photos/1/medium.jpg",
      credit: "(c) Jane Doe, some rights reserved (CC BY-NC)",
      license: "cc-by-nc",
    },
    ...overrides,
  };
}

function renderGroups(groups: SpeciesGroup[]) {
  render(<BiodiversityOverview result={{ status: "ok", commune: PARIS, groups }} />);
}

function renderOneSpecies(species: SpeciesCard) {
  renderGroups([{ key: "oiseaux", label: "Oiseaux", species: [species] }]);
}

describe("BiodiversityOverview", () => {
  afterEach(cleanup);

  it("shows the commune name and the search radius", () => {
    renderGroups([]);

    expect(screen.getByText(/^Paris : /).textContent).toBe(
      `Paris : les espèces les plus observées dans un rayon de ${RADIUS_KM} km`,
    );
  });

  it("shows one level 2 heading per group, in the given order", () => {
    renderGroups([
      { key: "oiseaux", label: "Oiseaux", species: [makeSpecies()] },
      { key: "plantes", label: "Plantes", species: [makeSpecies({ taxonId: 1 })] },
    ]);

    const headings = screen.getAllByRole("heading", { level: 2 });

    expect(headings.map((heading) => heading.textContent)).toEqual(["Oiseaux", "Plantes"]);
  });

  it("shows one card with a level 3 heading per species", () => {
    renderGroups([
      {
        key: "oiseaux",
        label: "Oiseaux",
        species: [
          makeSpecies({ taxonId: 1, name: "Pigeon biset" }),
          makeSpecies({ taxonId: 2, name: "Corneille noire" }),
          makeSpecies({ taxonId: 3, name: "Mésange charbonnière" }),
        ],
      },
    ]);
    const group = screen.getByRole("region", { name: "Oiseaux" });

    const names = within(group)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);

    expect(names).toEqual(["Pigeon biset", "Corneille noire", "Mésange charbonnière"]);
  });

  it("shows the scientific name, the observation count and the iNaturalist link", () => {
    renderOneSpecies(makeSpecies());

    expect(screen.getByText("Columba livia").getAttribute("lang")).toBe("la");
    expect(screen.getByText(/^1\s234 observations$/)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Voir sur iNaturalist : Pigeon biset/ }).getAttribute("href"),
    ).toBe("https://www.inaturalist.org/taxa/3017");
  });

  it("writes observation in the singular for one observation", () => {
    renderOneSpecies(makeSpecies({ count: 1 }));

    expect(screen.getByText("1 observation")).toBeTruthy();
  });

  it("shows the photo with its alt text, credit and licence", () => {
    renderOneSpecies(makeSpecies());

    expect(screen.getByRole("img", { name: "Pigeon biset" })).toBeTruthy();
    expect(screen.getByText(/Jane Doe/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "CC BY-NC" }).getAttribute("href")).toBe(
      "https://creativecommons.org/licenses/by-nc/4.0/deed.fr",
    );
  });

  it("loads only the first photo eagerly, even when the first species has none", () => {
    renderGroups([
      {
        key: "oiseaux",
        label: "Oiseaux",
        species: [
          makeSpecies({ taxonId: 1, name: "Pigeon biset", photo: null }),
          makeSpecies({ taxonId: 2, name: "Corneille noire" }),
        ],
      },
      { key: "plantes", label: "Plantes", species: [makeSpecies({ taxonId: 3, name: "Lierre" })] },
    ]);

    const loading = screen
      .getAllByRole("img")
      .map((img) => [img.getAttribute("alt"), img.getAttribute("loading")]);

    expect(loading).toEqual([
      ["Corneille noire", "eager"],
      ["Lierre", "lazy"],
    ]);
  });

  it("shows a hidden icon instead of a photo when there is none", () => {
    renderOneSpecies(makeSpecies({ photo: null }));

    expect(screen.queryByRole("img")).toBeNull();
    expect(document.querySelector("svg.lucide-leaf")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("says so when no species was observed", () => {
    renderGroups([]);

    expect(screen.getByText(/Aucune espèce sauvage/)).toBeTruthy();
  });

  it("shows a fallback with a link to iNaturalist when the API is down", () => {
    render(<BiodiversityOverview result={{ status: "unavailable", code: "2A004" }} />);

    expect(screen.getByText(/ne sont pas disponibles/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "le site d'iNaturalist" })).toBeTruthy();
  });

  it("offers to reload the page of the same commune when the API is down", () => {
    render(<BiodiversityOverview result={{ status: "unavailable", code: "2A004" }} />);

    expect(screen.getByRole("link", { name: "Réessayer" }).getAttribute("href")).toBe(
      "/biodiversite?commune=2A004",
    );
  });

  it("links to the Paris page when the commune is unknown", () => {
    render(<BiodiversityOverview result={{ status: "unknown-commune" }} />);

    expect(screen.getByText(/Cette commune est introuvable/)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Voir les espèces autour de Paris" }).getAttribute("href"),
    ).toBe("/biodiversite");
  });
});
