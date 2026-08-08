"use client";

import { cn } from "@/lib/utils";
import { PlaceholderImage } from "@/components/ui/PlaceholderImage";

export interface IDCardContentProps {
  name: string;
  title: string;
  imageSrc?: string;
  imageAlt: string;
}

/**
 * IDCardContent — inner content of the hanging ID card badge.
 * Displays photo, name, title, divider, and decorative barcode.
 *
 * Validates: Requirements 1.1, 1.2, 1.3, 1.6, 9.2
 */
export function IDCardContent({
  name,
  title,
  imageSrc,
  imageAlt,
}: IDCardContentProps) {
  // Clamp imageAlt to 1-150 characters
  const safeAlt = imageAlt.slice(0, 150) || "Profile photo";

  return (
    <div className={cn("flex flex-col items-center px-6 py-8")}>
      {/* Photo area — minimum 150x150px per requirement 1.3 */}
      <div className="ring-2 ring-accent rounded-full">
        <PlaceholderImage
          src={imageSrc}
          alt={safeAlt}
          variant="circle"
          size={150}
        />
      </div>

      {/* Name */}
      <h2
        className={cn(
          "mt-4 text-2xl font-bold font-heading text-text-primary",
          "dark:text-text-primary"
        )}
      >
        {name}
      </h2>

      {/* Title / Tagline */}
      <p
        className={cn(
          "mt-1 text-sm text-text-secondary text-center",
          "dark:text-text-secondary"
        )}
      >
        {title}
      </p>

      {/* Divider */}
      <div className="w-16 h-px bg-border mx-auto mt-4" />

      {/* Decorative barcode */}
      <svg
        aria-hidden="true"
        className="mt-4"
        width="120"
        height="32"
        viewBox="0 0 120 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="4" y="2" width="2" height="28" className="fill-accent-subtle" />
        <rect x="10" y="2" width="4" height="28" className="fill-accent-subtle" />
        <rect x="18" y="2" width="1" height="28" className="fill-accent-subtle" />
        <rect x="22" y="2" width="3" height="28" className="fill-accent-subtle" />
        <rect x="28" y="2" width="2" height="28" className="fill-accent-subtle" />
        <rect x="34" y="2" width="5" height="28" className="fill-accent-subtle" />
        <rect x="42" y="2" width="1" height="28" className="fill-accent-subtle" />
        <rect x="46" y="2" width="3" height="28" className="fill-accent-subtle" />
        <rect x="52" y="2" width="2" height="28" className="fill-accent-subtle" />
        <rect x="58" y="2" width="4" height="28" className="fill-accent-subtle" />
        <rect x="66" y="2" width="1" height="28" className="fill-accent-subtle" />
        <rect x="70" y="2" width="3" height="28" className="fill-accent-subtle" />
        <rect x="76" y="2" width="2" height="28" className="fill-accent-subtle" />
        <rect x="82" y="2" width="5" height="28" className="fill-accent-subtle" />
        <rect x="90" y="2" width="2" height="28" className="fill-accent-subtle" />
        <rect x="96" y="2" width="3" height="28" className="fill-accent-subtle" />
        <rect x="102" y="2" width="1" height="28" className="fill-accent-subtle" />
        <rect x="108" y="2" width="4" height="28" className="fill-accent-subtle" />
        <rect x="115" y="2" width="2" height="28" className="fill-accent-subtle" />
      </svg>
    </div>
  );
}
