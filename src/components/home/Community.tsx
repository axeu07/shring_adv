import Image from "next/image";
import { Reveal } from "@/components/ui/Reveal";
import { Instagram } from "@/components/ui/Icons";
import { SITE } from "@/data/site";
import { StoryReel } from "./StoryReel";
import { Split } from "@/components/ui/Split";
import { getReviewQuotes, getReviewVideos } from "@/lib/content/reviews";

/** Authentic #SAfam photographs taken from the client's brochures. */
const GALLERY = [
  { src: "/images/gallery/safam-1.webp", w: 1475, h: 1080, alt: "A large Shring group with the Indian flag and Kedarkantha Summit banner", caption: "Kedarkantha summit" },
  { src: "/images/site/community-2.webp", w: 890, h: 550, alt: "Shring travellers in helmets and life jackets before rafting in Rishikesh", caption: "Rafting, Rishikesh" },
  { src: "/images/gallery/safam-3.webp", w: 891, h: 1069, alt: "Trekkers holding a Chopta Chandrashila banner in the snow", caption: "Chandrashila" },
  { src: "/images/site/community-3.webp", w: 880, h: 630, alt: "Four friends holding a Shring Adventures banner in the Valley of Flowers", caption: "Valley of Flowers" },
  { src: "/images/gallery/safam-2.webp", w: 1024, h: 1010, alt: "Shring group with their banner in front of Tungnath temple", caption: "Tungnath" },
];

const TICKER = ["Unmatched quality", "Expert guidance", "Complete safety", "Worth every step", "#SAfam"];

/** Slowly spinning circular stamp: text on a circle path around a mountain mark. */
function WhyBadge() {
  return (
    <div aria-hidden className="why-badge relative hidden h-[150px] w-[150px] shrink-0 md:block lg:h-[180px] lg:w-[180px]">
      <svg viewBox="0 0 200 200" className="why-badge-ring absolute inset-0 h-full w-full">
        <defs>
          <path id="why-badge-circle" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <text className="fill-charcoal font-display text-[15px] font-semibold uppercase tracking-[0.32em]">
          <textPath href="#why-badge-circle" textLength="486" lengthAdjust="spacing">Not the cheapest · The best · </textPath>
        </text>
      </svg>
      <span className="absolute inset-[30%] grid place-items-center rounded-full bg-orange text-white shadow-[0_12px_30px_-8px_rgb(255_80_28/0.6)]">
        <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
          <path d="M2.5 19.5 9 8l4 6.5 2.5-3.5 6 8.5Z" /><path d="m7.4 10.8 1.6 1.4 1.5-1.3" />
        </svg>
      </span>
    </div>
  );
}

/** Section 5 — The Shring Community */
export function Community() {
  return (
    <section data-chapter="5" data-chapter-title="The Connection" aria-labelledby="community-title" className="bg-ivory py-24 md:py-36">
      <div className="container-x">
        <div className="mb-12 grid gap-8 md:mb-16 md:grid-cols-12 md:items-end">
          <Reveal className="md:col-span-7">
            <p className="eyebrow mb-5 text-orange">05 · {SITE.communityTag} · The Shring community</p>
            <Split id="community-title" text="Come as strangers. Leave as family." className="h-section max-w-[16ch]" />
          </Reveal>
          <Reveal delay={120} className="md:col-span-4 md:col-start-9">
            <p className="text-[1.02rem] leading-relaxed text-charcoal/70">
              {SITE.philosophy} Summit banners, shared chai, campfire stories — this is what travelling with Shring looks like.
            </p>
            <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 text-[0.92rem] font-medium underline-offset-4 hover:text-orange hover:underline">
              <Instagram /> Follow {SITE.instagramHandle}
            </a>
          </Reveal>
        </div>

        {/* Masonry: every photo keeps its natural shape — no cropping, no zoom. */}
        <div className="columns-2 gap-3 md:columns-3 md:gap-4">
          {GALLERY.map((g, i) => (
            <Reveal key={g.src} variant="img" delay={i * 90} as="figure" className="group relative mb-3 break-inside-avoid overflow-hidden rounded-[18px] md:mb-4">
              <Image src={g.src} alt={g.alt} width={g.w} height={g.h} sizes="(max-width: 768px) 50vw, 33vw" quality={80} className="block h-auto w-full" />
              <figcaption className="absolute bottom-3 left-3 rounded-full bg-charcoal/65 px-3 py-1 text-[0.72rem] text-white">{g.caption}</figcaption>
            </Reveal>
          ))}
        </div>

        <StoryReel videos={getReviewVideos()} quotes={getReviewQuotes()} />

        <div className="why-shring relative mt-20 border-t border-charcoal/10 pt-14 md:mt-28 md:pt-20">
          <div className="flex items-start justify-between gap-6">
            <h3 data-split className="split why-title" aria-label="Why Shring?">
              <span className="w" aria-hidden style={{ ["--wi" as string]: 0 }}><span className="why-outline">Why</span></span>{" "}
              <span className="w" aria-hidden style={{ ["--wi" as string]: 1 }}><span className="why-shine">Shring?</span></span>
            </h3>
            <WhyBadge />
          </div>

          {/* Ticker of what we stand for */}
          <div aria-hidden className="why-marquee -mx-[var(--gutter)] mt-10 overflow-hidden border-y border-charcoal/10 py-4 md:mt-14">
            <div className="why-marquee-track flex w-max">
              {[0, 1].map((k) => (
                <div key={k} className="flex shrink-0 items-center">
                  {TICKER.map((t) => (
                    <span key={t} className="flex items-center whitespace-nowrap font-display text-[clamp(1.1rem,2vw,1.6rem)] font-semibold tracking-[-0.02em]">
                      <span className="px-6 md:px-9">{t}</span>
                      <span className="text-orange">✦</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-12">
            <Reveal className="md:col-span-7">
              <p className="font-display text-[clamp(1.8rem,3.6vw,3rem)] font-semibold leading-[1.1] tracking-[-0.04em]">
                <span aria-hidden className="why-wave mr-2 inline-block">✋</span>We don&rsquo;t aim to be the cheapest&mdash;we aim to be{" "}
                <span className="why-underline">the best.</span>
              </p>
            </Reveal>
            <div className="grid gap-6 md:col-span-5 md:pt-2">
              <Reveal delay={140}>
                <p className="border-l-2 border-orange pl-5 text-[1.02rem] leading-relaxed text-charcoal/70">
                  At <strong className="font-semibold text-charcoal">Shring Adventures</strong>, we focus on delivering unmatched quality, expert guidance, and complete safety in the Himalayas. Because real adventures aren&rsquo;t meant to be cheap &ndash; they&rsquo;re meant to be worth it. 🏔️
                </p>
              </Reveal>
              <Reveal delay={260}>
                <p className="border-l-2 border-charcoal/15 pl-5 text-[1.02rem] leading-relaxed text-charcoal/70">
                  Every trek with us is more than just reaching the summit &ndash; it&rsquo;s about the journey, the people, and the strength you discover along the way. 🏔️✨
                </p>
              </Reveal>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
