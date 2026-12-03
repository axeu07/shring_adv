import Image from "next/image";

/**
 * Snowy Himalayan ridge photo behind the enquiry forms. A dark gradient keeps white labels and
 * fields readable while letting the sky and peaks show through at the top of the card.
 */
export function FormBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <Image src="/images/site/form-bg-snow.webp" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" quality={75} className="object-cover object-[50%_35%]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,26,30,0.55)_0%,rgba(18,30,28,0.78)_45%,rgba(14,20,19,0.9)_100%)]" />
    </div>
  );
}
