/**
 * Shared animation configuration constants and presets
 * for GSAP and Framer Motion throughout the portfolio.
 */

// ─── Timing Constants ────────────────────────────────────────────────────────

/** Duration for section content reveal (fade-in + slide-up) */
export const SECTION_REVEAL_DURATION = 0.6; // 600ms (within 500-700ms range)

/** Duration for heading text reveal animations */
export const HEADING_REVEAL_DURATION = 0.8; // 800ms

/** Stagger delay between items in a group (cards, badges, etc.) */
export const STAGGER_DELAY = 0.1; // 100ms (within 80-100ms range)

/** Stagger delay for text word/letter reveals */
export const TEXT_STAGGER_DELAY = 0.08; // 80ms

/** Duration for card entrance animations */
export const CARD_ENTRANCE_DURATION = 0.4; // 400ms

/** Duration for hover/interaction transitions */
export const INTERACTION_DURATION = 0.2; // 200ms

/** Loading screen total duration */
export const LOADING_DURATION = 2.5; // 2.5s

/** ID card swing animation duration */
export const SWING_DURATION = 2; // 2s

/** Theme toggle animation duration */
export const THEME_TOGGLE_DURATION = 0.3; // 300ms

// ─── Easing Curves ───────────────────────────────────────────────────────────

/** Smooth ease-out for entrances */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Smooth ease-in-out for transitions */
export const EASE_IN_OUT = [0.42, 0, 0.58, 1] as const;

/** Spring-like ease for bouncy interactions */
export const EASE_SPRING = [0.34, 1.56, 0.64, 1] as const;

/** GSAP easing string equivalents */
export const GSAP_EASE = {
  reveal: "power3.out",
  smooth: "power2.inOut",
  bounce: "back.out(1.7)",
  elastic: "elastic.out(1, 0.3)",
} as const;

// ─── Framer Motion Variants ──────────────────────────────────────────────────

/** Fade in from transparent */
export const fadeIn = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: SECTION_REVEAL_DURATION, ease: EASE_OUT },
} as const;

/** Slide up with fade */
export const slideUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: SECTION_REVEAL_DURATION, ease: EASE_OUT },
} as const;

/** Slide down with fade */
export const slideDown = {
  initial: { opacity: 0, y: -20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: SECTION_REVEAL_DURATION, ease: EASE_OUT },
} as const;

/** Scale up with fade (for badges, skills) */
export const scaleIn = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: CARD_ENTRANCE_DURATION, ease: EASE_OUT },
} as const;

/** Pop in with slight rotation (for skill badges) */
export const popIn = {
  initial: { opacity: 0, scale: 0.6, rotate: -10 },
  animate: { opacity: 1, scale: 1, rotate: 0 },
  transition: { duration: 0.3, ease: EASE_SPRING },
} as const;

// ─── Stagger Container Variants ──────────────────────────────────────────────

/** Parent container variant for staggered children */
export const staggerContainer = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: STAGGER_DELAY,
      delayChildren: 0.1,
    },
  },
} as const;

/** Stagger container with text-specific timing */
export const textStaggerContainer = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: TEXT_STAGGER_DELAY,
      delayChildren: 0.05,
    },
  },
} as const;

// ─── GSAP ScrollTrigger Defaults ─────────────────────────────────────────────

/** Default ScrollTrigger configuration for section reveals */
export const scrollTriggerDefaults = {
  start: "top 75%", // Trigger when 25% enters viewport (top of element at 75% of viewport)
  end: "bottom 25%",
  toggleActions: "play none none none",
} as const;

/** ScrollTrigger config for the ID card pin + scroll behavior */
export const idCardScrollTrigger = {
  start: "top top",
  end: "+=50%",
  scrub: 1,
  pin: true,
} as const;

// ─── Reduced Motion Helpers ──────────────────────────────────────────────────

/**
 * Returns animation config respecting prefers-reduced-motion.
 * When reduced motion is preferred, returns instant/no-animation values.
 */
export function getReducedMotionConfig(prefersReduced: boolean) {
  if (prefersReduced) {
    return {
      duration: 0,
      stagger: 0,
      ease: "none",
    };
  }
  return {
    duration: SECTION_REVEAL_DURATION,
    stagger: STAGGER_DELAY,
    ease: GSAP_EASE.reveal,
  };
}
