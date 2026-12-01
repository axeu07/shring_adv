"use client";
import { SITE } from "@/data/site";
import { getLenis } from "@/components/providers/SmoothScroll";

export const ENQUIRY_EVENT = "shring:enquire";
export const CUSTOM_TRIP = "Customised group trip";

/** Pre-selects a trip in the homepage enquiry form and scrolls to it. */
export function requestEnquiry(trip?: string) {
  window.dispatchEvent(new CustomEvent(ENQUIRY_EVENT, { detail: { trip } }));
  const target = document.getElementById("contact");
  if (!target) {
    window.location.href = "/#contact";
    return;
  }
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
  else target.scrollIntoView({ behavior: "smooth" });
}

export type EnquiryData = {
  name: string;
  phone: string;
  trip: string;
  month: string;
  people: string;
  message: string;
};

export function buildEnquiryMessage(d: EnquiryData) {
  return [
    `Hi ${SITE.name}! I'd like to plan an adventure.`,
    ``,
    `Name: ${d.name}`,
    `Phone: ${d.phone}`,
    `Trip: ${d.trip || "Not sure yet"}`,
    d.month ? `Preferred month: ${d.month}` : null,
    d.people ? `Group size: ${d.people}` : null,
    d.message ? `Notes: ${d.message}` : null,
  ]
    .filter((l): l is string => l !== null)
    .join("\n");
}
