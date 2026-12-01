/**
 * Package data access. UI components import only from here — never from /content directly —
 * so the JSON source can later be swapped for a CMS / admin API without touching components.
 */
import type { PackageKind, PackageSource, Policy, TravelPackage } from "./types";
import policyData from "../../../content/policies.json";

import auli from "../../../content/packages/auli-chopta-rishikesh.json";
import brahmatal from "../../../content/packages/brahmatal.json";
import chopta from "../../../content/packages/chopta-chandrashila.json";
import dayara from "../../../content/packages/dayara-bugyal.json";
import harKiDun from "../../../content/packages/har-ki-dun.json";
import kauri from "../../../content/packages/kauri-pass.json";
import kedarkantha from "../../../content/packages/kedarkantha.json";
import rajasthan from "../../../content/packages/rajasthan.json";
import vof from "../../../content/packages/valley-of-flowers-hemkund-sahib.json";

const SOURCES = [auli, brahmatal, chopta, dayara, harKiDun, kauri, kedarkantha, rajasthan, vof] as unknown as PackageSource[];

/**
 * Automatic categorisation: a package is a trek when at least 40% of its itinerary days
 * involve trekking; otherwise it is a tour (road trips, sightseeing, backpacking circuits).
 * A `kind` set explicitly in the source always wins.
 */
export function classifyKind(p: PackageSource): PackageKind {
  if (p.kind) return p.kind;
  const trekDays = p.itinerary.filter((d) => /\btrek/i.test(`${d.title} ${d.meta ?? ""} ${d.points.join(" ")}`)).length;
  return trekDays / Math.max(1, p.itinerary.length) >= 0.4 ? "trek" : "tour";
}

const normalise = (p: PackageSource): TravelPackage => ({
  ...p,
  kind: classifyKind(p),
  fromPrice: p.pricing.options.length ? Math.min(...p.pricing.options.map((o) => o.price)) : null,
});

const PACKAGES: TravelPackage[] = SOURCES.map(normalise).sort((a, b) => a.order - b.order);

export const getAllPackages = () => PACKAGES;
export const getPackage = (slug: string) => PACKAGES.find((p) => p.slug === slug);
export const getPackagesByKind = (kind: PackageKind) => PACKAGES.filter((p) => p.kind === kind);
export const getFeaturedPackages = () => PACKAGES.filter((p) => p.featured);
export const getPackagesByRegion = (region: string) => PACKAGES.filter((p) => p.region === region);

export const getPolicy = (id: string) => (policyData.policies as Record<string, Policy>)[id];
export const getPackingList = (id?: string) => (id ? (policyData.packingLists as Record<string, string[]>)[id] : undefined);

export { formatINR, kindLabel, priceLabel, toSummary } from "./format";
import { toSummary as _toSummary } from "./format";

export const getSummaries = (list: TravelPackage[] = PACKAGES) => list.map(_toSummary);
