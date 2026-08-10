import { cn } from "@/lib/utils";

interface MediaAttributionProps {
  /** Visible attribution text (e.g. "Photo by Author on Source"). */
  attributionText: string;
  /** Optional link to the source. */
  sourceUrl?: string;
  className?: string;
}

/**
 * Renders visible attribution text adjacent to media.
 * Uses external provenance data for images requiring credit.
 */
export default function MediaAttribution({
  attributionText,
  sourceUrl,
  className,
}: MediaAttributionProps) {
  return (
    <p className={cn("type-meta-sm text-[var(--text-muted)] mt-1", className)}>
      {sourceUrl ? (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="state-hover-underline transition-colors-fast"
        >
          {attributionText}
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ) : (
        attributionText
      )}
    </p>
  );
}
