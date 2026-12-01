"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Shared-element page transitions using the View Transitions API.
 * `startPageTransition` snapshots the current page, triggers navigation and
 * resolves once the new route has committed, letting the browser morph any
 * element whose `view-transition-name` matches across pages (e.g. `exp-hero`).
 */
let pending: (() => void) | null = null;

export function startPageTransition(navigate: () => void, sharedEl?: HTMLElement | null, name = "exp-hero") {
  const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void> } };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!doc.startViewTransition || reduced) {
    navigate();
    return;
  }
  if (sharedEl) sharedEl.style.viewTransitionName = name;
  const t = doc.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const timeout = window.setTimeout(() => { pending = null; resolve(); }, 1200);
        pending = () => { window.clearTimeout(timeout); resolve(); };
        navigate();
      })
  );
  t.finished.finally(() => { if (sharedEl) sharedEl.style.viewTransitionName = ""; });
}

/** Mounted once in the root layout; resolves the transition when the pathname changes. */
export function PageTransitionListener() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pending) return;
    const done = pending;
    pending = null;
    // wait a frame so the new page has painted its shared element
    requestAnimationFrame(() => done());
  }, [pathname]);
  return null;
}
