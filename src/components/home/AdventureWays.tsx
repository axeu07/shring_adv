import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "@/components/ui/Icons";
import { EnquireTrigger } from "@/components/ui/EnquireTrigger";
import { Split } from "@/components/ui/Split";
import { CUSTOM_TRIP } from "@/lib/enquiry";

const PANELS = [
  { n: "01", title: "Trekking adventures", line: "Summits, snow trails and alpine meadows with trek leaders who know every turn.", image: "/images/site/panel-trekking-tents.webp", alt: "Colourful Shring tents pitched on a snowy Himalayan campsite", href: "/treks", cta: "View treks" },
  { n: "02", title: "Complete tour packages", line: "Stays, transport and sightseeing, planned end to end — from Auli and Rishikesh to Rajasthan.", image: "/images/site/panel-tours-auli.webp", alt: "A skier carving down the snow slopes of Auli", href: "/tours", cta: "View tours" },
  { n: "03", title: "Customised group trips", line: "Your friends, your dates, your pace — we shape the journey around you.", image: "/images/site/panel-groups-snow.webp", alt: "A Shring group throwing snow in the air on a sunny winter trip", pos: "object-top", href: "#contact", cta: "Plan a group trip", custom: true },
] as const;

function PanelInner({ p }: { p: (typeof PANELS)[number] }) {
  return (
    <>
      <div className="absolute inset-0 overflow-hidden rounded-[22px]">
        <div data-parallax="0.16" className="absolute -inset-y-[10%] inset-x-0">
          <div className="tilt-media absolute inset-0">
            <Image src={p.image} alt={p.alt} fill sizes="(max-width: 768px) 84vw, 50vw" quality={70} className={`object-cover ${"pos" in p ? p.pos : ""} transition-transform duration-[1.4s] ease-cinema group-hover:scale-[1.05]`} />
          </div>
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,20,18,0)_40%,rgba(14,20,18,0.78)_100%)]" />
      </div>
      <div className="relative z-10 flex h-full flex-col justify-between p-6 text-white md:p-8">
        <span className="text-[0.8rem] tracking-[0.2em] text-white/70">{p.n}</span>
        <div>
          <h3 className="font-display text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] md:text-[2rem]">{p.title}</h3>
          <div className="grid grid-rows-[1fr] opacity-100 transition-[grid-template-rows,opacity] duration-700 ease-cinema md:grid-rows-[0fr] md:opacity-0 md:group-hover:grid-rows-[1fr] md:group-hover:opacity-100 md:group-focus-visible:grid-rows-[1fr] md:group-focus-visible:opacity-100">
            <p className="overflow-hidden text-[0.98rem] leading-relaxed text-white/80"><span className="block max-w-[28rem] pt-3">{p.line}</span></p>
          </div>
          <span className="mt-5 inline-flex items-center gap-2 text-[0.9rem] font-medium">
            {p.cta}
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15 transition-colors duration-300 group-hover:bg-orange"><ArrowUpRight /></span>
          </span>
        </div>
      </div>
    </>
  );
}

/**
 * Chapter 2 — The Departure. Server-rendered; hover expansion is pure CSS (flex-grow),
 * panels rise from a fanned stack as you scroll in (StoryDirector: data-panels).
 */
export function AdventureWays() {
  const cls =
    "press group relative block shrink-0 snap-center basis-[84vw] aspect-[3/4] sm:basis-[60vw] md:aspect-auto md:basis-0 md:h-full md:flex-1 transition-[flex-grow] duration-[900ms] ease-cinema md:group-hover/panels:flex-[0.75] md:hover:flex-[1.9]! md:focus-visible:flex-[1.9]!";
  return (
    <section id="adventures" data-chapter="2" data-chapter-title="The Departure" aria-labelledby="adventures-title" className="relative bg-ivory pb-24 pt-20 md:pb-36 md:pt-28">
      <div className="container-x">
        <div className="mb-12 flex flex-col justify-between gap-6 md:mb-16 md:flex-row md:items-end">
          <div>
            <p className="eyebrow mb-5 text-orange">02 · Find your adventure</p>
            <Split id="adventures-title" text="Adventure your way." className="h-section max-w-[14ch]" />
          </div>
          <p className="max-w-sm text-[1.02rem] leading-relaxed text-charcoal/70">
            Three ways to travel with us — from a weekend summit to a fully planned holiday for your whole crew.
          </p>
        </div>
      </div>

      <div data-panels data-drag-rail className="group/panels no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-[var(--gutter)] pb-2 md:mx-auto md:h-[clamp(520px,74vh,760px)] md:max-w-[1440px] md:snap-none md:gap-4 md:overflow-visible">
        {PANELS.map((p) =>
          "custom" in p ? (
            <EnquireTrigger key={p.n} trip={CUSTOM_TRIP} data-panel data-tilt className={cls}>
              <PanelInner p={p} />
            </EnquireTrigger>
          ) : (
            <Link key={p.n} href={p.href} data-panel data-tilt className={cls}>
              <PanelInner p={p} />
            </Link>
          )
        )}
      </div>
    </section>
  );
}
