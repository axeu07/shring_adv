"use client";
import { useEffect, useRef } from "react";

type Props = {
  children: React.ReactNode;
  className?: string;
  /** "img" = clip/scale photographic reveal, "up" = soft rise. */
  variant?: "img" | "up";
  delay?: number;
  as?: "div" | "figure" | "li" | "section";
};

/** IntersectionObserver-driven reveal using CSS transitions (compositor-friendly, no JS per frame). */
export function Reveal({ children, className = "", variant = "up", delay = 0, as: Tag = "div" }: Props) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { el.classList.add("is-in"); io.disconnect(); } },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      className={`${variant === "img" ? "reveal-img" : "reveal-up"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}
