/**
 * Content schema for packages. The JSON files in /content are the current source;
 * a future CMS / Super Admin panel only needs to return objects of these shapes
 * from the functions in ./packages.ts.
 */
import type { RegionId } from "@/data/regions";

export type PriceOption = {
  label: string;
  price: number;
  originalPrice?: number;
  tag?: string;
  gst?: string;
  unit?: string;
};

export type Pricing = {
  basis: string;
  currency: "INR";
  options: PriceOption[];
  bookingAmount?: number;
  addons?: { label: string; price: number }[];
  notes?: string[];
};

export type ItineraryDay = {
  day: number;
  title: string;
  meta?: string;
  stay?: string;
  points: string[];
  notes?: string[];
};

export type Departure = { date: string; note?: string };

export type PackageSource = {
  slug: string;
  title: string;
  shortTitle: string;
  /** Optional manual override; otherwise derived by classifyKind(). */
  kind?: PackageKind;
  region: RegionId;
  location: string;
  summary: string;
  duration: { label: string; days: number; nights?: number };
  startEnd: string;
  maxAltitude?: string;
  bestSeason?: string;
  difficulty?: string;
  highlights: string[];
  departures: Departure[];
  pickup?: { point: string; time?: string };
  dropoff?: { time?: string; note?: string };
  pricing: Pricing;
  itinerary: ItineraryDay[];
  inclusions: { label: string; text: string }[];
  exclusions: string[];
  exclusionNotes?: string[];
  policies: string[];
  packingList?: string;
  images: { cover: string; /** Portrait card thumbnail; falls back to cover. */ thumb?: string; gallery: string[] };
  brochure: string;
  map: { coords: [number, number]; route?: [number, number][] };
  featured: boolean;
  order: number;
  source: { file: string; pages: number };
  /** Inconsistencies / gaps found in the brochure — for the client, not rendered publicly. */
  reviewNotes?: string[];
};

export type PackageKind = "trek" | "tour";

export type TravelPackage = PackageSource & { kind: PackageKind; fromPrice: number | null };

export type PolicySection = { heading?: string; items: string[] };
export type Policy = { title: string; source: string; sections: PolicySection[] };
