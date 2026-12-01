"use client";
import Lenis from "lenis";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { hasFinePointer, prefersReducedMotion } from "@/lib/motion-prefs";

let lenisInstance: Lenis | null = null;
export const getLenis = () => lenisInstance;

/**
 * Lenis smooths wheel input only for precise pointers (mouse/trackpad) without reduced motion.
 * Touch devices keep native momentum scrolling. It drives its own rAF (autoRaf) and scrolls the
 * real window, so CSS scroll timelines and any ScrollTrigger fallback follow it natively —
 * no animation library is needed on every page just to sync scrolling.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (prefersReducedMotion() || !hasFinePointer()) return;
    const lenis = new Lenis({ lerp: 0.14, wheelMultiplier: 1, autoRaf: true, anchors: { offset: 0 } });
    lenisInstance = lenis;
    return () => {
      lenis.destroy();
      lenisInstance = null;
    };
  }, []);

  // Reset scroll position on route change (keeps hash navigation intact).
  useEffect(() => {
    if (window.location.hash) return;
    lenisInstance?.scrollTo(0, { immediate: true, force: true });
  }, [pathname]);

  return null;
}
