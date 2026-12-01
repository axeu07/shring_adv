/**
 * Verified brand information — from the client's Instagram profile and official brochures.
 */
export const SITE = {
  name: "Shring Adventures",
  shortName: "Shring",
  philosophy: "More than trips. It's a community.",
  description:
    "Treks, group trips, complete tour packages and customised holidays across Uttarakhand, Himachal, Kashmir and Rajasthan. More than trips — a community.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://shringadventures.com",
  whatsapp: "https://wa.me/message/DDRU6H5CKFG4B1",
  instagram: "https://www.instagram.com/shringadventures/",
  instagramHandle: "@shringadventures",
  /** Printed on the Valley of Flowers and Kauri Pass brochures. Other brochures show +91 96754 69998 — confirm the primary line. */
  phone: { display: "+91 80064 59998", href: "tel:+918006459998" },
  communityTag: "#SAfam",
  regions: ["Uttarakhand", "Himachal", "Rajasthan", "Kashmir"],
} as const;

/** Set NEXT_PUBLIC_SHOW_SAMPLE_LABELS=false once all placeholder content has been replaced. */
export const SHOW_SAMPLE_LABELS = process.env.NEXT_PUBLIC_SHOW_SAMPLE_LABELS !== "false";

export const NAV_LINKS = [
  { label: "Treks", href: "/treks" },
  { label: "Tours", href: "/tours" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/#contact" },
] as const;
