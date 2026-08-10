import type { PublicLink } from "@/lib/governance/selectors";
import { cn } from "@/lib/utils";

interface ExternalLinkProps {
  link: PublicLink;
  label: string;
  className?: string;
}

/**
 * Renders an external link that opens in a new tab with opener isolation,
 * or renders "Unavailable" text when the destination does not exist.
 * Never fabricates an href for an absent destination.
 */
export default function ExternalLink({ link, label, className }: ExternalLinkProps) {
  if (link.availability === "unavailable" || !link.href) {
    return (
      <span
        className={cn("type-meta text-[var(--text-muted)]", className)}
        aria-label={`${label} — unavailable`}
      >
        Unavailable
      </span>
    );
  }

  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1 target-min",
        "state-hover-underline transition-colors-fast",
        "focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[var(--focus-ring-offset)]",
        className,
      )}
    >
      {label}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
