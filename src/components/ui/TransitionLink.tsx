"use client";
import Link from "next/link";
import { getImageProps } from "next/image";
import { useRouter } from "next/navigation";
import { startPageTransition } from "@/components/providers/PageTransitions";

type Props = React.ComponentProps<typeof Link> & { href: string; preloadImage?: string };

const warmed = new Set<string>();

/**
 * Fetch the destination hero photo into the HTTP cache. Uses the exact srcset/sizes the
 * detail page renders (`fill`, sizes="100vw", default quality), so the browser picks the
 * same variant and the hero paints instantly instead of popping in after navigation.
 */
function warmHero(src: string) {
  if (warmed.has(src)) return;
  warmed.add(src);
  const { props } = getImageProps({ src, alt: "", fill: true, sizes: "100vw" });
  const img = new window.Image();
  img.decoding = "async";
  if (props.sizes) img.sizes = props.sizes;
  if (props.srcSet) img.srcset = props.srcSet;
  img.src = props.src;
}

/**
 * Link that morphs its `[data-shared]` descendant (usually a photograph) into the
 * destination page's element of the same view-transition name. On the first hint of intent
 * (pointer/touch/focus) it prefetches the route and its hero photo, so the transition never
 * waits on the network.
 */
export function TransitionLink({ href, onClick, children, preloadImage, ...rest }: Props) {
  const router = useRouter();
  const warm = () => {
    router.prefetch(href);
    if (preloadImage) warmHero(preloadImage);
  };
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
        warm();
        const shared = (e.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-shared]");
        startPageTransition(() => router.push(href), shared);
      }}
    >
      {children}
    </Link>
  );
}
