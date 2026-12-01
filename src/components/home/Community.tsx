import Image from "next/image";
import { Reveal } from "@/components/ui/Reveal";
import { Instagram } from "@/components/ui/Icons";
import { SITE } from "@/data/site";
import { StoryReel } from "./StoryReel";
import { Split } from "@/components/ui/Split";
import { getReviewQuotes, getReviewVideos } from "@/lib/content/reviews";

/** Authentic #SAfam photographs taken from the client's brochures. */
const GALLERY = [
  { src: "/images/gallery/safam-1.webp", alt: "A large Shring group with the Indian flag and Kedarkantha Summit banner", caption: "Kedarkantha summit", span: "col-span-6 md:col-span-5 md:row-span-2", aspect: "aspect-[4/5] md:aspect-auto md:h-full" },
  { src: "/images/site/community-2.webp", alt: "Shring travellers in helmets and life jackets before rafting in Rishikesh", caption: "Rafting, Rishikesh", span: "col-span-6 md:col-span-4", aspect: "aspect-[4/5] md:aspect-[4/3]" },
  { src: "/images/gallery/safam-3.webp", alt: "Trekkers holding a Chopta Chandrashila banner in the snow", caption: "Chandrashila", span: "col-span-12 md:col-span-3", aspect: "aspect-[16/10] md:aspect-[3/4]" },
  { src: "/images/site/community-3.webp", alt: "Four friends holding a Shring Adventures banner in the Valley of Flowers", caption: "Valley of Flowers", span: "col-span-6 md:col-span-3", aspect: "aspect-square md:aspect-[3/4]" },
  { src: "/images/gallery/safam-2.webp", alt: "Shring group with their banner in front of Tungnath temple", caption: "Tungnath", span: "col-span-6 md:col-span-4", aspect: "aspect-square md:aspect-[4/3]" },
];

const WHY = [
  {
    n: "01",
    title: "Local expertise",
    text: "Every trek runs with a qualified, experienced trek leader, support staff and local guides who know these trails — and a trip captain who stays with the group throughout.",
  },
  {
    n: "02",
    title: "Safety on the trail",
    text: "Walkie-talkies, first-aid kits with oximeter, blood-pressure monitor and oxygen cylinder, and micro spikes and gaiters on winter treks. Guide ratios as close as 1:10.",
  },
  {
    n: "03",
    title: "A real community",
    text: "More than trips — #SAfam. Small, shared journeys where strangers become friends, and every camp follows Leave No Trace.",
  },
];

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

        <div className="grid grid-cols-12 gap-3 md:auto-rows-[minmax(0,1fr)] md:gap-4">
          {GALLERY.map((g, i) => (
            <Reveal key={g.src} variant="img" delay={i * 90} as="figure" className={`group relative overflow-hidden rounded-[18px] ${g.span} ${g.aspect}`}>
              <div className="absolute inset-0" data-tilt>
                <div data-parallax="0.12" className="absolute -inset-y-[8%] inset-x-0">
                  <div className="tilt-media absolute inset-0">
                    <Image src={g.src} alt={g.alt} fill sizes="(max-width: 768px) 50vw, 40vw" quality={70} className="object-cover" />
                  </div>
                </div>
                <figcaption className="absolute bottom-3 left-3 rounded-full bg-charcoal/65 px-3 py-1 text-[0.72rem] text-white">{g.caption}</figcaption>
              </div>
            </Reveal>
          ))}
        </div>

        <StoryReel videos={getReviewVideos()} quotes={getReviewQuotes()} />

        <div className="mt-20 grid gap-10 border-t border-charcoal/10 pt-12 md:mt-28 md:grid-cols-12">
          <Reveal className="md:col-span-3">
            <h3 className="font-display text-[1.6rem] font-semibold tracking-[-0.03em]">Why Shring</h3>
          </Reveal>
          <div className="grid gap-10 sm:grid-cols-3 md:col-span-9">
            {WHY.map((w, i) => (
              <Reveal key={w.n} delay={i * 110}>
                <span className="text-[0.8rem] tracking-[0.18em] text-orange">{w.n}</span>
                <h4 className="mt-3 font-display text-[1.15rem] font-semibold">{w.title}</h4>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-charcoal/70">{w.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
