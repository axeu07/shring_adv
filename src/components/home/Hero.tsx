"use client";
import { getImageProps } from "next/image";
import { useEffect, useRef } from "react";
import { hasFinePointer, prefersReducedMotion, usePauseOffscreen } from "@/lib/motion-prefs";
import { Magnetic } from "@/components/ui/Magnetic";
import { ArrowRight, WhatsApp } from "@/components/ui/Icons";
import { SITE } from "@/data/site";
import { getLenis } from "@/components/providers/SmoothScroll";

/** Art-directed layer: small portrait crop on phones, full frame on wider screens. */
function Layer({ desktop, mobile, alt, className, sizesDesktop, sizesMobile, unoptimized }: {
  desktop: { src: string; w: number; h: number }; mobile: { src: string; w: number; h: number }; alt: string; className: string; sizesDesktop: string; sizesMobile: string;
  /** Serve the pre-sized WebP as-is (Next's AVIF re-encode darkens/warms some alpha layers). */
  unoptimized?: boolean;
}) {
  const d = getImageProps({ src: desktop.src, width: desktop.w, height: desktop.h, alt, sizes: sizesDesktop, quality: 72, priority: true, unoptimized });
  const m = getImageProps({ src: mobile.src, width: mobile.w, height: mobile.h, alt, sizes: sizesMobile, quality: 72, priority: true, unoptimized });
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={d.props.srcSet ?? d.props.src} sizes={sizesDesktop} />
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <img {...m.props} fetchPriority="high" decoding="async" className={className} />
    </picture>
  );
}

