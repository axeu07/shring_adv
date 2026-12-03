"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, memo, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { kindLabel, priceLabel, type PackageSummary } from "@/lib/content/format";
import { requestEnquiry } from "@/lib/enquiry";
import { SITE } from "@/data/site";
import { REGIONS, regionById, type RegionId } from "@/data/regions";
import { project, TERRAIN_ASPECT } from "@/components/explorer/geo";
import { TransitionLink } from "@/components/ui/TransitionLink";
import { ArrowUpRight, WhatsApp } from "@/components/ui/Icons";
import { SampleTag } from "@/components/ui/SampleTag";
import { Split } from "@/components/ui/Split";
import { getQualityTier } from "@/lib/motion-prefs";

// three.js + R3F only load on capable desktops, and only when the section approaches.
const TerrainScene = dynamic(() => import("@/components/explorer/TerrainScene"), { ssr: false });

/**
 * Cheap capability check. Creating a WebGL context just to probe support costs tens to
 * hundreds of ms on the main thread (measured 1.7 s in software GL), so we only check the API
 * exists; if the real context later fails, TerrainScene reports it and we stay on the 2D map.
 */
function hasWebGL() {
  return typeof window !== "undefined" && ("WebGL2RenderingContext" in window || "WebGLRenderingContext" in window);
}

