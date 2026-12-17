import type { MetadataRoute } from "next";
import { BIODIVERSITY_PAGE } from "@/content/biodiversity";
import { ENERGY_PAGE } from "@/content/energy";
import { SITE_URL } from "@/lib/site";

// No lastModified: the site has no reliable date to give for each page.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL },
    { url: `${SITE_URL}${ENERGY_PAGE.href}` },
    { url: `${SITE_URL}${BIODIVERSITY_PAGE.href}` },
  ];
}
