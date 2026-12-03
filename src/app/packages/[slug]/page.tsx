import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatINR, getAllPackages, getPackage, getPackingList, getPolicy, getSummaries, kindLabel, priceLabel,
} from "@/lib/content/packages";
import { regionById } from "@/data/regions";
import { SITE } from "@/data/site";
import { Disclosure } from "@/components/experience/Disclosure";
import { EnquiryForm } from "@/components/experience/EnquiryForm";
import { FormBackdrop } from "@/components/experience/FormBackdrop";
import { PackageCard } from "@/components/experience/PackageCard";
import { Reveal } from "@/components/ui/Reveal";
import { PageFooter } from "@/components/ui/PageFooter";
import { ArrowLeft, ArrowUpRight, Check, Minus, Pin, WhatsApp } from "@/components/ui/Icons";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllPackages().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = getPackage((await params).slug);
  if (!p) return {};
  const desc = `${p.duration.label} · ${p.startEnd}. ${p.summary}`;
  return {
    title: p.title,
    description: desc,
    alternates: { canonical: `/packages/${p.slug}` },
    openGraph: { title: `${p.title} · ${SITE.name}`, description: desc, images: [{ url: p.images.cover }] },
  };
}

export default async function PackagePage({ params }: Params) {
  const pkg = getPackage((await params).slug);
  if (!pkg) notFound();

  const region = regionById(pkg.region);
  const all = getAllPackages();
  const related = getSummaries(all.filter((p) => p.slug !== pkg.slug && p.kind === pkg.kind).slice(0, 3));
  const packing = getPackingList(pkg.packingList);
  const policies = pkg.policies.map((id) => ({ id, ...getPolicy(id) })).filter((p) => p.title);
  const facts = [
    { k: "Duration", v: pkg.duration.label },
    { k: "Route", v: pkg.startEnd },
    pkg.maxAltitude && { k: "Max altitude", v: pkg.maxAltitude },
    pkg.bestSeason && { k: "Best season", v: pkg.bestSeason },
    { k: "Departures", v: pkg.departures.length ? pkg.departures.map((d) => d.date).join(", ") : "On request" },
    { k: "Price", v: priceLabel(pkg) },
  ].filter(Boolean) as { k: string; v: string }[];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: pkg.title,
    description: pkg.summary,
    touristType: kindLabel(pkg.kind),
    image: `${SITE.url}${pkg.images.cover}`,
    provider: { "@type": "TravelAgency", name: SITE.name, url: SITE.url },
    itinerary: { "@type": "ItemList", itemListElement: pkg.itinerary.map((d) => ({ "@type": "ListItem", position: d.day, name: d.title })) },
    offers: pkg.pricing.options.map((o) => ({ "@type": "Offer", name: o.label, price: o.price, priceCurrency: "INR" })),
  };

  return (
    <>
      {/* Hero — shared element target for card → page transitions */}
      <section className="relative h-[82svh] min-h-[560px] overflow-hidden bg-charcoal text-white">
        <div className="absolute inset-0" style={{ viewTransitionName: "exp-hero" }}>
          <div data-parallax="0.16" className="absolute -inset-y-[8%] inset-x-0">
          <Image src={pkg.images.cover} alt={`${pkg.title}, ${pkg.location}`} fill priority sizes="100vw" className="animate-[heroIn_1.4s_cubic-bezier(0.22,1,0.36,1)_both] object-cover" />
          </div>
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,16,15,0.55)_0%,rgba(10,16,15,0.1)_35%,rgba(10,16,15,0.2)_55%,rgba(10,16,15,0.85)_100%)]" />
        <div className="container-x relative flex h-full flex-col justify-end pb-12 md:pb-16">
          <Link href={pkg.kind === "trek" ? "/treks" : "/tours"} className="mb-auto mt-28 inline-flex w-fit items-center gap-2 text-[0.88rem] text-white/80 hover:text-white">
            <ArrowLeft /> All {pkg.kind === "trek" ? "treks" : "tours"}
          </Link>
          <div className="flex flex-wrap items-center gap-2 text-[0.78rem]">
            <span className="rounded-full bg-white/90 px-3 py-1 font-medium text-charcoal">{kindLabel(pkg.kind)}</span>
            <span className="rounded-full border border-white/30 px-3 py-1">{region.name}</span>
            {pkg.departures[0] && <span className="rounded-full bg-orange px-3 py-1 font-medium">Departs {pkg.departures[0].date}</span>}
          </div>
          <h1 className="mt-5 max-w-4xl font-display text-[clamp(2.6rem,6vw,5.2rem)] font-semibold leading-[0.98] tracking-[-0.045em]">{pkg.title}</h1>
          <p className="mt-4 flex items-center gap-2 text-white/80"><Pin /> {pkg.location} · {pkg.duration.label}</p>
        </div>
      </section>

      {/* Facts */}
      <section className="border-b border-charcoal/10 bg-white">
        <dl className="container-x grid grid-cols-2 gap-px py-2 sm:grid-cols-3 lg:grid-cols-6">
          {facts.map((f) => (
            <div key={f.k} className="py-5 pr-4">
              <dt className="text-[0.72rem] uppercase tracking-[0.16em] text-charcoal/50">{f.k}</dt>
              <dd className="mt-1.5 font-display text-[1rem] font-semibold">{f.v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="bg-ivory">
        <div className="container-x grid gap-14 py-16 md:py-24 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            {/* Overview */}
            <Reveal>
              <p className="eyebrow mb-4 text-orange">Overview</p>
              <p className="font-display text-[clamp(1.35rem,2.2vw,1.75rem)] font-medium leading-snug tracking-[-0.02em]">{pkg.summary}</p>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {pkg.highlights.map((h) => (
                  <li key={h} className="flex gap-3 text-[0.96rem] text-charcoal/80">
                    <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-orange/12 text-[0.7rem] text-orange"><Check /></span>
                    {h}
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Itinerary */}
            <section aria-labelledby="itinerary" className="mt-20">
              <h2 id="itinerary" className="mb-4 font-display text-[1.9rem] font-semibold tracking-[-0.03em]">Day-wise itinerary</h2>
              <div data-progress-track className="relative border-t border-charcoal/10 pl-7">
                {/* journey line: draws with scroll; each day's stop lights up as you pass it */}
                <span aria-hidden className="absolute bottom-6 left-[5px] top-7 w-px bg-charcoal/10" />
                <span aria-hidden data-progress-line className="absolute bottom-6 left-[5px] top-7 w-px origin-top bg-orange" />
                {pkg.itinerary.map((d, i) => (
                  <Disclosure
                    key={d.day}
                    defaultOpen={i === 0}
                    title={d.title}
                    meta={[d.meta, d.stay && `Stay: ${d.stay}`].filter(Boolean).join(" · ") || undefined}
                    badge={
                      <span className="relative mt-0.5 w-14 shrink-0 font-display text-[0.8rem] font-semibold uppercase tracking-[0.12em] text-orange">
                        <span aria-hidden data-progress-dot className="progress-dot absolute -left-[27px] top-[3px] h-[11px] w-[11px] rounded-full border-2 border-orange bg-ivory" />
                        Day {d.day}
                      </span>
                    }
                  >
                    <ul className="space-y-2.5 pl-[4.5rem] text-[0.96rem] leading-relaxed text-charcoal/75 max-sm:pl-0">
                      {d.points.map((pt) => <li key={pt} className="relative pl-4 before:absolute before:left-0 before:top-[0.7em] before:h-1 before:w-1 before:rounded-full before:bg-charcoal/30">{pt}</li>)}
                    </ul>
                    {d.notes?.map((n) => (
                      <p key={n} className="mt-4 rounded-xl bg-white px-4 py-3 text-[0.86rem] text-charcoal/70 sm:ml-[4.5rem]"><span className="font-medium text-charcoal">Note · </span>{n}</p>
                    ))}
                  </Disclosure>
                ))}
              </div>
              {(pkg.pickup || pkg.dropoff) && (
                <div className="mt-6 grid gap-3 text-[0.9rem] sm:grid-cols-2">
                  {pkg.pickup && <p className="rounded-xl bg-white p-4"><span className="block text-[0.72rem] uppercase tracking-[0.16em] text-charcoal/50">Pickup</span>{pkg.pickup.point}{pkg.pickup.time && ` · ${pkg.pickup.time}`}</p>}
                  {pkg.dropoff && <p className="rounded-xl bg-white p-4"><span className="block text-[0.72rem] uppercase tracking-[0.16em] text-charcoal/50">Drop-off</span>{pkg.dropoff.time}{pkg.dropoff.note && ` · ${pkg.dropoff.note}`}</p>}
                </div>
              )}
            </section>

            {/* Gallery */}
            <section aria-labelledby="gallery" className="mt-20">
              <h2 id="gallery" className="mb-6 font-display text-[1.9rem] font-semibold tracking-[-0.03em]">Gallery</h2>
              <div data-drag-rail className="no-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory gap-3 overflow-x-auto px-[var(--gutter)] pb-2 md:gap-4 lg:mx-0 lg:px-0">
                {pkg.images.gallery.map((src, i) => (
                  <figure key={src} data-tilt className={`relative shrink-0 snap-start overflow-hidden rounded-[16px] ${i % 2 === 0 ? "aspect-[4/3] w-[82vw] sm:w-[440px]" : "aspect-[3/4] w-[60vw] sm:w-[300px]"}`}>
                    <div className="tilt-media absolute inset-0">
                      <Image src={src} alt={`${pkg.title} — photo ${i + 1}`} fill sizes="(max-width: 640px) 82vw, 440px" quality={70} className="object-cover" draggable={false} />
                    </div>
                  </figure>
                ))}
              </div>
              <p className="mt-3 text-[0.8rem] text-charcoal/50">Swipe or drag to explore · {pkg.images.gallery.length} photos</p>
            </section>

            {/* Inclusions / exclusions */}
            <section aria-labelledby="inclusions" className="mt-20 grid gap-12 md:grid-cols-2">
              <div>
                <h2 id="inclusions" className="mb-5 font-display text-[1.5rem] font-semibold tracking-[-0.03em]">Inclusions</h2>
                <ul className="space-y-4">
                  {pkg.inclusions.map((inc) => (
                    <li key={inc.label + inc.text} className="flex gap-3 text-[0.94rem] leading-relaxed">
                      <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest text-[0.7rem] text-white"><Check /></span>
                      <span><span className="font-medium">{inc.label}: </span><span className="text-charcoal/75">{inc.text}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="mb-5 font-display text-[1.5rem] font-semibold tracking-[-0.03em]">Exclusions</h2>
                <ul className="space-y-4">
                  {pkg.exclusions.map((ex) => (
                    <li key={ex} className="flex gap-3 text-[0.94rem] leading-relaxed text-charcoal/75">
                      <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-charcoal/20 text-[0.7rem]"><Minus /></span>
                      {ex}
                    </li>
                  ))}
                </ul>
                {pkg.exclusionNotes?.map((n) => <p key={n} className="mt-4 text-[0.86rem] text-charcoal/60">{n}</p>)}
              </div>
            </section>

            {/* Policies & packing */}
            {(policies.length > 0 || packing) && (
              <section aria-labelledby="good-to-know" className="mt-20">
                <h2 id="good-to-know" className="mb-4 font-display text-[1.9rem] font-semibold tracking-[-0.03em]">Good to know</h2>
                <div className="border-t border-charcoal/10">
                  {policies.map((p) => (
                    <Disclosure key={p.id} title={p.title}>
                      {p.sections.map((s, i) => (
                        <div key={i} className="mb-5 last:mb-0">
                          {s.heading && <h4 className="mb-2 font-medium">{s.heading}</h4>}
                          <ul className="space-y-2 text-[0.93rem] leading-relaxed text-charcoal/75">
                            {s.items.map((it) => <li key={it} className="relative pl-4 before:absolute before:left-0 before:top-[0.7em] before:h-1 before:w-1 before:rounded-full before:bg-charcoal/30">{it}</li>)}
                          </ul>
                        </div>
                      ))}
                    </Disclosure>
                  ))}
                  {packing && (
                    <Disclosure title="Packing list">
                      <ul className="grid gap-x-8 gap-y-2 text-[0.93rem] text-charcoal/75 sm:grid-cols-2">
                        {packing.map((it) => <li key={it} className="relative pl-4 before:absolute before:left-0 before:top-[0.7em] before:h-1 before:w-1 before:rounded-full before:bg-orange">{it}</li>)}
                      </ul>
                    </Disclosure>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Sticky booking column */}
          <aside className="lg:col-span-5 lg:col-start-8">
            <div className="space-y-5 lg:sticky lg:top-24">
              <div className="rounded-[22px] bg-white p-6 shadow-[0_30px_60px_-40px_rgba(23,27,25,0.35)] md:p-7">
                <p className="text-[0.72rem] uppercase tracking-[0.16em] text-charcoal/50">Pricing · {pkg.pricing.basis}</p>
                <ul className="mt-4 divide-y divide-charcoal/8">
                  {pkg.pricing.options.map((o) => (
                    <li key={o.label} className="flex items-end justify-between gap-4 py-3.5">
                      <div>
                        {o.tag && <span className="mb-1 inline-block rounded-full bg-orange/10 px-2 py-0.5 text-[0.68rem] font-medium uppercase tracking-wide text-orange">{o.tag}</span>}
                        <p className="text-[0.92rem] font-medium">{o.label}</p>
                        <p className="text-[0.78rem] text-charcoal/50">{[o.unit, o.gst].filter(Boolean).join(" ")}</p>
                      </div>
                      <div className="text-right">
                        {o.originalPrice && <p className="text-[0.8rem] text-charcoal/40 line-through">{formatINR(o.originalPrice)}</p>}
                        <p className="font-display text-[1.5rem] font-semibold tracking-[-0.03em]">{formatINR(o.price)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                {(pkg.pricing.bookingAmount || pkg.pricing.addons?.length || pkg.pricing.notes?.length) && (
                  <div className="mt-2 space-y-1.5 border-t border-charcoal/8 pt-4 text-[0.84rem] text-charcoal/65">
                    {pkg.pricing.bookingAmount && <p>Book your seat with <span className="font-medium text-charcoal">{formatINR(pkg.pricing.bookingAmount)}</span></p>}
                    {pkg.pricing.addons?.map((a) => <p key={a.label}>{a.label}: <span className="font-medium text-charcoal">{formatINR(a.price)}</span></p>)}
                    {pkg.pricing.notes?.map((n) => <p key={n}>{n}</p>)}
                  </div>
                )}
                <div className="mt-6 grid gap-2.5">
                  <a href="#enquire" className="rounded-full bg-orange px-5 py-3.5 text-center text-[0.95rem] font-medium text-white transition hover:bg-orange-deep">Enquire about this {kindLabel(pkg.kind).toLowerCase()}</a>
                  <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-charcoal/15 px-5 py-3.5 text-[0.95rem] transition hover:border-charcoal">
                    <WhatsApp /> Ask on WhatsApp
                  </a>
                  <div className="grid grid-cols-2 gap-2.5">
                    <a href={pkg.brochure} target="_blank" rel="noopener" className="inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-3 text-[0.88rem] text-charcoal/80 ring-1 ring-charcoal/10 transition hover:text-orange hover:ring-orange/40">
                      View brochure <ArrowUpRight />
                    </a>
                    <a href={pkg.brochure} download className="inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-3 text-[0.88rem] text-charcoal/80 ring-1 ring-charcoal/10 transition hover:text-orange hover:ring-orange/40">
                      Download PDF
                    </a>
                  </div>
                </div>
                <p className="mt-4 text-[0.76rem] text-charcoal/45">
                  {pkg.departures.length ? pkg.departures.map((d) => `Departs ${d.date}${d.note ? ` — ${d.note}` : ""}`).join(" ") : "Departure dates are shared on WhatsApp."}
                </p>
              </div>

              <div id="enquire" className="relative isolate scroll-mt-28 overflow-hidden rounded-[22px] bg-forest p-6 text-white md:p-7">
                <FormBackdrop />
                <h2 className="mb-5 font-display text-[1.25rem] font-semibold">Enquire</h2>
                <EnquiryForm trips={all.map((p) => p.title)} defaultTrip={pkg.title} tone="dark" compact />
              </div>
            </div>
          </aside>
        </div>
      </div>

      {related.length > 0 && (
        <section className="bg-white py-20 md:py-28">
          <div className="container-x">
            <div className="mb-10 flex items-end justify-between gap-6">
              <h2 className="h-section !text-[clamp(1.8rem,3.4vw,2.8rem)]">More {pkg.kind === "trek" ? "treks" : "journeys"}</h2>
              <Link href={pkg.kind === "trek" ? "/treks" : "/tours"} className="text-[0.92rem] font-medium hover:text-orange">View all</Link>
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => <PackageCard key={r.slug} pkg={r} sizes="(max-width: 640px) 90vw, 30vw" />)}
            </div>
          </div>
        </section>
      )}

      <PageFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
