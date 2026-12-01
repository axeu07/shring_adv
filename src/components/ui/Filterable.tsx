"use client";
import { useLayoutEffect, useRef, useState, useTransition } from "react";

export type FilterDef = { id: string; label: string; group?: string };

/**
 * Filters server-rendered children without re-rendering them.
 * Each child carries `data-item data-tags="trek uttarakhand ..."`; on change we toggle
 * `hidden` and replay a CSS entrance on the survivors. Only the chip row re-renders,
 * so a tap costs a few milliseconds instead of re-laying-out every card.
 */
export function Filterable({
  filters, children, label, className = "", headerClassName = "", railClassName = "", chipClassName = "", activeColor = "bg-forest", controls, emptyText,
}: {
  filters: FilterDef[];
  children: React.ReactNode;
  label: string;
  className?: string;
  headerClassName?: string;
  railClassName?: string;
  chipClassName?: string;
  activeColor?: string;
  controls?: React.ReactNode;
  emptyText?: string;
}) {
  const [active, setActive] = useState(filters[0]?.id ?? "all");
  const [, startTransition] = useTransition();
  const list = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const empty = useRef<HTMLParagraphElement>(null);

  // Slide the active pill under the chosen chip (transform only).
  useLayoutEffect(() => {
    const btn = chips.current?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    const p = pill.current;
    if (!btn || !p) return;
    p.style.width = `${btn.offsetWidth}px`;
    p.style.transform = `translate3d(${btn.offsetLeft}px,0,0)`;
  }, [active]);

  const apply = (id: string) => {
    const root = list.current;
    if (!root) return;
    let shown = 0;
    root.querySelectorAll<HTMLElement>("[data-item]").forEach((el) => {
      const match = id === "all" || (el.dataset.tags ?? "").split(" ").includes(id);
      el.hidden = !match;
      if (match) {
        el.classList.remove("item-in");
        el.style.setProperty("--d", String(shown++));
        void el.offsetWidth; // restart animation
        el.classList.add("item-in");
      }
    });
    if (empty.current) empty.current.hidden = shown > 0;
    (root.querySelector<HTMLElement>("[data-drag-rail]") ?? root).scrollTo?.({ left: 0, behavior: "smooth" });
  };

  return (
    <div className={className}>
      <div className={`flex items-center justify-between gap-6 ${headerClassName}`}>
        <div ref={chips} role="tablist" aria-label={label} className={`no-scrollbar relative -mx-1 flex gap-1 overflow-x-auto px-1 ${chipClassName}`}>
          <span ref={pill} aria-hidden className={`chip-pill pointer-events-none absolute left-0 top-0 h-full rounded-full ${activeColor}`} />
          {filters.map((f) => (
            <button
              key={f.id}
              data-chip={f.id}
              role="tab"
              type="button"
              aria-selected={active === f.id}
              onClick={() => {
                apply(f.id); // DOM update first → immediate visual response
                startTransition(() => setActive(f.id));
              }}
              className={`press relative z-[1] whitespace-nowrap rounded-full px-4 py-2 text-[0.9rem] transition-colors duration-300 ${active === f.id ? "text-white" : "opacity-70 hover:opacity-100"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {controls}
      </div>
      <div ref={list} className={railClassName}>{children}</div>
      {emptyText && <p ref={empty} hidden className="py-16 text-center opacity-60">{emptyText}</p>}
    </div>
  );
}
