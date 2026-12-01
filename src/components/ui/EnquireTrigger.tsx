"use client";
import { requestEnquiry } from "@/lib/enquiry";

/** Anchor that pre-selects a trip in the homepage enquiry form (works without JS via #contact). */
export function EnquireTrigger({ trip, className, children, ...rest }: { trip?: string; className?: string; children: React.ReactNode } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a href="#contact" {...rest} className={className} onClick={(e) => { e.preventDefault(); requestEnquiry(trip); }}>
      {children}
    </a>
  );
}
