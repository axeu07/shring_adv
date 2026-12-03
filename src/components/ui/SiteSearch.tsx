"use client";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Close, Search } from "./Icons";
import { getLenis } from "@/components/providers/SmoothScroll";
import type { SearchItem } from "@/lib/content/search";

const MAX_RESULTS = 7;

/** "treks" → "trek", "packages" → "package" so plurals still match. */
const stem = (t: string) => (t.length > 3 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t);

function search(items: SearchItem[], query: string): SearchItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items.filter((i) => i.type === "Trek" || i.type === "Tour").slice(0, 5);
  const tokens = q.split(/\s+/).map(stem);
  return items
    .map((item) => {
      const title = item.title.toLowerCase();
      if (!tokens.every((t) => item.text.includes(t) || title.includes(t))) return null;
      let score = 0;
      if (title.startsWith(q)) score += 10;
      for (const t of tokens) {
        if (title.includes(t)) score += 4;
        if (item.type.toLowerCase().startsWith(t)) score += 2;
      }
      if (item.type === "Trek" || item.type === "Tour") score += 1;
      return { item, score };
    })
    .filter((r): r is { item: SearchItem; score: number } => r !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map((r) => r.item);
}

type Props = { items: SearchItem[]; variant?: "bar" | "menu"; onNavigate?: () => void; className?: string };

export function SiteSearch({ items, variant = "bar", onNavigate, className = "" }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const results = useMemo(() => search(items, query), [items, query]);
  useEffect(() => setActive(0), [query]);

  // Close when clicking outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // "/" or Ctrl/⌘+K focuses the desktop search.
  useEffect(() => {
    if (variant !== "bar") return;
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable]");
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [variant]);

  useEffect(() => { setOpen(false); setQuery(""); }, [pathname]);

  const go = (item: SearchItem) => {
    setOpen(false);
    input.current?.blur();
    onNavigate?.();
    if (item.href.startsWith("/#") && pathname === "/") {
      const el = document.getElementById(item.href.slice(2));
      if (el) {
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(el, { duration: 1.2 }); else el.scrollIntoView({ behavior: "smooth" });
        history.replaceState(null, "", item.href);
        return;
      }
    }
    router.push(item.href);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { const r = results[active]; if (r) { e.preventDefault(); go(r); } }
    else if (e.key === "Escape") { if (query) setQuery(""); else { setOpen(false); input.current?.blur(); } }
  };

  const showPanel = open && (results.length > 0 || query.trim().length > 0);
  const isMenu = variant === "menu";

  return (
    <div ref={root} className={`relative ${className}`}>
      <div className={isMenu ? "site-search site-search--menu" : "site-search"}>
        <Search className="shrink-0 text-[1.05em] opacity-70" />
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showPanel && results[active] ? `${listId}-${active}` : undefined}
          aria-label="Search treks, tours and destinations"
          placeholder="Search treks, tours, places…"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-current placeholder:opacity-60 [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button type="button" aria-label="Clear search" onClick={() => { setQuery(""); input.current?.focus(); }} className="press grid h-6 w-6 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100">
            <Close />
          </button>
        ) : (
          !isMenu && <kbd className="hidden shrink-0 rounded-md border border-current/25 px-1.5 text-[0.7rem] leading-5 opacity-60 lg:block">/</kbd>
        )}
      </div>

      {showPanel && (
        <div
          data-lenis-prevent
          className={`absolute inset-x-0 top-[calc(100%+10px)] z-10 overflow-hidden rounded-2xl bg-ivory text-charcoal shadow-[0_24px_60px_-12px_rgb(23_27_25/0.45)] ring-1 ring-charcoal/10 ${isMenu ? "" : "min-w-[340px]"}`}
        >
          {!query.trim() && <p className="px-4 pb-1 pt-3 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-mist">Popular adventures</p>}
          {results.length ? (
            <ul id={listId} role="listbox" aria-label="Search results" className="max-h-[min(420px,60vh)] overflow-y-auto p-1.5">
              {results.map((r, i) => (
                <li
                  key={`${r.type}-${r.href}-${r.title}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerMove={() => setActive(i)}
                  onClick={() => go(r)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition-colors ${i === active ? "bg-charcoal/[0.06]" : ""}`}
                >
                  {r.thumb ? (
                    <Image src={r.thumb} alt="" width={44} height={44} sizes="44px" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-forest/10 text-forest">
                      <ArrowUpRight />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{r.title}</span>
                    <span className="block truncate text-[0.8rem] text-charcoal/60">{r.sub}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.68rem] font-medium ${r.type === "Trek" || r.type === "Tour" ? "bg-orange/10 text-orange-deep" : "bg-charcoal/[0.06] text-charcoal/60"}`}>
                    {r.type}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div id={listId} role="listbox" aria-label="Search results" className="px-4 py-5 text-sm text-charcoal/70">
              No matches for “{query.trim()}”.{" "}
              <button type="button" className="font-medium text-orange-deep underline-offset-2 hover:underline" onClick={() => go({ href: "/#contact", title: "", sub: "", type: "Page", text: "" })}>
                Ask us to plan it
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
