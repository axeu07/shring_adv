/** Pre-filled text for every WhatsApp button on the site. */
const WHATSAPP_MESSAGE = "Hey Shring Adventures! 🏔️ Ready for my next adventure. Let's plan my next Adventure.";

/**
 * Verified brand information — from the client's Instagram profile and official brochures.
 */
export const SITE = {
  name: "Shring Adventures",
  shortName: "Shring",
  philosophy: "More than trips. It's a community.",
  description:
    "Explore Uttarakhand, Himachal Pradesh and Kashmir with Shring Adventures. Discover Himalayan treks, adventure activities, customized tour packages and more.",
  url: "https://shringadventures.com",
  /**
   * Same number as the business short link wa.me/message/DDRU6H5CKFG4B1, which can't take ?text=.
   * Uses api.whatsapp.com rather than wa.me: wa.me's redirect turns the emoji into "�".
   */
  whatsapp: `https://api.whatsapp.com/send?phone=918006459998&text=${encodeURIComponent(WHATSAPP_MESSAGE)}`,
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
