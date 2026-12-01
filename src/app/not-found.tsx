import Link from "next/link";

export default function NotFound() {
  return (
    <section className="grid min-h-[80svh] place-items-center bg-forest px-6 text-center text-ivory">
      <div>
        <p className="eyebrow text-orange">404</p>
        <h1 className="mt-4 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-semibold tracking-[-0.04em]">This trail doesn&rsquo;t exist.</h1>
        <Link href="/" className="mt-8 inline-block rounded-full bg-white px-6 py-3 font-medium text-charcoal hover:bg-orange hover:text-white">Back to base camp</Link>
      </div>
    </section>
  );
}
