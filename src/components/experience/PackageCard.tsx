import Image from "next/image";
import { TransitionLink } from "@/components/ui/TransitionLink";
import { ArrowUpRight, Pin } from "@/components/ui/Icons";
import { kindLabel, priceLabel, type PackageSummary } from "@/lib/content/format";

/**
 * Server-rendered package card (no client JS of its own). The photo responds to the
 * cursor via StoryDirector's delegated [data-tilt] handler, and morphs into the detail
 * page hero through TransitionLink's shared-element view transition.
 */
export function PackageCard({ pkg, sizes = "(max-width: 768px) 78vw, 26vw", className = "", priority = false }: { pkg: PackageSummary; sizes?: string; className?: string; priority?: boolean }) {
  const meta = [pkg.duration.label, pkg.maxAltitude?.split(" (")[0] ?? pkg.bestSeason].filter(Boolean).join(" · ");
  return (
    <TransitionLink href={`/packages/${pkg.slug}`} preloadImage={pkg.hero} className={`press group block ${className}`} aria-label={`${pkg.title} — ${pkg.location}`}>
      <div data-tilt className="relative aspect-[4/5] overflow-hidden rounded-[18px] bg-ivory-deep">
        <div data-shared className="absolute inset-0">
          <div className="tilt-media absolute inset-0">
            <Image src={pkg.cover} alt={`${pkg.title}, ${pkg.location}`} fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-[1.2s] ease-cinema group-hover:scale-[1.05]" />
          </div>
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.28)_0%,rgba(0,0,0,0)_30%,rgba(0,0,0,0)_60%,rgba(0,0,0,0.4)_100%)]" />
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[0.72rem] font-medium text-charcoal">{kindLabel(pkg.kind)}</span>
        {pkg.departures[0] && (
          <span className="absolute right-4 top-4 rounded-full bg-orange px-3 py-1 text-[0.72rem] font-medium text-white">Departs {pkg.departures[0].date}</span>
        )}
        <span className="absolute bottom-4 right-4 grid h-11 w-11 translate-y-2 place-items-center rounded-full bg-orange text-lg text-white opacity-0 transition-all duration-500 ease-cinema group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100 max-md:translate-y-0 max-md:opacity-100">
          <ArrowUpRight />
        </span>
      </div>
      <div className="pt-4">
        <p className="flex items-center gap-1.5 text-[0.8rem] text-charcoal/60"><Pin /> {pkg.location}</p>
        <h3 className="mt-1.5 font-display text-[1.3rem] font-semibold tracking-[-0.025em]">{pkg.title}</h3>
        <div className="mt-2 flex items-center justify-between gap-3 text-[0.88rem]">
          <span className="truncate text-charcoal/70">{meta}</span>
          <span className="whitespace-nowrap font-medium text-charcoal">{priceLabel(pkg)}</span>
        </div>
        <span className="mt-4 inline-flex items-center gap-1.5 border-b border-charcoal/20 pb-0.5 text-[0.88rem] font-medium transition-colors group-hover:border-orange group-hover:text-orange">
          Explore <ArrowUpRight className="text-[0.85rem]" />
        </span>
      </div>
    </TransitionLink>
  );
}

/** Tags used by <Filterable> for DOM-driven filtering. */
export const cardTags = (p: PackageSummary) => `${p.kind} ${p.region} ${p.duration.days <= 5 ? "short" : "long"}`;
