import Image from "next/image";
import { cn } from "@/lib/utils";

interface ResponsiveVariant {
  path: string;
  width: number;
}

interface ProjectMediaProps {
  /** Asset ID for tracking; not used directly in rendering. */
  assetId?: string;
  /** Alt text classification and content. */
  alt: { classification: "informative" | "decorative"; text: string };
  /** Intrinsic width for aspect ratio reservation. */
  width: number;
  /** Intrinsic height for aspect ratio reservation. */
  height: number;
  /** Responsive source variants for srcset generation. */
  responsiveVariants?: ResponsiveVariant[];
  /** Optional visible caption text. */
  caption?: string;
  /** Whether this is an LCP-critical image (above the fold). */
  priority?: boolean;
  /** Label shown in the static fallback layer when media fails. */
  fallbackLabel: string;
}

/**
 * Renders project images with reserved geometry, responsive sources,
 * lazy loading, and a static fallback layer for failure states.
 *
 * - Informative images receive proper alt text.
 * - Decorative images use alt="" and aria-hidden="true".
 * - Priority images use eager loading + high fetchPriority.
 * - Below-fold images use lazy loading.
 * - Responsive srcset selects ≤1280px intrinsic for ≤640px CSS display.
 * - On load failure: dimensions, alt text, caption, and action remain via the fallback layer.
 */
export default function ProjectMedia({
  alt,
  width,
  height,
  responsiveVariants,
  caption,
  priority = false,
  fallbackLabel,
}: ProjectMediaProps) {
  const isDecorative = alt.classification === "decorative";
  const altText = isDecorative ? "" : alt.text;

  // Default src: pick the largest responsive variant ≤1280, or first variant
  const primarySrc = responsiveVariants?.length
    ? toPublicPath(
        (responsiveVariants.find((v) => v.width <= 1280) ?? responsiveVariants[0]).path,
      )
    : undefined;

  // Sizes hint: for ≤640px display, select ≤1280px intrinsic
  const sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw";

  const figureContent = (
    <div
      className="media-frame relative"
      style={{ aspectRatio: `${width}/${height}` }}
    >
      {/* Static fallback layer — always present, visible when image fails */}
      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center",
          "surface-paper border border-[var(--border-hairline)]",
          "rounded-[var(--radius-md)]",
          "type-meta text-[var(--text-muted)] text-center p-4",
        )}
        aria-hidden="true"
      >
        {fallbackLabel}
      </div>

      {/* Image element — sits on top of fallback */}
      {primarySrc && (
        <Image
          src={primarySrc}
          alt={altText}
          width={width}
          height={height}
          sizes={sizes}
          priority={priority}
          loading={priority ? "eager" : "lazy"}
          className="relative w-full h-full object-cover rounded-[var(--radius-md)]"
          {...(isDecorative ? { "aria-hidden": true } : {})}
        />
      )}
    </div>
  );

  if (caption) {
    return (
      <figure>
        {figureContent}
        <figcaption className="type-meta-sm text-[var(--text-muted)] mt-2">
          {caption}
        </figcaption>
      </figure>
    );
  }

  return figureContent;
}

/** Strips "public/" prefix to produce a root-relative URL path. */
function toPublicPath(repositoryPath: string): string {
  if (repositoryPath.startsWith("public/")) {
    return `/${repositoryPath.slice("public/".length)}`;
  }
  // Already a URL path
  if (repositoryPath.startsWith("/")) {
    return repositoryPath;
  }
  return `/${repositoryPath}`;
}
