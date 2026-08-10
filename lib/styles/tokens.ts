/**
 * Field Notes Visual Tokens — Programmatic Access
 *
 * These match the CSS custom properties in globals.css.
 * Use when you need token values in JavaScript/TypeScript
 * (e.g., canvas drawing, dynamic styles, Three.js materials).
 */

export const TOKENS = {
  colors: {
    /** Near-black shell background */
    ink: "#121210",
    /** Warm paper reading surface */
    paper: "#F1EBDD",

    /** Copper/amber accent family */
    accentCore: "#C86B3C",
    /** Meets 4.5:1 on paper */
    accentDark: "#A35530",
    /** Meets 4.5:1 on ink */
    accentLight: "#E08B5A",

    /** Muted editorial project fields */
    projectClay: "#8B6F5C",
    projectMoss: "#5C7A5E",
    projectSlate: "#5C6B7A",

    /** Text hierarchy */
    textPrimary: "#121210",
    textSecondary: "#4A4A42",
    textMuted: "#7A7A6E",
    textInverse: "#F1EBDD",

    /** Borders */
    borderHairline: "rgba(18, 18, 16, 0.12)",
    borderRule: "rgba(18, 18, 16, 0.25)",

    /** Focus ring */
    focusRing: "#C86B3C",

    /** Error */
    error: "#B91C1C",
  },

  spacing: {
    1: "4px",
    2: "8px",
    3: "12px",
    4: "16px",
    6: "24px",
    8: "32px",
    12: "48px",
    16: "64px",
    24: "96px",
    32: "128px",
  },

  breakpoints: {
    /** Mobile → Tablet */
    sm: 768,
    /** Tablet → Desktop (vertical flow boundary) */
    md: 1024,
    /** Desktop — 12-col grid activates */
    lg: 1280,
    /** Ultra-wide */
    xl: 2560,
  },

  typography: {
    /** Display role — headings, tight leading */
    display: {
      fontFamily: "var(--font-space-grotesk), sans-serif",
      lineHeight: 1.1,
    },
    /** Prose role — body text, comfortable reading */
    prose: {
      fontFamily: "var(--font-inter), sans-serif",
      lineHeight: 1.6,
      maxWidth: "80ch",
    },
    /** Metadata role — labels, tech, dates */
    meta: {
      fontFamily: "var(--font-jetbrains-mono), monospace",
      lineHeight: 1.4,
    },
  },

  grid: {
    /** Columns at 1280px+ */
    columns: 12,
    /** Margin range at desktop */
    marginMin: "40px",
    marginMax: "64px",
    /** Gap between grid items */
    gap: "24px",
    /** Max collection columns at tablet */
    maxCollectionColumns: 2,
  },

  interaction: {
    /** Minimum touch target in CSS pixels */
    minTargetSize: 44,
    /** Focus ring thickness */
    focusRingWidth: 2,
    /** Focus ring offset from element */
    focusRingOffset: 2,
  },

  duration: {
    fast: 120,
    normal: 200,
    slow: 350,
  },

  radius: {
    sm: "4px",
    md: "8px",
    lg: "12px",
  },
} as const;

/** Type for the complete token set */
export type Tokens = typeof TOKENS;

/** Breakpoint media query helpers */
export const MEDIA = {
  /** Tablet and up */
  sm: `(min-width: ${TOKENS.breakpoints.sm}px)`,
  /** Desktop layout boundary */
  md: `(min-width: ${TOKENS.breakpoints.md}px)`,
  /** Full 12-col grid */
  lg: `(min-width: ${TOKENS.breakpoints.lg}px)`,
  /** Ultra-wide */
  xl: `(min-width: ${TOKENS.breakpoints.xl}px)`,
  /** Vertical flow only */
  belowMd: `(max-width: ${TOKENS.breakpoints.md - 1}px)`,
  /** Single column */
  mobile: `(max-width: ${TOKENS.breakpoints.sm - 1}px)`,
  /** Reduced motion preference */
  reducedMotion: "(prefers-reduced-motion: reduce)",
} as const;
