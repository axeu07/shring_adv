"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { Close, Instagram, Menu, WhatsApp } from "./Icons";
import { NAV_LINKS, SITE } from "@/data/site";
import { getLenis } from "@/components/providers/SmoothScroll";
import { SiteSearch } from "./SiteSearch";
import type { SearchItem } from "@/lib/content/search";

/** Smoothly scrolls to in-page hashes on the homepage instead of hard-jumping. */
function handleHash(e: React.MouseEvent, href: string, pathname: string, after?: () => void) {
  if (!href.startsWith("/#") || pathname !== "/") return after?.();
  const el = document.getElementById(href.slice(2));
  if (!el) return after?.();
  e.preventDefault();
  after?.();
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(el, { duration: 1.2 });
  else el.scrollIntoView({ behavior: "smooth" });
  history.replaceState(null, "", href);
}

/**
 * Scroll state is written straight to data attributes (one rAF per frame) — no React
 * re-render on scroll. Styling reacts via CSS: [data-solid], [data-hidden].
 */
export function Navbar({ searchItems }: { searchItems: SearchItem[] }) {
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = header.current;
    if (!el) return;
    let last = window.scrollY, raf = 0;
    // Stay transparent over a dark hero (e.g. the sticky sunrise track); measured once, not per frame.
    let darkUntil = window.innerHeight * 0.8;
    const measure = () => {
      const dark = document.querySelector<HTMLElement>("[data-nav-dark]");
      darkUntil = dark ? dark.offsetTop + dark.offsetHeight - 90 : window.innerHeight * 0.8;
    };
    measure();
    window.addEventListener("resize", measure);
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      el.toggleAttribute("data-solid", y > darkUntil);
      if (y > 240 && y > last + 4) el.setAttribute("data-hidden", "");
      else if (y < last - 4 || y <= 240) el.removeAttribute("data-hidden");
      last = y;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", measure); cancelAnimationFrame(raf); };
  }, [pathname]);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const lenis = getLenis();
    if (open) lenis?.stop(); else lenis?.start();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <header ref={header} className="site-nav fixed inset-x-0 top-0 z-50">
        <nav className="container-x flex h-[68px] items-center justify-between md:h-[84px]" aria-label="Main">
          <Logo />
          <SiteSearch items={searchItems} className="mx-5 hidden max-w-[400px] flex-1 md:block lg:mx-10" />
          <div className="hidden items-center gap-6 md:flex lg:gap-10">
            <ul className="flex items-center gap-6 text-[0.95rem] lg:gap-9">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={(e) => handleHash(e, l.href, pathname)}
                    className="nav-link relative py-2"
                    aria-current={pathname === l.href ? "page" : undefined}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-4 text-[1.15rem]">
              <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" aria-label="Shring Adventures on Instagram" className="press opacity-85 transition hover:text-orange hover:opacity-100">
                <Instagram />
              </a>
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Chat with Shring Adventures on WhatsApp" className="press opacity-85 transition hover:text-orange hover:opacity-100">
                <WhatsApp />
              </a>
            </div>
          </div>
          <button type="button" className="press -mr-2 grid h-11 w-11 place-items-center text-2xl md:hidden" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}>
            <Menu />
          </button>
        </nav>
      </header>

      {/* Always mounted so it can animate both ways with CSS (no animation library). */}
      <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" aria-hidden={!open} inert={!open} data-open={open || undefined} className="mobile-menu fixed inset-0 z-[60] flex flex-col bg-forest text-ivory md:hidden">
        <div className="container-x flex h-[68px] items-center justify-between">
          <Logo onClick={() => setOpen(false)} />
          <button type="button" className="press -mr-2 grid h-11 w-11 place-items-center text-2xl" aria-label="Close menu" onClick={() => setOpen(false)}>
            <Close />
          </button>
        </div>
        <div className="menu-item container-x mt-6" style={{ ["--i" as string]: 0 }}>
          <SiteSearch items={searchItems} variant="menu" onNavigate={() => setOpen(false)} />
        </div>
        <ul className="container-x mt-6 flex flex-1 flex-col gap-2">
          {NAV_LINKS.map((l, i) => (
            <li key={l.href} className="menu-item overflow-hidden" style={{ ["--i" as string]: i }}>
              <Link
                href={l.href}
                onClick={(e) => handleHash(e, l.href, pathname, () => setOpen(false))}
                className="flex items-baseline justify-between border-b border-white/10 py-4 font-display text-[2.4rem] font-semibold tracking-[-0.03em] active:text-orange"
              >
                {l.label}
                <span className="text-sm font-normal text-white/40">0{i + 1}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="menu-item container-x flex items-center gap-3 pb-10" style={{ ["--i" as string]: 5 }}>
          <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="press inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-orange px-5 py-3.5 font-medium text-white">
            <WhatsApp /> WhatsApp us
          </a>
          <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="press grid h-[52px] w-[52px] place-items-center rounded-full border border-white/20 text-xl">
            <Instagram />
          </a>
        </div>
      </div>
    </>
  );
}
