"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Shared-element page transitions using the View Transitions API.
 * `startPageTransition` snapshots the current page, triggers navigation and
 * resolves once the new route has committed, letting the browser morph any
 * element whose `view-transition-name` matches across pages (e.g. `exp-hero`).
 *
 * While a view transition is pending the page is frozen, so the wait is capped tightly:
 * a prefetched route commits well inside the budget; a slow one simply finishes without
 * the morph instead of leaving the screen stuck.
 */
let pending: (() => void) | null = null;

/** Max time the screen may stay frozen waiting for the next route. */
const NAV_BUDGET_MS = 450;
/** Max extra time to let the destination hero photo decode so the morph lands on a picture. */
const DECODE_BUDGET_MS = 180;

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
        const timeout = window.setTimeout(() => { pending = null; resolve(); }, NAV_BUDGET_MS);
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
    // Give the new hero image a brief chance to decode (it was usually warmed on hover),
    // then wait a frame so the new page has painted its shared element.
    const hero = document.querySelector<HTMLImageElement>('[style*="exp-hero"] img');
    const decoded = hero && !hero.complete ? hero.decode().catch(() => {}) : Promise.resolve();
    const cap = new Promise<void>((r) => setTimeout(r, DECODE_BUDGET_MS));
    Promise.race([decoded, cap]).then(() => requestAnimationFrame(() => done()));
  }, [pathname]);
  return null;
}
