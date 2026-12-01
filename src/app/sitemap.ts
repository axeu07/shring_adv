import type { MetadataRoute } from "next";
import { SITE } from "@/data/site";
import { getAllPackages } from "@/lib/content/packages";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/treks", "/tours", "/about"].map((p) => ({ url: `${SITE.url}${p}`, changeFrequency: "weekly" as const, priority: p ? 0.8 : 1 }));
  const packages = getAllPackages().map((p) => ({ url: `${SITE.url}/packages/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.9 }));
  return [...pages, ...packages];
}
