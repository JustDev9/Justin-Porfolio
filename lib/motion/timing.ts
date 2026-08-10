/**
 * Motion timing constants for route transitions.
 *
 * These values define the enter/exit durations for page transitions.
 * Enter must be 300–700ms; exit must be ≤400ms per spec requirements.
 */

/** Route enter duration in seconds (500ms — within 300–700ms range) */
export const ROUTE_ENTER_DURATION = 0.5;

/** Route exit duration in seconds (350ms — within ≤400ms limit) */
export const ROUTE_EXIT_DURATION = 0.35;

/** Reduced-motion duration cap in seconds (≤100ms per spec) */
export const ROUTE_REDUCED_MOTION_DURATION = 0.08;

/**
 * Chapter reveal timing constants.
 *
 * Reveals happen once only on already-visible content.
 * Duration: 400–800ms range; stagger: 40–90ms in reading order.
 */

/** Chapter reveal duration in seconds (600ms — within 400–800ms range) */
export const CHAPTER_REVEAL_DURATION = 0.6;

/** Chapter reveal stagger in seconds (60ms — within 40–90ms range) */
export const CHAPTER_REVEAL_STAGGER = 0.06;

/** Maximum scale for media element reveals (≤1.02) */
export const CHAPTER_MEDIA_SCALE = 1.02;

/** Maximum parallax offset as fraction of element height (≤5%) */
export const CHAPTER_PARALLAX_PERCENT = 0.05;
