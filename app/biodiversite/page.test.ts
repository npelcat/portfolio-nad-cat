import { describe, expect, it } from "vitest";
import { metadata } from "./page";

describe("/biodiversite metadata", () => {
  // Next.js replaces the whole openGraph object of the layout (shallow merge),
  // so the page must keep the shared fields itself.
  it("keeps the shared Open Graph fields with its own URL", () => {
    expect(metadata.openGraph).toMatchObject({
      url: "/biodiversite",
      siteName: "Nadège Pelcat",
      locale: "fr_FR",
      type: "website",
    });
  });
});
