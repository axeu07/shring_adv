import { preload } from "react-dom";
import { Hero } from "@/components/home/Hero";
import { AdventureWays } from "@/components/home/AdventureWays";
import { UpcomingAdventures } from "@/components/home/UpcomingAdventures";
import { ExploreIndia } from "@/components/home/ExploreIndia";
import { Community } from "@/components/home/Community";
import { FinalInvitation } from "@/components/home/FinalInvitation";
import { getAllPackages, getFeaturedPackages, getSummaries } from "@/lib/content/packages";

/** Homepage — exactly six sections. Detailed content lives on /packages/[slug], /treks, /tours and /about. */
export default function Home() {
  // Hero atmosphere textures are CSS backgrounds (discovered late); hint them early.
  preload("/images/hero/cloud-far.webp", { as: "image", fetchPriority: "high" });
  preload("/images/hero/cloud-near.webp", { as: "image", fetchPriority: "high" });
  const all = getAllPackages();
  return (
    <>
      <Hero />
      <AdventureWays />
      <UpcomingAdventures packages={getSummaries(getFeaturedPackages())} />
      <ExploreIndia packages={getSummaries(all)} />
      <Community />
      <FinalInvitation trips={all.map((p) => p.title)} />
    </>
  );
}
