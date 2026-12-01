"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startPageTransition } from "@/components/providers/PageTransitions";

type Props = React.ComponentProps<typeof Link> & { href: string };

/**
 * Link that morphs its `[data-shared]` descendant (usually a photograph) into the
 * destination page's element of the same view-transition name. Prefetches on the first
 * hint of intent (pointer/touch) so the transition never waits on the network.
 */
export function TransitionLink({ href, onClick, children, ...rest }: Props) {
  const router = useRouter();
  const warm = () => router.prefetch(href);
  return (
    <Link
      href={href}
      {...rest}
      onPointerEnter={warm}
      onTouchStart={warm}
      onFocus={warm}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        // Ignore the click that ends a drag on a [data-drag-rail]
        if ((e.currentTarget as HTMLElement).closest("[data-drag-rail][data-dragged]")) { e.preventDefault(); return; }
        e.preventDefault();
        const shared = (e.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-shared]");
        startPageTransition(() => router.push(href), shared);
      }}
    >
      {children}
    </Link>
  );
}
