import Image from "next/image";
import Link from "next/link";
import { NAV_LINKS, SITE } from "@/data/site";
import { Instagram, WhatsApp } from "./Icons";

/** Compact footer for inner pages (the homepage footer lives inside Section 6). */
export function PageFooter() {
  return (
    <footer className="bg-forest text-ivory">
      <div className="container-x flex flex-col gap-10 py-14 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <Image src="/images/brand/badge.png" alt="Shring Adventures" width={56} height={56} className="h-14 w-14" />
          <p className="max-w-[16rem] text-[0.9rem] text-ivory/65">{SITE.philosophy}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 text-[0.92rem]">
          {NAV_LINKS.map((l) => <Link key={l.href} href={l.href} className="text-ivory/70 hover:text-white">{l.label}</Link>)}
          <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-ivory/70 hover:text-white"><Instagram /> Instagram</a>
          <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-ivory/70 hover:text-white"><WhatsApp /> WhatsApp</a>
          <a href={SITE.phone.href} className="text-ivory/70 hover:text-white">{SITE.phone.display}</a>
        </nav>
      </div>
      <p className="container-x pb-8 text-[0.75rem] text-ivory/40">© {new Date().getFullYear()} {SITE.name}</p>
    </footer>
  );
}
