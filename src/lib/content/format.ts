/** Pure helpers safe for client components (no content imports). */
import type { PackageKind, TravelPackage } from "./types";

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
export const formatINR = (n: number) => `₹${inr.format(n)}`;

export const kindLabel = (k: PackageKind) => (k === "trek" ? "Trek" : "Tour");

/** Lightweight shape passed to client components (cards, explorer). */
export type PackageSummary = Pick<
  TravelPackage,
  "slug" | "title" | "shortTitle" | "kind" | "region" | "location" | "summary" | "duration" | "maxAltitude" | "bestSeason" | "departures" | "fromPrice" | "map"
> & { cover: string; hero: string };

export const toSummary = (p: TravelPackage): PackageSummary => ({
  slug: p.slug, title: p.title, shortTitle: p.shortTitle, kind: p.kind, region: p.region, location: p.location,
  summary: p.summary, duration: p.duration, maxAltitude: p.maxAltitude, bestSeason: p.bestSeason,
  departures: p.departures, fromPrice: p.fromPrice, map: p.map, cover: p.images.thumb ?? p.images.cover,
  hero: p.images.cover,
});

/** "From ₹5,500" or "Price on request" — never invents a price. */
export const priceLabel = (p: { fromPrice: number | null }) => (p.fromPrice != null ? `From ${formatINR(p.fromPrice)}` : "Price on request");
