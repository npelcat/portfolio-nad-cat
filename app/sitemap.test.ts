import { describe, expect, it } from "vitest";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("lists the home page and the live energy page with full URLs", () => {
    expect(sitemap().map((entry) => entry.url)).toEqual([
      "https://www.nadegepelcat.com",
      "https://www.nadegepelcat.com/energie",
    ]);
  });
});
