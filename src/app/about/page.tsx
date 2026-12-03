import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Community } from "@/components/home/Community";
import { PageFooter } from "@/components/ui/PageFooter";
import { Reveal } from "@/components/ui/Reveal";
import { SITE } from "@/data/site";
import { WhatsApp } from "@/components/ui/Icons";
import { getCommunityPhotos } from "@/lib/content/reviews";

export const metadata: Metadata = {
  title: "About",
  description: `${SITE.name} — ${SITE.philosophy} Treks, tours and group trips across Uttarakhand, Himachal, Kashmir and Rajasthan.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <section className="relative flex h-[70svh] min-h-[480px] items-end overflow-hidden bg-charcoal text-white">
        <Image src="/images/site/panel-groups.webp" alt="A Shring Adventures group on the Brahmatal summit" fill priority sizes="100vw" className="animate-[heroIn_1.4s_cubic-bezier(0.22,1,0.36,1)_both] object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,16,15,0.5)_0%,rgba(10,16,15,0.15)_40%,rgba(10,16,15,0.85)_100%)]" />
        <div className="container-x relative pb-14">
          <p className="eyebrow mb-4 text-orange">About Shring</p>
          <h1 className="max-w-3xl font-display text-[clamp(2.6rem,6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.045em]">More than trips. It&rsquo;s a community.</h1>
        </div>
      </section>

      <section className="bg-white py-20 md:py-28">
        <div className="container-x grid gap-10 md:grid-cols-12">
          <Reveal className="md:col-span-5">
            <p className="eyebrow mb-4 text-orange">What we do</p>
            <h2 className="h-section !text-[clamp(1.9rem,3.4vw,2.8rem)]">Treks, tours and trips built around people.</h2>
          </Reveal>
          <Reveal delay={120} className="space-y-5 text-[1.05rem] leading-relaxed text-charcoal/75 md:col-span-6 md:col-start-7">
            <p>
              Shring Adventures runs trekking adventures, group trips, complete tour packages and customised holidays across Uttarakhand,
              Himachal, Kashmir and Rajasthan.
            </p>
            <p>
              Our treks are led by qualified, experienced trek leaders with support staff and local guides, and our tours travel with a
              trip captain who stays with the group from pickup to drop-off.
            </p>
            <div className="flex flex-wrap gap-3 pt-3">
              <Link href="/treks" className="rounded-full bg-charcoal px-5 py-3 text-[0.92rem] font-medium text-white transition hover:bg-orange">Explore treks</Link>
              <Link href="/tours" className="rounded-full border border-charcoal/15 px-5 py-3 text-[0.92rem] transition hover:border-charcoal">Explore tours</Link>
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-2 py-3 text-[0.92rem] hover:text-orange"><WhatsApp /> WhatsApp</a>
            </div>
          </Reveal>
        </div>
      </section>

      <Community />

      <section aria-label="More #SAfam moments" className="bg-ivory pb-24">
        <div className="container-x columns-2 gap-3 md:columns-3 md:gap-4">
          {[...getCommunityPhotos(), ...["community-1", "community-4", "community-5", "community-6", "community-7"].map((n) => ({ src: `/images/site/${n}.webp`, alt: "Shring Adventures travellers on a trip", caption: "" }))].map((p, i) => (
            <Reveal key={p.src} variant="img" delay={(i % 3) * 80} as="figure" className="relative mb-3 overflow-hidden rounded-[16px] md:mb-4">
              <div>
                <Image src={p.src} alt={p.alt} width={800} height={600} sizes="(max-width: 768px) 50vw, 33vw" className="h-auto w-full" />
              </div>
            </Reveal>
          ))}
        </div>
      </section>
      <PageFooter />
    </>
  );
}
