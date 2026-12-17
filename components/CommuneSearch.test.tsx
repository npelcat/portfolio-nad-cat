// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("does not search with only 1 letter", async () => {
    render(<CommuneSearch />);

    type("S");
    await waitForPause();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends one search after a pause in typing", async () => {
    fetchMock.mockResolvedValue(communesResponse([]));
    render(<CommuneSearch />);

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
    render(<CommuneSearch />);

    type("Saint-Denis");
    await waitForPause();

    expect(screen.getByRole("status").textContent).toBe("Recherche en cours…");
  });

  it("lists links to the communes, with their department", async () => {
    fetchMock.mockResolvedValue(communesResponse([saintDenis974, saintDenis93]));
    render(<CommuneSearch />);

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
    render(<CommuneSearch />);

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
    render(<CommuneSearch />);

    type("Saint");
    await waitForPause();

    expect(screen.getByRole("status").textContent).toBe(message);
  });

  it("announces an error when the search fails", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 502 }));
    render(<CommuneSearch />);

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
    render(<CommuneSearch />);

    type("Sa");
    await waitForPause();
    type("Ajaccio");
    await waitForPause();
    await act(async () => answerOldSearch(communesResponse([saintDenis93])));

    expect(screen.getByRole("link").textContent).toBe("Ajaccio (2A · Corse-du-Sud)");
  });

  it("after a click, empties the field, closes the list and focuses the chosen commune", async () => {
    fetchMock.mockResolvedValue(communesResponse([ajaccio]));
    render(<CommuneSearch />);

    type("Ajaccio");
    await waitForPause();
    fireEvent.click(screen.getByRole("link"));

    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Commune choisie : Ajaccio");
    expect(document.activeElement).toBe(status);
    expect(screen.queryByRole("list")).toBeNull();
    expect((screen.getByLabelText("Rechercher une commune") as HTMLInputElement).value).toBe("");
  });

  it("clears the chosen commune message when typing again", async () => {
    fetchMock.mockResolvedValue(communesResponse([ajaccio]));
    render(<CommuneSearch />);

    type("Ajaccio");
    await waitForPause();
    fireEvent.click(screen.getByRole("link"));
    type("P");

    expect(screen.getByRole("status").textContent).toBe("");
  });
});
