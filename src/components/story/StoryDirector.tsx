"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { hasFinePointer, prefersReducedMotion } from "@/lib/motion-prefs";
import { getLenis } from "@/components/providers/SmoothScroll";

type Chapter = { n: string; title: string };
type IdleWindow = Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
const idle = (cb: () => void) => { const w = window as IdleWindow; if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 1500 }); else setTimeout(cb, 200); };

/**
 * One coordinator for every scroll/pointer effect on a page, declared with data attributes:
 *   [data-split]          word-mask heading reveal (IntersectionObserver + CSS)
 *   [data-parallax="k"]   media drifts with scroll
 *   [data-rise]           children ([data-card]) rise in a scroll-scrubbed stagger
 *   [data-panels]         panels unfold from a fanned stack
 *   [data-expand]         cinematic panel grows from a framed card to full bleed
 *   [data-progress-track] journey line + [data-progress-dot] stops on itineraries
 *   [data-tilt]           photo responds to the cursor (one delegated listener)
 *   [data-drag-rail]      mouse drag-to-scroll with momentum (touch uses native scrolling)
 *   [data-chapter]        chapters for the journey indicator
 *
 * Performance model: scroll-linked motion runs as native CSS scroll timelines (compositor,
 * zero JS per frame, no layout reads). This component only writes a few CSS variables and
 * runs IntersectionObservers. Browsers without CSS scroll timelines lazy-load a GSAP
 * fallback during idle time. Nothing here sets React state per frame.
 */