/** If WebGL fails at runtime, fall back to the 2D map instead of breaking the section. */
class GLBoundary extends Component<{ onFail: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/**
 * 2D relief explorer — the mobile / low-power / reduced-motion experience and the 3D placeholder.
 * Camera moves are CSS transforms (GPU); selecting a trek zooms in and draws its route.
 */
const ReliefMap = memo(function ReliefMap({ packages, region, selected, onSelect }: { packages: PackageSummary[]; region: RegionId; selected: string | null; onSelect: (slug: string, r: RegionId) => void }) {
  const sel = packages.find((p) => p.slug === selected);
  const focus = project(sel ? sel.map.coords : regionById(region).focus);
  const scale = sel ? (sel.map.route ? 5 : 3) : region === "rajasthan" ? 1 : 1.5;
  const u = focus.u * 100, v = focus.v * 100;
  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        className="absolute left-1/2 top-1/2 w-[150%] max-w-none transition-transform duration-[1400ms] ease-[cubic-bezier(0.65,0,0.35,1)] will-change-transform md:w-[120%]"
        style={{ aspectRatio: `1 / ${TERRAIN_ASPECT}`, transformOrigin: `${u.toFixed(3)}% ${v.toFixed(3)}%`, transform: `translate3d(${(-u).toFixed(3)}%, ${(-v).toFixed(3)}%, 0) scale(${scale})` }}
      >
        <Image src="/terrain/relief.webp" alt="Shaded relief map of northern India from Kashmir to Rajasthan" fill sizes="(max-width: 768px) 150vw, 70vw" className="object-cover" />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          {packages.filter((p) => p.map.route).map((p) => (
            <polyline
              key={p.slug}
              points={p.map.route!.map((c) => { const q = project(c); return `${(q.u * 100).toFixed(3)},${(q.v * 100).toFixed(3)}`; }).join(" ")}
              fill="none"
              stroke="#ff501c"
              strokeWidth={selected === p.slug ? 3 : 1.5}
              strokeLinecap="round"
              strokeDasharray="6 5"
              vectorEffect="non-scaling-stroke"
              className={`transition-opacity duration-700 ${selected === p.slug ? "route-on opacity-100" : "opacity-0"}`}
            />
          ))}
        </svg>
        {packages.map((e) => {
          const p = project(e.map.coords);
          const act = selected === e.slug;
          return (
            <button
              key={e.slug}
              type="button"
              onClick={() => onSelect(e.slug, e.region)}
              aria-label={`Show ${e.title}`}
              aria-pressed={act}
              className="press absolute grid h-9 w-9 place-items-center"
              style={{ left: `${(p.u * 100).toFixed(3)}%`, top: `${(p.v * 100).toFixed(3)}%`, transform: `translate(-50%,-50%) scale(${(1 / scale).toFixed(3)})` }}
            >
              <span className={`block rounded-full border-2 border-white bg-orange shadow-md transition-all ${act ? "h-4 w-4 ring-4 ring-orange/30" : "h-3 w-3"} ${e.region !== region ? "opacity-50" : ""}`} />
            </button>
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,#20332d_100%)]" />
    </div>
  );
});

/** Chapter 4 — The Exploration: terrain-based destination explorer (the site's one real-3D component). */
export function ExploreIndia({ packages }: { packages: PackageSummary[] }) {
  const root = useRef<HTMLElement>(null);
  const [region, setRegion] = useState<RegionId>("uttarakhand");
  const [selected, setSelected] = useState<string | null>(null);
  const [mode, setMode] = useState<"pending" | "3d" | "2d">("pending");
  const [inView, setInView] = useState(false);
  const [mounted3d, setMounted3d] = useState(false);
  const [ready, setReady] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 900px)").matches;
    // ?explorer=3d / ?explorer=2d overrides the automatic choice (QA & demos)
    const force = new URLSearchParams(window.location.search).get("explorer");
    if (force === "3d" || force === "2d") return setMode(force === "3d" && hasWebGL() ? "3d" : "2d");
    setMode(wide && getQualityTier() === "high" && hasWebGL() ? "3d" : "2d");
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // Load three.js when the section is ~1 screen away, during idle time.
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const go = () => setMounted3d(true);
      if ("requestIdleCallback" in window) (window as Window & { requestIdleCallback: (cb: () => void, o?: object) => number }).requestIdleCallback(go, { timeout: 1500 });
      else setTimeout(go, 200);
    }, { rootMargin: "100% 0px" });
    const vis = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.05 });
    near.observe(el); vis.observe(el);
    return () => { near.disconnect(); vis.disconnect(); };
  }, []);

  const r = regionById(region);
  const regionItems = packages.filter((e) => e.region === region);
  const sel = packages.find((e) => e.slug === selected) ?? null;

  const selectExperience = useCallback((slug: string, reg: RegionId) => {
    startTransition(() => {
      setRegion(reg);
      setSelected((s) => (s === slug ? null : slug));
    });
  }, []);
  const pickRegion = (id: RegionId) => startTransition(() => { setRegion(id); setSelected(null); });
  const onReady = useCallback(() => setReady(true), []);

  const show3d = mode === "3d" && mounted3d;

  return (
    <section ref={root} id="explore" data-chapter="4" data-chapter-title="The Exploration" data-tone="dark" data-explorer={mode} aria-labelledby="explore-title" className="relative bg-ivory">
      <div data-expand className="relative overflow-hidden rounded-[28px] bg-forest text-ivory will-change-transform md:rounded-[36px]">
        <div className="container-x relative z-10 pt-20 md:pt-32">
          <p className="eyebrow mb-5 text-orange">04 · Explore India</p>
          <Split id="explore-title" text="Find your next escape." className="h-section max-w-[14ch]" />
        </div>

        <div className="relative mt-8 md:-mt-16 md:grid md:min-h-[min(860px,92vh)] md:grid-cols-12">
          {/* Map */}
          <div className="relative h-[56vh] min-h-[360px] md:col-span-8 md:h-auto">
            <div className={`absolute inset-0 transition-opacity duration-1000 ${show3d && ready ? "opacity-0" : "opacity-100"}`}>
              <ReliefMap packages={packages} region={region} selected={selected} onSelect={selectExperience} />
            </div>
            {show3d && (
              <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}>
                <GLBoundary onFail={() => setMode("2d")}>
                  <TerrainScene experiences={packages} region={r} selected={selected} active={inView} onSelectExperience={selectExperience} onReady={onReady} onFail={() => setMode("2d")} />
                </GLBoundary>
              </div>
            )}
            {/* feather the map edges into the panel */}
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#20332d_0%,rgba(32,51,45,0)_22%,rgba(32,51,45,0)_80%,#20332d_100%),linear-gradient(90deg,rgba(32,51,45,0.6)_0%,rgba(32,51,45,0)_18%,rgba(32,51,45,0)_85%,#20332d_100%)]" />
            {sel && (
              <p key={sel.slug} className="swap-in pointer-events-none absolute bottom-4 left-[var(--gutter)] rounded-full bg-charcoal/60 px-3 py-1.5 text-[0.78rem] text-ivory/80">
                {sel.shortTitle}{sel.map.route ? " · route is approximate" : ""}
              </p>
            )}
          </div>

          {/* Panel */}
          <div className="container-x relative z-10 pb-16 md:col-span-4 md:flex md:flex-col md:justify-center md:pb-24 md:pl-0">
            <div role="tablist" aria-label="Regions" className="no-scrollbar -mx-1 mb-8 flex gap-1 overflow-x-auto px-1 md:flex-wrap">
              {REGIONS.map((reg) => (
                <button
                  key={reg.id}
                  role="tab"
                  aria-selected={region === reg.id}
                  onClick={() => pickRegion(reg.id)}
                  className={`press whitespace-nowrap rounded-full border px-4 py-2 text-[0.88rem] ${region === reg.id ? "border-orange bg-orange text-white" : "border-white/15 text-ivory/75 hover:border-white/40 hover:text-ivory"}`}
                >
                  {reg.name}
                </button>
              ))}
            </div>

            <div key={region} className="swap-in">
              <div className="relative mb-6 aspect-[16/10] overflow-hidden rounded-[16px]" data-tilt>
                <div className="tilt-media absolute inset-0">
                  <Image src={r.image} alt={`${r.name} landscape`} fill sizes="(max-width: 768px) 92vw, 30vw" quality={70} className="object-cover" />
                </div>
                {r.placeholderImage && <SampleTag tone="dark" className="absolute bottom-3 left-3 bg-charcoal/40">Placeholder photo</SampleTag>}
              </div>
              <p className="text-[0.78rem] uppercase tracking-[0.18em] text-ivory/50">{r.tagline}</p>
              <h3 className="mt-2 font-display text-[1.9rem] font-semibold tracking-[-0.03em]">{r.name}</h3>
              <p className="mt-3 max-w-md text-[0.98rem] leading-relaxed text-ivory/70">{r.description}</p>

              {regionItems.length === 0 && (
                <div className="mt-7 flex flex-wrap gap-3">
                  <button type="button" onClick={() => requestEnquiry(`Customised trip — ${r.name}`)} className="press rounded-full bg-orange px-5 py-3 text-[0.9rem] font-medium text-white hover:bg-orange-deep">
                    Plan a {r.name} trip
                  </button>
                  <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="press inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-[0.9rem] hover:border-white/50">
                    <WhatsApp /> Ask on WhatsApp
                  </a>
                </div>
              )}
              <ul className={`swap-in-children mt-7 border-t border-white/10 ${regionItems.length ? "" : "hidden"}`}>
                {regionItems.map((e) => {
                  const act = selected === e.slug;
                  return (
                    <li key={e.slug} className="border-b border-white/10">
                      <div className="flex items-center justify-between gap-3 py-3.5">
                        <button type="button" onClick={() => selectExperience(e.slug, e.region)} aria-pressed={act} className="press group flex min-w-0 flex-1 items-center gap-3 text-left">
                          <span className={`h-2 w-2 shrink-0 rounded-full transition-[background-color,transform] duration-300 ${act ? "scale-150 bg-orange" : "bg-white/25 group-hover:bg-orange/70"}`} />
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{e.title}</span>
                            <span className="block text-[0.8rem] text-ivory/50">{kindLabel(e.kind)} · {e.duration.label} · {priceLabel(e)}</span>
                          </span>
                        </button>
                        <TransitionLink href={`/packages/${e.slug}`} preloadImage={e.hero} aria-label={`Explore ${e.title}`} className="press grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 hover:border-orange hover:bg-orange">
                          <ArrowUpRight />
                        </TransitionLink>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
