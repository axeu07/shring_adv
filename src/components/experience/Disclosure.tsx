"use client";
import { useId, useState } from "react";
import { Minus, Plus } from "@/components/ui/Icons";

/** Accessible accordion row — CSS grid-rows animation (no height measuring, no animation library). */
export function Disclosure({ title, meta, children, defaultOpen = false, badge }: { title: React.ReactNode; meta?: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean; badge?: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className="border-b border-charcoal/10" data-open-row={open || undefined}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="group flex w-full items-start gap-4 py-5 text-left">
          {badge}
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[1.08rem] font-semibold leading-snug tracking-[-0.015em] transition-colors group-hover:text-orange">{title}</span>
            {meta && <span className="mt-1 block text-[0.84rem] text-charcoal/55">{meta}</span>}
          </span>
          <span className={`press mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border text-[0.95rem] transition-[background-color,border-color,color,transform] duration-300 ${open ? "rotate-180 border-orange bg-orange text-white" : "border-charcoal/15"}`}>
            {open ? <Minus /> : <Plus />}
          </span>
        </button>
      </h3>
      <div id={id} role="region" className="disclosure-body" data-open={open || undefined} inert={!open}>
        <div>
          <div className="pb-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
