/**
 * Site search index. Built on the server (from packages, regions and pages) and passed to the
 * client search box as a small array, so package JSON never ships in the client bundle.
 */
import { getAllPackages, kindLabel, priceLabel } from "./packages";
import { REGIONS } from "@/data/regions";

export type SearchItem = {
  href: string;
  title: string;
  /** Second line in the results list. */
  sub: string;
  /** Badge: Trek, Tour, Region or Page. */
  type: "Trek" | "Tour" | "Region" | "Page";
  thumb?: string;
  /** Lower-cased text the query is matched against. */
  text: string;
};

const lc = (...parts: (string | undefined | null)[]) => parts.filter(Boolean).join(" ").toLowerCase();

export function getSearchIndex(): SearchItem[] {
  const packages = getAllPackages();

  const pkgItems: SearchItem[] = packages.map((p) => {
    const region = REGIONS.find((r) => r.id === p.region);
    return {
      href: `/packages/${p.slug}`,
      title: p.shortTitle || p.title,
      sub: [p.location, p.duration.label, priceLabel(p)].filter(Boolean).join(" · "),
      type: kindLabel(p.kind),
      thumb: p.images.thumb ?? p.images.cover,
      text: lc(
        p.title, p.shortTitle, p.location, region?.name, p.kind, p.kind === "trek" ? "trek trekking hike" : "tour trip",
        "package", p.summary, p.highlights.join(" "), p.bestSeason, p.difficulty, p.maxAltitude, p.duration.label,
      ),
    };
  });

  const regionItems: SearchItem[] = REGIONS.map((r) => {
    const count = packages.filter((p) => p.region === r.id).length;
    return {
      href: "/#explore",
      title: r.name,
      sub: count ? `${r.tagline} · ${count} ${count === 1 ? "package" : "packages"}` : `${r.tagline} · custom trips on request`,
      type: "Region",
      text: lc(r.name, r.tagline, r.description, "region destination state"),
    };
  });

  const pageItems: SearchItem[] = [
    { href: "/treks", title: "All treks", sub: "Himalayan treks for every level", type: "Page", text: "treks trekking hikes all treks list" },
    { href: "/tours", title: "All tours", sub: "Road trips, circuits and tour packages", type: "Page", text: "tours tour packages trips holidays all tours list" },
    { href: "/about", title: "About Shring", sub: "Who we are and how we travel", type: "Page", text: "about us team company community story who we are" },
    { href: "/#contact", title: "Contact & plan a trip", sub: "WhatsApp, call or send an enquiry", type: "Page", text: "contact enquiry enquire call phone whatsapp book booking custom trip plan" },
  ];

  return [...pkgItems, ...regionItems, ...pageItems];
}
