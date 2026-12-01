"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReviewQuote, ReviewVideo } from "@/lib/content/reviews";
import { ArrowLeft, ArrowRight, Close } from "@/components/ui/Icons";
import { hasFinePointer, prefersReducedMotion } from "@/lib/motion-prefs";
import { getLenis } from "@/components/providers/SmoothScroll";

const label = (v: ReviewVideo) => [v.author, v.trek].filter(Boolean).join(" · ") || (v.kind === "moment" ? "Summit moment" : "#SAfam story");

/** Poster card; on desktop hover it previews the clip muted (video element created lazily). */
function ReelCard({ v, onOpen }: { v: ReviewVideo; onOpen: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [preview, setPreview] = useState(false);
  const start = () => {
    if (!hasFinePointer() || prefersReducedMotion()) return;
    setPreview(true);
    requestAnimationFrame(() => ref.current?.play().catch(() => {}));
  };
  const stop = () => { ref.current?.pause(); setPreview(false); };
  return (
    <button
      type="button"
      onClick={onOpen}
      onPointerEnter={start}
      onPointerLeave={stop}
      data-tilt
      aria-label={`Play video: ${label(v)}`}
      className="press group relative aspect-[9/16] w-[46vw] shrink-0 snap-start overflow-hidden rounded-[18px] bg-charcoal text-left sm:w-[30vw] md:w-[200px] lg:w-[220px]"
    >
      <span className="tilt-media absolute inset-0 block">
        <Image src={v.poster} alt="" fill sizes="(max-width: 768px) 46vw, 220px" className="object-cover" />
      </span>
      {preview && <video ref={ref} src={v.video} muted playsInline loop preload="none" className="absolute inset-0 h-full w-full object-cover" />}
      <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(0,0,0,0.65)_100%)]" />
      <span className="absolute left-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-charcoal transition-colors group-hover:bg-orange group-hover:text-white">
        <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden><path d="M7 4.5v15l13-7.5z" /></svg>
      </span>
      <span className="absolute inset-x-3 bottom-3 text-[0.8rem] font-medium text-white">{label(v)}</span>
    </button>
  );
}

/** Video reviews & moments with a native <dialog> player (focus trap + Esc for free). */
export function StoryReel({ videos, quotes }: { videos: ReviewVideo[]; quotes: ReviewQuote[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const step = useCallback((d: number) => setOpen((o) => (o == null ? o : (o + d + videos.length) % videos.length)), [videos.length]);

  useEffect(() => {
    const dlg = dialog.current;
    if (!dlg) return;
    const lenis = getLenis();
    if (open != null) {
      if (!dlg.open) dlg.showModal();
      lenis?.stop();
    } else if (dlg.open) dlg.close();
    return () => { if (open != null) lenis?.start(); };
  }, [open]);

  useEffect(() => {
    if (open == null) return;
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, step]);

  const scrollBy = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * 480, behavior: "smooth" });
  const current = open != null ? videos[open] : null;

  return (
    <div className="mt-20 md:mt-28">
      <div className="mb-8 flex items-end justify-between gap-6">
        <div>
          <p className="eyebrow mb-3 text-orange">Traveller stories</p>
          <h3 className="font-display text-[clamp(1.6rem,3vw,2.3rem)] font-semibold tracking-[-0.03em]">Heard on the trail.</h3>
        </div>
        <div className="hidden gap-2 md:flex">
          <button type="button" onClick={() => scrollBy(-1)} aria-label="Previous stories" className="press grid h-11 w-11 place-items-center rounded-full border border-charcoal/15 hover:bg-charcoal hover:text-white"><ArrowLeft /></button>
          <button type="button" onClick={() => scrollBy(1)} aria-label="Next stories" className="press grid h-11 w-11 place-items-center rounded-full border border-charcoal/15 hover:bg-charcoal hover:text-white"><ArrowRight /></button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="grid content-start gap-4 lg:col-span-4">
          {quotes.map((q) => (
            <figure key={q.id} className="rounded-[18px] bg-white p-6">
              <blockquote className="text-[0.98rem] leading-relaxed text-charcoal/80">&ldquo;{q.text}&rdquo;</blockquote>
              <figcaption className="mt-4 flex items-center justify-between gap-3 text-[0.82rem]">
                <span className="font-medium">{q.author ?? "Trekker"}{q.trek && <span className="font-normal text-charcoal/55"> · {q.trek}</span>}</span>
                {q.source && (
                  <button type="button" onClick={() => setOpen(videos.findIndex((v) => v.id === q.source))} className="press text-orange underline-offset-4 hover:underline">
                    Watch
                  </button>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
        <div ref={rail} data-drag-rail className="no-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory gap-3 overflow-x-auto px-[var(--gutter)] lg:col-span-8 lg:mx-0 lg:px-0">
          {videos.map((v, i) => <ReelCard key={v.id} v={v} onOpen={() => setOpen(i)} />)}
        </div>
      </div>

      <dialog ref={dialog} className="lightbox" aria-label={current ? label(current) : "Video"} onClose={() => setOpen(null)} onClick={(e) => { if (e.target === e.currentTarget) setOpen(null); }}>
        {current && (
          <>
            <div key={current.id} className="swap-in relative aspect-[9/16] h-[min(86svh,820px)] max-w-full overflow-hidden rounded-[20px] bg-black">
              <video src={current.video} poster={current.poster} controls autoPlay playsInline className="h-full w-full object-contain" />
              <p className="pointer-events-none absolute left-4 top-4 rounded-full bg-black/50 px-3 py-1 text-[0.8rem] text-white">{label(current)}</p>
            </div>
            <button type="button" autoFocus onClick={() => setOpen(null)} aria-label="Close video" className="press absolute right-4 top-4 grid h-12 w-12 place-items-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20"><Close /></button>
            <button type="button" onClick={() => step(-1)} aria-label="Previous video" className="press absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 max-sm:bottom-6 max-sm:top-auto max-sm:translate-y-0"><ArrowLeft /></button>
            <button type="button" onClick={() => step(1)} aria-label="Next video" className="press absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 max-sm:bottom-6 max-sm:top-auto max-sm:translate-y-0"><ArrowRight /></button>
          </>
        )}
      </dialog>
    </div>
  );
}
