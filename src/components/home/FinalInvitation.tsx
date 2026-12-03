import Image from "next/image";
import Link from "next/link";
import { EnquiryForm } from "@/components/experience/EnquiryForm";
import { Magnetic } from "@/components/ui/Magnetic";
import { PlanButton } from "@/components/ui/PlanButton";
import { Split } from "@/components/ui/Split";
import { Instagram, WhatsApp } from "@/components/ui/Icons";
import { NAV_LINKS, SITE } from "@/data/site";

/**
 * Chapter 6 — The Next Beginning. The bookend to the sunrise: the campsite scene expands
 * from a framed card to full bleed (data-expand) while a warm sun sets behind it.
 * Server-rendered; only the form, Plan button and magnetic CTA hydrate.
 */
export function FinalInvitation({ trips }: { trips: string[] }) {
  return (
    <section id="contact" data-chapter="6" data-chapter-title="The Next Beginning" data-tone="dark" aria-labelledby="final-title" className="relative bg-ivory pt-10">
      <div data-expand className="relative isolate overflow-hidden rounded-t-[28px] bg-charcoal text-white will-change-transform md:rounded-t-[36px]">
        {/* Atmosphere: slow push-in on the campsite, setting sun, drifting mist */}
        <div className="absolute inset-0 -z-10">
          <div data-parallax="0.14" className="absolute -inset-y-[8%] inset-x-0">
            {/* No Ken Burns zoom here: keeps the snow ridge photo crisp */}
            <div className="absolute inset-0">
              <Image src="/images/site/final-snow-ridge.webp" alt="Snow-covered Himalayan ridge with pine trees under a blue sky" fill sizes="100vw" quality={80} className="object-cover object-[50%_40%]" />
            </div>
          </div>
          <div aria-hidden className="absolute left-[72%] top-[8%] h-[38vmin] w-[38vmin] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,170,90,0.75)_0%,rgba(255,110,40,0.35)_35%,transparent_70%)] mix-blend-screen" data-parallax="0.6" />
          <div className="fog-breathe pointer-events-none absolute inset-x-0 top-[30%] h-[40%] overflow-hidden opacity-20 [--fog-max:0.25] [--fog-min:0.1]">
            <div className="cloud-track" style={{ backgroundImage: "url(/images/hero/cloud-near.webp)", ["--cloud-speed" as string]: "180s" }} />
          </div>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,20,19,0.5)_0%,rgba(40,22,18,0.35)_40%,rgba(14,20,19,0.94)_100%)]" />
          <div className="absolute inset-0 mix-blend-soft-light bg-[linear-gradient(180deg,#ff8a4a_0%,transparent_55%)] opacity-60" />
        </div>

        <div className="container-x pb-10 pt-28 md:pt-40">
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6">
              <p className="eyebrow mb-5 text-orange">06 · Plan with us</p>
              <Split id="final-title" text="Your next story starts here." className="font-display text-[clamp(2.4rem,5.4vw,4.6rem)] font-semibold leading-[1] tracking-[-0.045em]" />
              <p className="mt-6 max-w-md text-[1.05rem] leading-relaxed text-white/75">
                Tell us where you want to go — or let us suggest the trail. We&rsquo;ll share dates, the brochure and everything you need on WhatsApp.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Magnetic>
                  <PlanButton className="press rounded-full bg-white px-6 py-3.5 text-[0.95rem] font-medium text-charcoal hover:bg-orange hover:text-white">Plan My Adventure</PlanButton>
                </Magnetic>
                <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="press inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-[0.95rem] hover:border-white/60 hover:bg-white/5">
                  <WhatsApp className="text-[1.1rem]" /> WhatsApp enquiry
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 lg:col-start-7">
              <div id="plan-form" className="rounded-[22px] bg-charcoal/70 p-6 ring-1 ring-white/10 backdrop-blur-md md:p-8">
                <h3 className="mb-6 font-display text-[1.25rem] font-semibold">Trip enquiry</h3>
                <EnquiryForm trips={trips} tone="dark" listen />
              </div>
            </div>
          </div>

          {/* Footer */}
          <footer className="mt-12 border-t border-white/10 pt-8 md:mt-14">
            <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
              <div className="max-w-xs">
                <Image src="/images/brand/badge.png" alt="Shring Adventures" width={64} height={64} className="h-16 w-16" />
                <p className="mt-4 text-[0.92rem] text-white/60">{SITE.philosophy}</p>
              </div>
              <nav aria-label="Footer" className="grid grid-cols-2 gap-x-14 gap-y-3 text-[0.92rem] sm:grid-cols-3">
                {NAV_LINKS.map((l) => (
                  <Link key={l.href} href={l.href} className="text-white/70 transition hover:text-white">{l.label}</Link>
                ))}
                <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-white/70 transition hover:text-white"><Instagram /> Instagram</a>
                <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-white/70 transition hover:text-white"><WhatsApp /> WhatsApp</a>
                <a href={SITE.phone.href} className="text-white/70 transition hover:text-white">{SITE.phone.display}</a>
              </nav>
            </div>
            <div className="mt-12 flex flex-col gap-2 text-[0.78rem] text-white/40 sm:flex-row sm:justify-between">
              <p>© {new Date().getFullYear()} {SITE.name}. Uttarakhand · Himachal · Kashmir · Rajasthan.</p>
              <p>{SITE.communityTag}</p>
            </div>
          </footer>
        </div>
      </div>
    </section>
  );
}
