import type { Metadata } from "next";
import { ListingPage } from "@/components/experience/ListingPage";
import { getPackagesByKind, getSummaries } from "@/lib/content/packages";

export const metadata: Metadata = {
  title: "Treks",
  description: "Himalayan treks with Shring Adventures — Kedarkantha, Valley of Flowers & Hemkund Sahib, Brahmatal, Kauri Pass, Har Ki Dun, Dayara Bugyal and Chopta Chandrashila.",
  alternates: { canonical: "/treks" },
};

export default function TreksPage() {
  return (
    <ListingPage
      eyebrow="Treks"
      title="Trails worth the climb."
      intro="Winter summits, flower valleys and high meadows across the Garhwal Himalaya — with trek leaders, local guides and a community that walks together."
      image="/images/packages/kauri-pass/cover.webp"
      imageAlt="Trekkers crossing snowfields on the Kauri Pass trek"
      packages={getSummaries(getPackagesByKind("trek"))}
    />
  );
}
