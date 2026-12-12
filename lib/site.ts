import { PROFILE } from "@/content/profile";

// The site redirects nadegepelcat.com to the www address, so www is the canonical one.
export const SITE_URL = "https://www.nadegepelcat.com";

// Pages that set their own openGraph replace the layout's one (shallow merge),
// so they spread this base to keep the shared fields.
export const BASE_OPEN_GRAPH = {
  siteName: PROFILE.name,
  locale: "fr_FR",
  type: "website",
} as const;
