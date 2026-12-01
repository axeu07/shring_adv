import { SHOW_SAMPLE_LABELS } from "@/data/site";

/**
 * Small marker that distinguishes sample / placeholder content from verified client information.
 * Hidden globally with NEXT_PUBLIC_SHOW_SAMPLE_LABELS=false.
 */
export function SampleTag({ children = "Sample content", className = "", tone = "light" }: { children?: React.ReactNode; className?: string; tone?: "light" | "dark" }) {
  if (!SHOW_SAMPLE_LABELS) return null;
  return (
    <span
      title="Placeholder — replace with verified client information before launch"
      className={`inline-flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-0.5 text-[0.65rem] font-medium uppercase tracking-[0.14em] ${
        tone === "dark" ? "border-white/40 text-white/75" : "border-charcoal/30 text-charcoal/60"
      } ${className}`}
    >
      <span className="h-1 w-1 rounded-full bg-orange" />
      {children}
    </span>
  );
}
