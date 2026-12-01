import Image from "next/image";
import type { PackageSummary } from "@/lib/content/format";
import { REGIONS } from "@/data/regions";
import { PackageCard, cardTags } from "./PackageCard";
import { Filterable } from "@/components/ui/Filterable";
import { PageFooter } from "@/components/ui/PageFooter";
import { Split } from "@/components/ui/Split";

/** Shared template for /treks and /tours — server-rendered grid, DOM-driven filters. */
export function ListingPage({ eyebrow, title, intro, image, imageAlt, packages }: { eyebrow: string; title: string; intro: string; image: string; imageAlt: string; packages: PackageSummary[] }) {
  const regions = REGIONS.filter((r) => packages.some((p) => p.region === r.id));
  const filters = [
    { id: "all", label: "All" },
    ...(regions.length > 1 ? regions.map((r) => ({ id: r.id, label: r.name })) : []),
    { id: "short", label: "Up to 5 days" },
    { id: "long", label: "6 days +" },
  ];
  return (
    <>
      <section className="relative flex h-[62svh] min-h-[440px] items-end overflow-hidden bg-charcoal text-white">
        <div data-parallax="0.18" className="absolute -inset-y-[10%] inset-x-0">
          <Image src={image} alt={imageAlt} fill priority sizes="100vw" quality={70} className="animate-[heroIn_2.2s_cubic-bezier(0.22,1,0.36,1)_both] object-cover" />
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,16,15,0.55)_0%,rgba(10,16,15,0.15)_40%,rgba(10,16,15,0.8)_100%)]" />
        <div className="container-x relative pb-12 md:pb-16">
          <p className="eyebrow mb-4 text-orange">{eyebrow}</p>
          <Split as="h1" eager text={title} className="font-display text-[clamp(2.6rem,6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.045em]" />
          <p className="mt-4 max-w-xl text-white/80">{intro}</p>
        </div>
      </section>
      <section className="bg-ivory py-16 md:py-24">
        <div className="container-x">
          <Filterable filters={filters} label="Filter packages" headerClassName="mb-10" emptyText="Nothing matches that filter yet — try another.">
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((p, i) => (
                <div key={p.slug} data-item data-tags={cardTags(p)}>
                  <PackageCard pkg={p} priority={i < 3} sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw" />
                </div>
              ))}
            </div>
          </Filterable>
        </div>
      </section>
      <PageFooter />
    </>
  );
}
