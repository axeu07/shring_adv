import Link from "next/link";
import { REGIONS } from "@/data/regions";
import type { PackageSummary } from "@/lib/content/format";
import { PackageCard, cardTags } from "@/components/experience/PackageCard";
import { Filterable } from "@/components/ui/Filterable";
import { RailControls } from "@/components/ui/RailControls";
import { Split } from "@/components/ui/Split";

/**
 * Chapter 3 — The Discovery. Server-rendered rail; only the filter chips hydrate.
 * Cards rise into place with a scroll-scrubbed stagger (StoryDirector: data-rise).
 */
export function UpcomingAdventures({ packages }: { packages: PackageSummary[] }) {
  const regions = REGIONS.filter((r) => packages.some((p) => p.region === r.id));
  const filters = [
    { id: "all", label: "All" },
    { id: "trek", label: "Treks" },
    { id: "tour", label: "Tours" },
    ...regions.map((r) => ({ id: r.id, label: r.name })),
  ];

  return (
    <section data-chapter="3" data-chapter-title="The Discovery" aria-labelledby="upcoming-title" className="relative overflow-hidden bg-ivory py-24 md:py-36">
      <div className="container-x">
        <div className="mb-10 md:mb-14">
          <p className="eyebrow mb-5 text-orange">03 · Upcoming adventures</p>
          <Split id="upcoming-title" text="The mountains are calling." className="h-section" />
        </div>
      </div>

      <Filterable
        filters={filters}
        label="Filter adventures"
        headerClassName="container-x mb-8"
        chipClassName="text-charcoal"
        controls={<RailControls target="upcoming-rail" label="adventures" />}
        railClassName=""
      >
        <div
          id="upcoming-rail"
          data-drag-rail
          data-rise
          className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-[var(--gutter)] px-[var(--gutter)] pb-4 md:gap-6 xl:px-[max(var(--gutter),calc((100vw-1440px)/2+var(--gutter)))]"
        >
          {packages.map((pkg) => (
            <div key={pkg.slug} data-item data-tags={cardTags(pkg)} data-card className="w-[74vw] shrink-0 snap-start sm:w-[42vw] md:w-[30vw] lg:w-[23vw] xl:w-[300px]">
              <PackageCard pkg={pkg} />
            </div>
          ))}
        </div>
      </Filterable>

      <div className="container-x mt-10 flex flex-col items-start gap-4 text-[0.85rem] text-charcoal/55 sm:flex-row sm:items-center sm:justify-between">
        <p>Prices are per person as listed in each package brochure. Departure dates are shared on WhatsApp.</p>
        <div className="flex gap-5">
          <Link href="/treks" className="press font-medium text-charcoal underline-offset-4 hover:text-orange hover:underline">All treks</Link>
          <Link href="/tours" className="press font-medium text-charcoal underline-offset-4 hover:text-orange hover:underline">All tours</Link>
        </div>
      </div>
    </section>
  );
}