/**
 * Chapter 1 — The Awakening: "The Shring Sunrise".
 * Depth stack (back → front): dawn sky · sun · SHRING ADVENTURES · mountains (transparent sky,
 * occludes the type) · cloud bank · ridge + trekker · fog · light grade · copy.
 * The first sunrise is pure CSS so it plays on first paint (no waiting for hydration);
 * the sticky scene then plays one scroll timeline (CSS, GSAP fallback): the brand fully emerges
 * and the camera pushes forward through the landscape into an ivory ridge that becomes chapter 2.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  usePauseOffscreen(root);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    let revert: (() => void) | undefined;
    let cancelled = false;

    // Scroll camera: native CSS scroll timeline (globals.css, html.sd) — compositor-driven.
    // Browsers without CSS scroll timelines get the same choreography from a lazily loaded GSAP.
    if (!CSS.supports("animation-timeline: view()")) {
      import("@/lib/gsap").then(({ gsap }) => {
        if (cancelled) return;
        const brandEm = () => parseFloat(getComputedStyle(el.querySelector<HTMLElement>("[data-l=brand]")!).fontSize);
        const ctx = gsap.context(() => {
          const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.4, invalidateOnRefresh: true } });
          tl.to("[data-l=sun]", { y: () => -window.innerHeight * 0.16, scale: 1.12, duration: 0.45 }, 0)
            .to("[data-l=brand]", { y: () => -brandEm() * 0.78, duration: 0.45 }, 0)
            .to("[data-l=light]", { opacity: 1, duration: 0.45 }, 0)
            .to("[data-l=copy]", { y: -40, opacity: 0, duration: 0.3 }, 0.05)
            .to("[data-l=mountains]", { scale: 1.16, y: () => -window.innerHeight * 0.05, duration: 0.6 }, 0.4)
            .to("[data-l=brand-fade]", { scale: 1.22, opacity: 0, duration: 0.5 }, 0.5)
            .to("[data-l=clouds]", { y: () => window.innerHeight * 0.1, scale: 1.25, opacity: 0.2, duration: 0.6 }, 0.4)
            .to("[data-l=fg]", { scale: 1.5, y: () => window.innerHeight * 0.12, duration: 0.6 }, 0.4)
            .to("[data-l=fog]", { opacity: 1, duration: 0.5 }, 0.45)
            .fromTo("[data-l=ridge]", { yPercent: 100 }, { yPercent: 0, duration: 0.35 }, 0.65);
        }, el);
        revert = () => ctx.revert();
      });
    }

    // Cursor parallax (fine pointers only): rAF + lerp, sleeps when settled.
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const layers = Array.from(el.querySelectorAll<HTMLElement>("[data-depth]"));
    let tx = 0, ty = 0, x = 0, y = 0;
    const loop = () => {
      x += (tx - x) * 0.07; y += (ty - y) * 0.07;
      for (const l of layers) {
        const d = parseFloat(l.dataset.depth!);
        l.style.transform = `translate3d(${(-x * d * 40).toFixed(2)}px, ${(-y * d * 18).toFixed(2)}px, 0)`;
      }
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(loop) : 0;
    };
    if (hasFinePointer()) el.addEventListener("pointermove", onMove, { passive: true });

    return () => { cancelled = true; revert?.(); el.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, []);

  const toAdventures = (e: React.MouseEvent) => {
    const t = document.getElementById("adventures");
    if (!t) return;
    e.preventDefault();
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(t, { duration: 1.6 });
    else t.scrollIntoView({ behavior: "smooth" });
  };

  return (
    // Sticky track: the scene holds for one extra screen of ordinary scrolling while the
    // sunrise completes and the camera pushes forward — no scroll hijacking.
    <section ref={root} data-chapter="1" data-chapter-title="The Awakening" data-tone="dark" data-nav-dark aria-label="Shring Adventures — let's go beyond" className="hero-track relative h-[200svh]">
    <div className="hero sticky top-0 h-[100svh] min-h-[620px] overflow-hidden bg-[#1d2532] text-white">
      {/* sky */}
      <div className="hero-sky absolute inset-0" />
      <div data-l="light" className="pointer-events-none absolute inset-0 opacity-40 [background:radial-gradient(55%_45%_at_var(--sun-x)_var(--ridge),rgba(255,140,70,0.55),transparent_70%)]" />

      {/* sun — rises from behind the peaks */}
      <div data-l="sun" className="absolute inset-0 will-change-transform">
        <div data-depth="0.08" className="absolute inset-0">
          <div className="sun-intro absolute inset-x-0" style={{ top: "var(--ridge)" }}>
            <div className="hero-sun sun-glow" />
          </div>
        </div>
      </div>

      {/* brand type — emerges from behind the mountains */}
      <div data-l="brand" className="brand-size pointer-events-none absolute inset-x-0 will-change-transform" style={{ top: "var(--ridge)" }} aria-hidden>
        <div data-l="brand-fade" className="origin-[50%_30%]">
          <div data-depth="0.16">
            <div className="brand-intro mx-auto w-fit text-center">
              <span className="brand-type block whitespace-nowrap">SHRING</span>
              <span className="brand-type mt-[0.05em] block whitespace-nowrap text-[0.395em] tracking-[0.035em]">ADVENTURES</span>
            </div>
          </div>
        </div>
      </div>

      {/* mountains (transparent sky) — occlude the type */}
      <div data-l="mountains" className="absolute inset-0 will-change-transform">
        <div data-depth="0.22" className="absolute -inset-[2%]">
          <Layer
            desktop={{ src: "/images/hero/mountains.webp", w: 2400, h: 1600 }}
            mobile={{ src: "/images/hero/mountains-mobile.webp", w: 900, h: 1429 }}
            alt="Himalayan peaks above a sea of clouds at dawn"
            sizesDesktop="100vw"
            sizesMobile="100vw"
            className="h-full w-full object-cover object-[50%_30%]"
          />
        </div>
      </div>

      {/* cloud bank */}
      <div data-l="clouds" className="pointer-events-none absolute inset-x-0 top-[40%] h-[34%] opacity-60 will-change-transform">
        <div data-depth="0.34" className="absolute -inset-x-[5%] inset-y-0 overflow-hidden">
          <div className="cloud-track" style={{ backgroundImage: "url(/images/hero/cloud-far.webp)", ["--cloud-speed" as string]: "200s" }} />
        </div>
      </div>

      {/* foreground ridge + trekker */}
      <div data-l="fg" className="pointer-events-none absolute inset-0 origin-[62%_100%] will-change-transform">
        <div data-depth="0.55" className="absolute inset-0">
          <div className="hero-fg absolute -bottom-[3%]">
            <Layer
              desktop={{ src: "/images/hero/foreground-group.webp", w: 2000, h: 1560 }}
              mobile={{ src: "/images/hero/foreground-group-mobile.webp", w: 900, h: 1071 }}
              alt="A Shring Adventures trekking group cheering on a snowy Himalayan ridge"
              sizesDesktop="82vw"
              sizesMobile="120vw"
              className="h-auto w-full"
              unoptimized
            />
          </div>
        </div>
      </div>

      {/* near fog */}
      <div data-l="fog" className="pointer-events-none absolute inset-x-0 -bottom-[6%] h-[42%] opacity-70 md:[mask-image:linear-gradient(90deg,#000_35%,transparent_55%)]">
        <div className="fog-breathe absolute inset-0 [--fog-max:0.85] [--fog-min:0.45]">
          <div data-depth="0.8" className="absolute -inset-x-[6%] inset-y-0 overflow-hidden">
            <div className="cloud-track" data-reverse style={{ backgroundImage: "url(/images/hero/cloud-near.webp)", ["--cloud-speed" as string]: "140s" }} />
          </div>
        </div>
      </div>

      {/* grade: warm key light + legibility */}
      {/* (desktop: both fade out over the group on the right so it keeps the photo's true brightness) */}
      <div className="pointer-events-none absolute inset-0 mix-blend-soft-light [background:linear-gradient(180deg,#2c4a5a_0%,transparent_45%,#e08a4a_100%)] opacity-50 md:[mask-image:linear-gradient(90deg,#000_30%,transparent_52%)]" />
      <div className="pointer-events-none absolute inset-0 [background:linear-gradient(180deg,rgba(10,16,20,0.5)_0%,rgba(10,16,20,0)_18%),linear-gradient(0deg,rgba(10,16,15,0.78)_0%,rgba(10,16,15,0.35)_32%,rgba(10,16,15,0)_55%)] md:[mask-image:linear-gradient(90deg,#000_40%,transparent_56%)]" />

      {/* copy — readable from the first frame (never animated in) */}
      <div data-l="copy" className="container-x absolute inset-x-0 bottom-0 z-10 pb-[max(2.5rem,7svh)]">
        <div className="max-w-[620px]">
          <p className="mb-4 flex items-center gap-3 text-[0.8rem] tracking-wide text-white/80">
            <span className="h-1.5 w-1.5 rounded-full bg-orange" />
            Uttarakhand · Himachal · Kashmir · Rajasthan
          </p>
          <h1 className="font-display text-[clamp(2.4rem,5vw,4.4rem)] font-semibold leading-[0.98] tracking-[-0.045em]">Let&rsquo;s go beyond.</h1>
          <p className="mt-4 max-w-[30rem] text-[1rem] leading-relaxed text-white/85 md:text-[1.08rem]">
            Discover breathtaking places, unforgettable journeys and people who feel like home.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Magnetic>
              <a href="#adventures" onClick={toAdventures} className="press group inline-flex items-center gap-2.5 rounded-full bg-white px-6 py-3.5 text-[0.95rem] font-medium text-charcoal shadow-[0_10px_40px_-12px_rgba(0,0,0,0.5)] hover:bg-orange hover:text-white">
                Explore Adventures
                <ArrowRight className="transition-transform duration-500 ease-cinema group-hover:translate-x-1" />
              </a>
            </Magnetic>
            <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="press inline-flex items-center gap-2 text-[0.92rem] text-white/85 underline-offset-4 hover:text-white hover:underline">
              <WhatsApp className="text-[1.05rem]" /> Talk to us
            </a>
          </div>
        </div>
      </div>

      {/* landscape transition into chapter 2: an ivory ridge rises over the scene */}
      <div data-l="ridge" aria-hidden className="hero-ridge pointer-events-none absolute inset-x-0 bottom-0 z-20">
        <svg viewBox="0 0 1440 160" preserveAspectRatio="none" className="block h-[16vh] w-full fill-ivory">
          <path d="M0 160V96l80-22 70 18 96-46 84 30 62-20 110 52 96-64 70 34 92-48 88 40 76-22 110 56 90-36 78 18 92-44 66 22 80-26V160z" />
        </svg>
      </div>
    </div>
    </section>
  );
}
