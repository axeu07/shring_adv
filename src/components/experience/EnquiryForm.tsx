"use client";
import { useEffect, useId, useState } from "react";
import { SITE } from "@/data/site";
import { buildEnquiryMessage, CUSTOM_TRIP, ENQUIRY_EVENT, type EnquiryData } from "@/lib/enquiry";
import { Check, WhatsApp } from "@/components/ui/Icons";

type Props = {
  trips: string[];
  defaultTrip?: string;
  tone?: "light" | "dark";
  /** Listen for requestEnquiry() events (homepage form only). */
  listen?: boolean;
  compact?: boolean;
};

const empty: EnquiryData = { name: "", phone: "", trip: "", month: "", people: "", message: "" };

/**
 * Enquiry form without a backend: it composes a WhatsApp-ready message, copies it to the
 * clipboard and opens the client's WhatsApp link (pre-filled with the site's standard greeting).
 * Swap `submit` for an API call when a CRM / admin panel exists.
 */
export function EnquiryForm({ trips, defaultTrip = "", tone = "light", listen = false, compact = false }: Props) {
  const id = useId();
  const [data, setData] = useState<EnquiryData>({ ...empty, trip: defaultTrip });
  const [errors, setErrors] = useState<Partial<Record<keyof EnquiryData, string>>>({});
  const [sent, setSent] = useState<{ message: string; copied: boolean } | null>(null);

  useEffect(() => {
    if (!listen) return;
    const on = (e: Event) => {
      const trip = (e as CustomEvent<{ trip?: string }>).detail?.trip;
      if (trip) setData((d) => ({ ...d, trip }));
      setSent(null);
      window.setTimeout(() => document.getElementById(`${id}-name`)?.focus({ preventScroll: true }), 900);
    };
    window.addEventListener(ENQUIRY_EVENT, on);
    return () => window.removeEventListener(ENQUIRY_EVENT, on);
  }, [listen, id]);

  const set = (k: keyof EnquiryData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setData((d) => ({ ...d, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (data.name.trim().length < 2) errs.name = "Please enter your name.";
    if (!/^[+\d][\d\s-]{7,15}$/.test(data.phone.trim())) errs.phone = "Please enter a valid phone number.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const message = buildEnquiryMessage(data);
    let copied = false;
    try { await navigator.clipboard.writeText(message); copied = true; } catch {}
    setSent({ message, copied });
    window.open(SITE.whatsapp, "_blank", "noopener,noreferrer");
  };

  const dark = tone === "dark";
  const field = `w-full rounded-xl border px-4 py-3 text-[0.95rem] outline-none transition focus:border-orange focus:ring-2 focus:ring-orange/20 ${
    dark ? "border-white/20 bg-white/[0.08] text-white backdrop-blur-sm placeholder:text-white/45" : "border-charcoal/12 bg-white text-charcoal placeholder:text-charcoal/40"
  }`;
  const label = `mb-1.5 block text-[0.78rem] font-medium ${dark ? "text-white/70" : "text-charcoal/65"}`;
  const options = [...new Set([...trips, CUSTOM_TRIP, data.trip].filter(Boolean))];

  return (
    <div className="relative">
      {sent ? (
          <div key="sent" className="swap-in space-y-4" role="status">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-orange text-xl text-white"><Check /></span>
            <h3 className="font-display text-[1.4rem] font-semibold">Almost there, {data.name.split(" ")[0]}!</h3>
            <p className={dark ? "text-white/75" : "text-charcoal/70"}>
              {sent.copied
                ? "We've copied your trip details. Paste them into the WhatsApp chat that just opened and send."
                : "Copy the details below and send them to us on WhatsApp."}
            </p>
            <pre className={`max-h-40 overflow-auto whitespace-pre-wrap rounded-xl p-4 text-[0.82rem] ${dark ? "bg-white/[0.06]" : "bg-ivory-deep"}`}>{sent.message}</pre>
            <div className="flex flex-wrap gap-3">
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-orange px-5 py-3 text-[0.9rem] font-medium text-white">
                <WhatsApp /> Open WhatsApp
              </a>
              <button type="button" onClick={() => navigator.clipboard?.writeText(sent.message).then(() => setSent({ ...sent, copied: true }))} className={`rounded-full border px-5 py-3 text-[0.9rem] ${dark ? "border-white/20" : "border-charcoal/15"}`}>
                Copy again
              </button>
              <button type="button" onClick={() => setSent(null)} className={`px-2 py-3 text-[0.9rem] underline underline-offset-4 ${dark ? "text-white/70" : "text-charcoal/60"}`}>
                Edit
              </button>
            </div>
          </div>
        ) : (
          <form key="form" onSubmit={submit} noValidate className={`swap-in grid gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
            <div>
              <label htmlFor={`${id}-name`} className={label}>Name</label>
              <input id={`${id}-name`} className={field} value={data.name} onChange={set("name")} autoComplete="name" placeholder="Your name" aria-invalid={!!errors.name} aria-describedby={errors.name ? `${id}-name-err` : undefined} />
              {errors.name && <p id={`${id}-name-err`} className="mt-1 text-[0.78rem] text-orange">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor={`${id}-phone`} className={label}>Phone / WhatsApp</label>
              <input id={`${id}-phone`} className={field} value={data.phone} onChange={set("phone")} type="tel" inputMode="tel" autoComplete="tel" placeholder="+91" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? `${id}-phone-err` : undefined} />
              {errors.phone && <p id={`${id}-phone-err`} className="mt-1 text-[0.78rem] text-orange">{errors.phone}</p>}
            </div>
            <div className={compact ? "" : "sm:col-span-2"}>
              <label htmlFor={`${id}-trip`} className={label}>Trip</label>
              <select id={`${id}-trip`} className={`${field} appearance-none`} value={data.trip} onChange={set("trip")}>
                <option value="">Not sure yet</option>
                {options.map((t) => <option key={t} value={t} className="text-charcoal">{t}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${id}-month`} className={label}>Preferred month</label>
              <input id={`${id}-month`} className={field} value={data.month} onChange={set("month")} placeholder="e.g. December" />
            </div>
            <div>
              <label htmlFor={`${id}-people`} className={label}>Travellers</label>
              <input id={`${id}-people`} className={field} value={data.people} onChange={set("people")} type="number" min={1} max={99} inputMode="numeric" placeholder="2" />
            </div>
            <div className={compact ? "" : "sm:col-span-2"}>
              <label htmlFor={`${id}-msg`} className={label}>Anything else? <span className="opacity-60">(optional)</span></label>
              <textarea id={`${id}-msg`} className={`${field} min-h-[84px] resize-y`} value={data.message} onChange={set("message")} placeholder="Dates, group, questions…" />
            </div>
            <div className={`flex flex-wrap items-center gap-4 ${compact ? "" : "sm:col-span-2"}`}>
              <button type="submit" className="press group inline-flex items-center gap-2 rounded-full bg-orange px-6 py-3.5 text-[0.95rem] font-medium text-white hover:bg-orange-deep">
                <WhatsApp /> Send enquiry on WhatsApp
              </button>
              <p className={`text-[0.75rem] ${dark ? "text-white/50" : "text-charcoal/50"}`}>Opens WhatsApp with your details ready to paste.</p>
            </div>
          </form>
        )}
    </div>
  );
}