export function StoryDirector() {
  const pathname = usePathname();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const rail = useRef<HTMLElement>(null);

  useEffect(() => {
    const reduced = prefersReducedMotion();
    const root = document.documentElement;
    root.classList.add("js-story");
    const sd = CSS.supports("animation-timeline: view()");
    root.classList.toggle("sd", sd);
    const cleanups: (() => void)[] = [];

    /* ---- per-element variables for the CSS choreography (writes only, no reads) ---- */
    document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => el.style.setProperty("--k", el.dataset.parallax || "0.15"));
    document.querySelectorAll<HTMLElement>("[data-rise], [data-panels]").forEach((el) =>
      Array.from(el.children).forEach((c, i) => (c as HTMLElement).style.setProperty("--i", String(i)))
    );

    /* ---- word reveals ---- */
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -12% 0px" }
    );
    document.querySelectorAll("[data-split]").forEach((el) => io.observe(el));
    cleanups.push(() => io.disconnect());

    /* ---- itinerary stops light up once the journey line (65% of the viewport) passes them ---- */
    const dots = document.querySelectorAll<HTMLElement>("[data-progress-dot]");
    if (dots.length) {
      const dio = new IntersectionObserver(
        (entries) => entries.forEach((e) => e.target.toggleAttribute("data-active", e.boundingClientRect.top < window.innerHeight * 0.65)),
        { rootMargin: "0px 0px -35% 0px", threshold: [0, 1] }
      );
      dots.forEach((d) => dio.observe(d));
      cleanups.push(() => dio.disconnect());
    }

    /* ---- chapters: a thin line at mid-viewport decides the active chapter ---- */
    const chapterEls = Array.from(document.querySelectorAll<HTMLElement>("[data-chapter]"));
    setChapters(chapterEls.map((el) => ({ n: el.dataset.chapter!, title: el.dataset.chapterTitle ?? "" })));
    const cio = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const i = String(chapterEls.indexOf(e.target as HTMLElement));
        rail.current?.querySelectorAll("[data-dot],[data-label]").forEach((d) => d.toggleAttribute("data-active", d.getAttribute("data-i") === i));
      }),
      { rootMargin: "-50% 0px -50% 0px" }
    );
    chapterEls.forEach((el) => cio.observe(el));
    cleanups.push(() => cio.disconnect());

    /* ---- GSAP fallback for browsers without CSS scroll timelines (lazy, idle) ---- */
    if (!sd && !reduced) {
      let cancelled = false;
      cleanups.push(() => { cancelled = true; });
      idle(() => {
        import("@/lib/gsap").then(({ gsap }) => {
          if (cancelled) return;
          const ctx = gsap.context(() => {
            gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
              const k = parseFloat(el.dataset.parallax || "0.15") * 100;
              gsap.fromTo(el, { yPercent: -k / 2 }, { yPercent: k / 2, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
            });
            gsap.utils.toArray<HTMLElement>("[data-rise]").forEach((el) => {
              gsap.fromTo(el.querySelectorAll(":scope > [data-card]"), { y: (i: number) => 60 + i * 34, opacity: 0.2 }, { y: 0, opacity: 1, ease: "none", stagger: 0.04, scrollTrigger: { trigger: el, start: "top 98%", end: "top 45%", scrub: 0.6 } });
            });
            gsap.utils.toArray<HTMLElement>("[data-panels]").forEach((el) => {
              gsap.fromTo(el.querySelectorAll("[data-panel]"), { y: (i: number) => 120 + i * 70, rotate: (i: number) => (i - 1) * 2.5 }, { y: 0, rotate: 0, ease: "none", stagger: 0.05, scrollTrigger: { trigger: el, start: "top bottom", end: "top 35%", scrub: 0.6 } });
            });
            gsap.utils.toArray<HTMLElement>("[data-expand]").forEach((el) => {
              gsap.fromTo(el, { scale: 0.9 }, { scale: 1, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top 25%", scrub: 0.5 } });
            });
            gsap.utils.toArray<HTMLElement>("[data-progress-track]").forEach((track) => {
              const line = track.querySelector("[data-progress-line]");
              if (line) gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: "none", transformOrigin: "top", scrollTrigger: { trigger: track, start: "top 65%", end: "bottom 65%", scrub: true } });
            });
            const bar = document.querySelector(".page-progress");
            if (bar) gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } });
          });
          cleanups.push(() => ctx.revert());
        });
      });
    }

    /* ---- cursor response for photographs (fine pointers only) ---- */
    let tiltEl: HTMLElement | null = null, tx = 0, ty = 0, raf = 0;
    const flush = () => { raf = 0; if (tiltEl) { tiltEl.style.setProperty("--mx", tx.toFixed(3)); tiltEl.style.setProperty("--my", ty.toFixed(3)); } };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as Element).closest<HTMLElement>("[data-tilt]");
      if (el !== tiltEl && tiltEl) { tiltEl.style.setProperty("--mx", "0"); tiltEl.style.setProperty("--my", "0"); }
      tiltEl = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      if (!raf) raf = requestAnimationFrame(flush);
    };
    if (hasFinePointer() && !reduced) {
      document.addEventListener("pointermove", onMove, { passive: true });
      cleanups.push(() => { document.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); });
    }

    /* ---- mouse drag-to-scroll rails with momentum ---- */
    let drag: { el: HTMLElement; x: number; left: number; v: number; t: number; moved: number } | null = null;
    let glide = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      const el = (e.target as Element).closest<HTMLElement>("[data-drag-rail]");
      if (!el || el.scrollWidth <= el.clientWidth) return;
      cancelAnimationFrame(glide);
      drag = { el, x: e.clientX, left: el.scrollLeft, v: 0, t: performance.now(), moved: 0 };
    };
    const onDrag = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      drag.moved = Math.max(drag.moved, Math.abs(dx));
      if (drag.moved > 4) drag.el.setAttribute("data-dragging", "");
      const now = performance.now();
      const next = drag.left - dx;
      drag.v = (drag.el.scrollLeft - next) / Math.max(1, now - drag.t);
      drag.t = now;
      drag.el.scrollLeft = next;
    };
    const onUp = () => {
      if (!drag) return;
      const { el, moved } = drag;
      let v = drag.v * 16;
      el.removeAttribute("data-dragging");
      if (moved > 4) { el.setAttribute("data-dragged", ""); setTimeout(() => el.removeAttribute("data-dragged"), 0); }
      drag = null;
      const step = () => { if (Math.abs(v) < 0.5) return; el.scrollLeft -= v; v *= 0.92; glide = requestAnimationFrame(step); };
      glide = requestAnimationFrame(step);
    };
    if (hasFinePointer()) {
      document.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onDrag, { passive: true });
      window.addEventListener("pointerup", onUp);
      cleanups.push(() => {
        document.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onDrag);
        window.removeEventListener("pointerup", onUp);
        cancelAnimationFrame(glide);
      });
    }

    return () => cleanups.forEach((c) => c());
  }, [pathname]); // mounted once in the root layout; re-scans the DOM on each route

  return (
    <>
      {/* hairline journey progress (mobile) — CSS scroll timeline */}
      <div aria-hidden className="page-progress pointer-events-none fixed inset-x-0 top-0 z-[55] h-[2px] origin-left bg-orange md:hidden" />
      {chapters.length >= 3 && (
        <nav ref={rail} aria-label="Journey chapters" className="journey fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 lg:flex">
          {chapters.map((c, i) => (
            <a
              key={c.n}
              href={`#chapter-${c.n}`}
              data-i={i}
              onClick={(e) => {
                e.preventDefault();
                const target = document.querySelector<HTMLElement>(`[data-chapter="${c.n}"]`);
                const lenis = getLenis();
                if (target && lenis) lenis.scrollTo(target, { duration: 1.4 });
                else target?.scrollIntoView({ behavior: "smooth" });
              }}
              className="press flex items-center gap-3 py-0.5"
              aria-label={`Chapter ${c.n}: ${c.title}`}
            >
              <span data-label data-i={i} className="text-[0.7rem] font-medium uppercase tracking-[0.16em] text-white mix-blend-difference">{c.n} · {c.title}</span>
              <span data-dot data-i={i} className="block h-1.5 w-1.5 rounded-full bg-white/70 opacity-70 mix-blend-difference" />
            </a>
          ))}
        </nav>
      )}
    </>
  );
}
