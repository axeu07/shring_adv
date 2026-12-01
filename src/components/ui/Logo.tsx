import Image from "next/image";
import Link from "next/link";

/** Official client wordmark (treks_pdf/logo.PNG → /images/brand/logo.webp). White outline keeps it legible on photos and ivory. */
export function Logo({ className = "", onClick, size = "md" }: { className?: string; onClick?: () => void; size?: "md" | "lg" }) {
  const w = size === "lg" ? 150 : 112;
  return (
    <Link href="/" onClick={onClick} aria-label="Shring Adventures — home" className={`group inline-flex items-center ${className}`}>
      <Image
        src="/images/brand/logo.webp"
        alt="Shring Adventures"
        width={640}
        height={297}
        priority
        sizes={`${w}px`}
        style={{ width: w, height: "auto" }}
        className="drop-shadow-[0_2px_8px_rgba(0,0,0,0.18)] transition-transform duration-500 ease-cinema group-hover:-rotate-2"
      />
    </Link>
  );
}
