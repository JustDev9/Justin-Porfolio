"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Action link rendered alongside or below media.
 */
export interface MediaAction {
  /** Accessible label for the action link. */
  label: string;
  /** URL the action links to. */
  href: string;
  /** Whether the link opens in a new tab. */
  external?: boolean;
}

export interface ResilientImageProps {
  /** Image source URL. */
  src: string;
  /** Alt text describing the image (informative classification). */
  alt: string;
  /** Intrinsic width used for aspect-ratio reservation. */
  width: number;
  /** Intrinsic height used for aspect-ratio reservation. */
  height: number;
  /** Optional visible caption displayed below the image. */
  caption?: string;
  /** Optional narrative context preserved on failure. */
  narrative?: string;
  /** Action links adjacent to the media (preserved on failure). */
  actions?: MediaAction[];
  /** Whether this image is above the fold and should load eagerly. */
  priority?: boolean;
  /** Responsive sizes hint for the browser. */
  sizes?: string;
  /** Additional CSS class names for the outer container. */
  className?: string;
}

/**
 * ResilientImage — wraps next/image with failure detection and in-place fallback.
 *
 * On load error:
 * - Renders a reserved-dimension static state (no layout shift).
 * - Shows alt text visibly as accessible equivalent.
 * - Preserves caption, narrative, links, and actions.
 *
 * On load success:
 * - Renders the approved image normally with full alt text.
 *
 * Requirements traced: 3.6, 3.7, 8.4, 8.5, 8.6
 */
export function ResilientImage({
  src,
  alt,
  width,
  height,
  caption,
  narrative,
  actions,
  priority = false,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  className,
}: ResilientImageProps) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  const aspectRatio = `${width} / ${height}`;

  const fallbackContent = (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2",
        "w-full h-full p-4 text-center",
        "surface-paper border border-[var(--border-hairline)]",
        "rounded-[var(--radius-md)]",
      )}
      style={{ aspectRatio }}
      role="img"
      aria-label={alt}
    >
      {/* Alt-equivalent text shown visibly on failure */}
      <span className="type-meta text-[var(--text-muted)]">{alt}</span>
      {narrative && (
        <span className="type-meta-sm text-[var(--text-muted)] italic">
          {narrative}
        </span>
      )}
    </div>
  );

  const imageElement = (
    <div
      className="relative w-full"
      style={{ aspectRatio }}
    >
      {status === "error" ? (
        fallbackContent
      ) : (
        <>
          {/* Loading state: reserved-dimension placeholder */}
          {status === "loading" && (
            <div
              className={cn(
                "absolute inset-0",
                "surface-paper border border-[var(--border-hairline)]",
                "rounded-[var(--radius-md)]",
                "animate-pulse",
              )}
              aria-hidden="true"
            />
          )}
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            sizes={sizes}
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            className={cn(
              "w-full h-full object-cover rounded-[var(--radius-md)]",
              "transition-opacity duration-300",
              status === "loaded" ? "opacity-100" : "opacity-0",
            )}
            onLoad={() => setStatus("loaded")}
            onError={() => setStatus("error")}
          />
        </>
      )}
    </div>
  );

  // Always render caption, narrative, and actions regardless of load state
  const hasAdjacentContent = caption || actions?.length;

  if (hasAdjacentContent) {
    return (
      <figure className={cn("resilient-media", className)}>
        {imageElement}
        {caption && (
          <figcaption className="type-meta-sm text-[var(--text-muted)] mt-2">
            {caption}
          </figcaption>
        )}
        {actions && actions.length > 0 && (
          <nav
            className="flex flex-wrap gap-2 mt-2"
            aria-label="Media-related actions"
          >
            {actions.map((action) => (
              <a
                key={action.href}
                href={action.href}
                className="type-meta text-[var(--text-link)] underline hover:no-underline"
                {...(action.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {action.label}
              </a>
            ))}
          </nav>
        )}
      </figure>
    );
  }

  return <div className={cn("resilient-media", className)}>{imageElement}</div>;
}
