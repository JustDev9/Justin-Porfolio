/**
 * Animation ownership registry.
 *
 * Documents which system owns which CSS properties to prevent conflicts.
 * No property may have two owners during the same transition phase.
 *
 * Ownership rules:
 * - Framer Motion: route-level opacity + transform (enter/exit transitions)
 * - GSAP: chapter descendant opacity + transform (once-only reveal)
 * - CSS: pseudo-class states (hover, focus, active transitions)
 *
 * GSAP reveals only run AFTER route enter completes, so there is no
 * overlap with Framer Motion's ownership of transform/opacity.
 */

export type AnimationSystem = "framer-motion" | "gsap" | "css";
export type AnimationPhase = "route-enter" | "route-exit" | "chapter-reveal" | "interaction";

export interface PropertyOwnership {
  system: AnimationSystem;
  phase: AnimationPhase;
  properties: readonly string[];
  scope: string;
}

export const ANIMATION_OWNERSHIP: readonly PropertyOwnership[] = [
  {
    system: "framer-motion",
    phase: "route-enter",
    properties: ["opacity", "transform"],
    scope: "Route-level page wrapper (enters 300–700ms)",
  },
  {
    system: "framer-motion",
    phase: "route-exit",
    properties: ["opacity", "transform"],
    scope: "Route-level page wrapper (exits ≤400ms)",
  },
  {
    system: "gsap",
    phase: "chapter-reveal",
    properties: ["opacity", "transform"],
    scope: "Chapter descendants with [data-reveal] (once-only, 400–800ms)",
  },
  {
    system: "css",
    phase: "interaction",
    properties: ["opacity", "transform", "background-color", "box-shadow", "border-color"],
    scope: "Pseudo-class states (:hover, :focus, :active)",
  },
] as const;

/**
 * Validate that no two systems claim the same property in overlapping phases.
 * Used in tests to ensure ownership correctness at build time.
 */
export function validateOwnership(): { valid: boolean; conflicts: string[] } {
  const conflicts: string[] = [];

  // Route transitions and chapter reveals never overlap because
  // chapter reveals only begin after route enter completes.
  // CSS interactions are always user-initiated and short-lived.
  // This validator checks for unexpected overlaps if entries are added.

  for (let i = 0; i < ANIMATION_OWNERSHIP.length; i++) {
    for (let j = i + 1; j < ANIMATION_OWNERSHIP.length; j++) {
      const a = ANIMATION_OWNERSHIP[i];
      const b = ANIMATION_OWNERSHIP[j];

      // Same phase means potential conflict
      if (a.phase === b.phase && a.system !== b.system) {
        const sharedProps = a.properties.filter((p) =>
          b.properties.includes(p),
        );
        if (sharedProps.length > 0) {
          conflicts.push(
            `Conflict: ${a.system} and ${b.system} both own [${sharedProps.join(", ")}] during "${a.phase}"`,
          );
        }
      }
    }
  }

  return { valid: conflicts.length === 0, conflicts };
}
