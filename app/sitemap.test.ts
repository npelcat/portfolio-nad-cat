import { describe, expect, it } from "vitest";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("lists the home page, the live energy page and the biodiversity page with full URLs", () => {
    expect(sitemap().map((entry) => entry.url)).toEqual([
      "https://www.nadegepelcat.com",
      "https://www.nadegepelcat.com/energie",
      "https://www.nadegepelcat.com/biodiversite",
    ]);
  });
});
