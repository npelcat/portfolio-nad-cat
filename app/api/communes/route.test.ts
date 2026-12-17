import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { COMMUNE_SEARCH_LIMITS } from "@/lib/commune-search-limits";

// vi.mock is moved to the top of the file, so the fake search must be created with vi.hoisted.
const searchCommunes = vi.hoisted(() => vi.fn());

vi.mock("@/lib/communes", () => ({ searchCommunes }));

import { GET } from "./route";

function getRequest(query: string) {
  return new NextRequest(`http://localhost/api/communes${query}`);
}

describe("GET /api/communes", () => {
  afterEach(() => {
    searchCommunes.mockReset();
  });

  it.each([
    ["is missing", ""],
    ["has only 1 letter", "?q=a"],
    ["has only 1 letter around spaces", "?q=%20a%20"],
    ["is too long", `?q=${"a".repeat(COMMUNE_SEARCH_LIMITS.max + 1)}`],
  ])("returns 400 when the text %s, without searching", async (_, query) => {
    const response = await GET(getRequest(query));

    expect(response.status).toBe(400);
    expect(searchCommunes).not.toHaveBeenCalled();
  });

  it("searches the text without the spaces around it", async () => {
    searchCommunes.mockResolvedValue({ ok: true, data: [] });

    await GET(getRequest("?q=%20Paris%20"));

    expect(searchCommunes).toHaveBeenCalledWith("Paris");
  });

  it("returns the communes without their center", async () => {
    searchCommunes.mockResolvedValue({
      ok: true,
      data: [
        {
          name: "Saint-Denis",
          code: "93066",
          center: { lat: 48.9378, lng: 2.3657 },
          department: { code: "93", name: "Seine-Saint-Denis" },
        },
      ],
    });

    const response = await GET(getRequest("?q=Saint-Denis"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      communes: [
        {
          name: "Saint-Denis",
          code: "93066",
          department: { code: "93", name: "Seine-Saint-Denis" },
        },
      ],
    });
  });

  it("returns 502 when the communes API fails", async () => {
    searchCommunes.mockResolvedValue({ ok: false, reason: "timeout" });

    const response = await GET(getRequest("?q=Paris"));

    expect(response.status).toBe(502);
  });
});
