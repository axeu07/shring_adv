"use client";
import { getLenis } from "@/components/providers/SmoothScroll";

/** Scrolls to the enquiry form and focuses its first field. */
export function PlanButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const el = document.getElementById("plan-form");
        if (!el) return;
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(el, { offset: -100, duration: 1.1 });
        else el.scrollIntoView({ behavior: "smooth", block: "center" });
        window.setTimeout(() => el.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true }), 700);
      }}
    >
      {children}
    </button>
  );
}
