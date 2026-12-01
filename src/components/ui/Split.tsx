/**
 * Server-rendered word mask heading. StoryDirector adds `.is-in` when it scrolls into view,
 * so each word rises from behind its own mask (no JS splitting, no layout shift).
 */
/** `eager` = above the fold: reveals with pure CSS on first paint (never waits for hydration). */
export function Split({ text, as: Tag = "h2", className = "", id, eager = false }: { text: string; as?: "h1" | "h2" | "h3" | "p"; className?: string; id?: string; eager?: boolean }) {
  const words = text.split(" ");
  return (
    <Tag id={id} className={`${eager ? "split-eager" : "split"} ${className}`} data-split={eager ? undefined : ""} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="w" aria-hidden style={{ ["--wi" as string]: i }}>
          <span>{w}{i < words.length - 1 ? " " : ""}</span>
        </span>
      ))}
    </Tag>
  );
}
