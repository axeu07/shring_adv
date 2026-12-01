"use client";
import { ArrowLeft, ArrowRight } from "./Icons";

/** Prev/next buttons for a horizontal rail identified by id (rail itself stays server-rendered). */
export function RailControls({ target, label = "items", tone = "light" }: { target: string; label?: string; tone?: "light" | "dark" }) {
  const go = (dir: 1 | -1) => {
    const el = document.getElementById(target);
    if (!el) return;
    const item = el.querySelector<HTMLElement>("[data-item]:not([hidden]), [data-card]");
    el.scrollBy({ left: dir * ((item?.offsetWidth ?? 320) + 24), behavior: "smooth" });
  };
  const cls = `press grid h-11 w-11 place-items-center rounded-full border ${tone === "dark" ? "border-white/20 hover:bg-white hover:text-charcoal" : "border-charcoal/15 hover:border-charcoal hover:bg-charcoal hover:text-white"}`;
  return (
    <div className="hidden shrink-0 gap-2 md:flex">
      <button type="button" onClick={() => go(-1)} aria-label={`Previous ${label}`} className={cls}><ArrowLeft /></button>
      <button type="button" onClick={() => go(1)} aria-label={`Next ${label}`} className={cls}><ArrowRight /></button>
    </div>
  );
}
