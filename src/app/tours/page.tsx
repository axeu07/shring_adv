import type { Metadata } from "next";
import { ListingPage } from "@/components/experience/ListingPage";
import { getPackagesByKind, getSummaries } from "@/lib/content/packages";

export const metadata: Metadata = {
  title: "Tours",
  description: "Complete tour packages with Shring Adventures — the Auli–Chopta–Rishikesh backpacking trip and Rajasthan's Jaipur, Udaipur, Jodhpur and Jaisalmer.",
  alternates: { canonical: "/tours" },
};

export default function ToursPage() {
  return (
    <ListingPage
      eyebrow="Tours"
      title="Journeys, fully planned."
      intro="Stays, transport, sightseeing and a trip captain with you throughout — so all you have to do is show up."
      image="/images/packages/rajasthan/1.webp"
      imageAlt="Jaisalmer Fort rising above the Golden City"
      packages={getSummaries(getPackagesByKind("tour"))}
    />
  );
}
