// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { NextRouter } from "next/router";
// Internal Next.js path: without a router in this context, Link never calls onNavigate.
import { RouterContext } from "next/dist/shared/lib/router-context.shared-runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COMMUNE_SEARCH_LIMITS } from "@/lib/commune-search-limits";
import type { CommuneMatch } from "@/lib/communes";
import CommuneSearch, { SEARCH_DELAY_MS } from "./CommuneSearch";

const saintDenis93: CommuneMatch = {
  name: "Saint-Denis",
  code: "93066",
  department: { code: "93", name: "Seine-Saint-Denis" },
};
const saintDenis974: CommuneMatch = {
  name: "Saint-Denis",
  code: "97411",
  department: { code: "974", name: "La Réunion" },
};
const ajaccio: CommuneMatch = {
  name: "Ajaccio",
  code: "2A004",
  department: { code: "2A", name: "Corse-du-Sud" },
};

const fetchMock = vi.fn();
const push = vi.fn();
// Only the fields that Link reads.
const router = { pathname: "/biodiversite", asPath: "/biodiversite", push } as unknown as NextRouter;

function searchOn(currentCode: string) {
  return (
    <RouterContext.Provider value={router}>
      <CommuneSearch currentCode={currentCode} />
    </RouterContext.Provider>
  );
}

// Starts on the Paris page. The returned function plays a URL change (click, Back, Forward).
function renderSearch() {
  const { rerender } = render(searchOn("75056"));
  return (code: string) => rerender(searchOn(code));
}

function communesResponse(communes: CommuneMatch[]) {
  return new Response(JSON.stringify({ communes }));
}

function type(text: string) {
  fireEvent.change(screen.getByLabelText("Rechercher une commune"), {
    target: { value: text },
  });
}

// Runs the pause timer, then lets the fetch promises settle.
async function waitForPause() {
  await act(() => vi.advanceTimersByTimeAsync(SEARCH_DELAY_MS));
}

describe("CommuneSearch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    fetchMock.mockReset();
    push.mockReset();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("limits the field to the same length as the server", () => {
    renderSearch();

    expect(screen.getByLabelText("Rechercher une commune").getAttribute("maxlength")).toBe(
      String(COMMUNE_SEARCH_LIMITS.max),
    );
  });

  it("does not search with only 1 letter", async () => {
    renderSearch();

    type("S");
    await waitForPause();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends one search after a pause in typing", async () => {
    fetchMock.mockResolvedValue(communesResponse([]));
    renderSearch();

    type("Sa");
    type("Sai");
    type("Saint");
    await act(() => vi.advanceTimersByTimeAsync(SEARCH_DELAY_MS - 1));
    expect(fetchMock).not.toHaveBeenCalled();

    await waitForPause();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/communes?q=Saint", expect.anything());
  });

  it("announces the search while it runs", async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderSearch();

    type("Saint-Denis");
    await waitForPause();

    expect(screen.getByRole("status").textContent).toBe("Recherche en cours…");
  });

  it("lists links to the communes, with their department", async () => {
    fetchMock.mockResolvedValue(communesResponse([saintDenis974, saintDenis93]));
    renderSearch();

    type("Saint-Denis");
    await waitForPause();

    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Saint-Denis (974 · La Réunion)",
      "Saint-Denis (93 · Seine-Saint-Denis)",
    ]);
    expect(links[1].getAttribute("href")).toBe("/biodiversite?commune=93066");
  });

  it("shows only the name when the department is missing", async () => {
    fetchMock.mockResolvedValue(communesResponse([{ name: "Ajaccio", code: "2A004" }]));
    renderSearch();

    type("Ajaccio");
    await waitForPause();

    expect(screen.getByRole("link").textContent).toBe("Ajaccio");
  });

  it.each([
    [[ajaccio], "1 commune trouvée"],
    [[saintDenis974, saintDenis93], "2 communes trouvées"],
    [[], "Aucune commune trouvée."],
  ])("announces the number of communes found", async (communes, message) => {
    fetchMock.mockResolvedValue(communesResponse(communes));
    renderSearch();

    type("Saint");
    await waitForPause();

    expect(screen.getByRole("status").textContent).toBe(message);
  });

  it("announces an error when the search fails", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 502 }));
    renderSearch();

    type("Paris");
    await waitForPause();

    expect(screen.getByRole("status").textContent).toContain("ne fonctionne pas");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("never replaces a newer answer with an older one", async () => {
    let answerOldSearch: (response: Response) => void = () => {};
    fetchMock
      .mockReturnValueOnce(new Promise((resolve) => (answerOldSearch = resolve)))
      .mockResolvedValueOnce(communesResponse([ajaccio]));
    renderSearch();

    type("Sa");
    await waitForPause();
    type("Ajaccio");
    await waitForPause();
    await act(async () => answerOldSearch(communesResponse([saintDenis93])));

    expect(screen.getByRole("link").textContent).toBe("Ajaccio (2A · Corse-du-Sud)");
  });

  it("after a click, empties the field, closes the list and focuses the status", async () => {
    fetchMock.mockResolvedValue(communesResponse([ajaccio]));
    renderSearch();

    type("Ajaccio");
    await waitForPause();
    fireEvent.click(screen.getByRole("link"));

    expect(document.activeElement).toBe(screen.getByRole("status"));
    expect(screen.queryByRole("list")).toBeNull();
    expect((screen.getByLabelText("Rechercher une commune") as HTMLInputElement).value).toBe("");
  });

  it("shows the chosen commune only while its code is the one of the URL", async () => {
    fetchMock.mockResolvedValue(communesResponse([ajaccio]));
    const goTo = renderSearch();
    const status = () => screen.getByRole("status").textContent;

    type("Ajaccio");
    await waitForPause();
    fireEvent.click(screen.getByRole("link"));
    expect(status()).toBe("");

    goTo("2A004");
    expect(status()).toBe("Commune choisie : Ajaccio");

    goTo("75056");
    expect(status()).toBe("");

    goTo("2A004");
    expect(status()).toBe("Commune choisie : Ajaccio");
  });

  it("does not search again when only a space is added", async () => {
    fetchMock.mockResolvedValue(communesResponse([ajaccio]));
    renderSearch();

    type("Ajaccio");
    await waitForPause();
    type("Ajaccio ");
    await waitForPause();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("1 commune trouvée");
  });

  it("keeps the list after a Ctrl+click, which opens the commune in a new tab", async () => {
    fetchMock.mockResolvedValue(communesResponse([ajaccio]));
    renderSearch();

    type("Ajaccio");
    await waitForPause();
    fireEvent.click(screen.getByRole("link"), { ctrlKey: true });

    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("link")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("1 commune trouvée");
    expect((screen.getByLabelText("Rechercher une commune") as HTMLInputElement).value).toBe(
      "Ajaccio",
    );
  });

  it.each([
    ["a letter", "P"],
    ["only a space", " "],
  ])("clears the chosen commune message when typing %s", async (_, text) => {
    fetchMock.mockResolvedValue(communesResponse([ajaccio]));
    const goTo = renderSearch();

    type("Ajaccio");
    await waitForPause();
    fireEvent.click(screen.getByRole("link"));
    goTo("2A004");
    type(text);

    expect(screen.getByRole("status").textContent).toBe("");
  });
});
