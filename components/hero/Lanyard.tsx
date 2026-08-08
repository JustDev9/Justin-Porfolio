"use client";

import { cn } from "@/lib/utils";

interface LanyardProps {
  color?: string; // defaults to accent color
  clipStyle?: "metal" | "plastic"; // defaults to 'metal'
}

/**
 * Lanyard — purely decorative SVG ribbon connecting the top of the
 * viewport to the ID card. Renders a catenary-style curve with a
 * gradient stroke and a metallic/plastic clip at the top.
 */
export default function Lanyard({
  color,
  clipStyle = "metal",
}: LanyardProps) {
  // Default accent indigo when no color prop is given
  const strapColor = color ?? "#6366f1";
  const strapColorLight = color ?? "#818cf8";

  // Clip gradient colors based on style
  const clipGradient =
    clipStyle === "metal"
      ? { start: "#d1d5db", mid: "#f9fafb", end: "#9ca3af" }
      : { start: "#a5b4fc", mid: "#c7d2fe", end: "#6366f1" };

  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute left-1/2 top-0 -translate-x-1/2",
        "h-[140px] w-[60px]"
      )}
      viewBox="0 0 60 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMin meet"
    >
      <defs>
        {/* Gradient for the strap ribbon */}
        <linearGradient id="lanyard-strap-gradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strapColorLight} />
          <stop offset="50%" stopColor={strapColor} />
          <stop offset="100%" stopColor={strapColorLight} />
        </linearGradient>

        {/* Metallic/plastic clip gradient */}
        <linearGradient id="lanyard-clip-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={clipGradient.start} />
          <stop offset="50%" stopColor={clipGradient.mid} />
          <stop offset="100%" stopColor={clipGradient.end} />
        </linearGradient>
      </defs>

      {/* Clip at the top — small metallic/plastic circle */}
      <ellipse
        cx="30"
        cy="10"
        rx="8"
        ry="8"
        fill="url(#lanyard-clip-gradient)"
        stroke={clipGradient.end}
        strokeWidth="1.5"
      />
      {/* Inner hole of clip */}
      <ellipse
        cx="30"
        cy="10"
        rx="3.5"
        ry="3.5"
        fill="var(--color-background, #0f172a)"
      />

      {/* Strap — catenary curve from clip to bottom card attachment */}
      <path
        d="M 30 18 C 24 50, 22 80, 30 130 C 38 80, 36 50, 30 18"
        fill="url(#lanyard-strap-gradient)"
        opacity="0.95"
      />

      {/* Center stroke line for depth/ribbon realism */}
      <path
        d="M 30 18 Q 26 70 30 130"
        stroke="url(#lanyard-strap-gradient)"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />

      {/* Subtle highlight stroke for ribbon sheen */}
      <path
        d="M 30 20 Q 27 70 30 128"
        stroke={strapColorLight}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.3"
      />
    </svg>
  );
}
