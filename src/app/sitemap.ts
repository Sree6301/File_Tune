import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/pricing", "/learn", ...GUIDES.map((g) => `/learn/${g.slug}`), "/docs", "/about", "/contact", "/privacy", "/terms", "/refund", "/cookies"];
  return pages.map((path) => ({ url: `${SITE_URL}${path || "/"}` }));
}
