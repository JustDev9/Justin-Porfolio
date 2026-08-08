"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface PlaceholderImageProps {
  /** Optional image source URL. Shows placeholder while loading or on error. */
  src?: string;
  /** Alt text for the image (1-150 characters) */
  alt: string;
  /** Shape variant: circle (ID card/about), square (project cards), pattern (backgrounds) */
  variant: "circle" | "square" | "pattern";
  /** Size in pixels (used as width and height for circle/square) */
  size?: number;
  /** Additional CSS classes */
  className?: string;
}

/**
 * PlaceholderImage — displays a gradient placeholder with "JDR" initials
 * while an image loads, or permanently if no src is provided or loading fails.
 *
 * Validates: Requirements 1.6, 3.4, 9.2
 */
export function PlaceholderImage({
  src,
  alt,
  variant,
  size,
  className,
}: PlaceholderImageProps) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    src ? "loading" : "error"
  );

  const variantClasses: Record<typeof variant, string> = {
    circle: "rounded-full",
    square: "rounded-lg",
    pattern: "",
  };

  const sizeStyle =
    variant !== "pattern" && size
      ? { width: size, height: size }
      : undefined;

  const showPlaceholder = status !== "loaded";

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        variantClasses[variant],
        className
      )}
      style={sizeStyle}
    >
      {/* Gradient placeholder with initials */}
      {showPlaceholder && (
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center",
            "bg-gradient-to-br from-accent-subtle via-surface-alt to-accent-subtle",
            "animate-placeholder-shimmer bg-[length:200%_200%]"
          )}
          aria-hidden="true"
        >
          <span className="text-accent font-heading font-bold select-none text-lg">
            JDR
          </span>
        </div>
      )}

      {/* Actual image (hidden until loaded) */}
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className={cn(
            "w-full h-full object-cover transition-opacity duration-300",
            variantClasses[variant],
            status === "loaded" ? "opacity-100" : "opacity-0"
          )}
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("error")}
        />
      )}
    </div>
  );
}
