// Feature: portfolio-website, Property 16: Interactive target geometry meets the minimum

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";

// ---------------------------------------------------------------------------
// Model
// ---------------------------------------------------------------------------

interface InteractiveTarget {
  id: string;
  action: string; // what the target does
  width: number; // CSS pixels
  height: number; // CSS pixels
  hasEquivalentAdjacentTarget: boolean; // another target for same action nearby
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MIN_TARGET_SIZE = 44; // WCAG 2.5.8 minimum interactive target size in CSS px

// ---------------------------------------------------------------------------
// Validator
// ---------------------------------------------------------------------------

function validateTargetGeometry(targets: InteractiveTarget[]): {
  valid: boolean;
  violations: string[];
} {
  const violations: string[] = [];

  for (const target of targets) {
    const meetsMinSize =
      target.width >= MIN_TARGET_SIZE && target.height >= MIN_TARGET_SIZE;
    const hasEquivalent = target.hasEquivalentAdjacentTarget;

    if (!meetsMinSize && !hasEquivalent) {
      violations.push(
        `Target "${target.id}" (action: ${target.action}) is ${target.width}×${target.height}px ` +
          `which is below ${MIN_TARGET_SIZE}×${MIN_TARGET_SIZE}px and has no equivalent adjacent target`,
      );
    }
  }

  return { valid: violations.length === 0, violations };
}

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

const actionArb: fc.Arbitrary<string> = fc.constantFrom(
  "navigate",
  "submit",
  "toggle-menu",
  "open-modal",
  "close-dialog",
  "scroll-to-section",
  "copy-email",
  "download-resume",
  "view-project",
  "toggle-theme",
);

/** Generates a compliant target: either meets 44×44 or has an equivalent adjacent target */
const compliantTargetArb: fc.Arbitrary<InteractiveTarget> = fc.oneof(
  // Meets minimum size directly
  fc.record({
    id: fc.uuid(),
    action: actionArb,
    width: fc.integer({ min: MIN_TARGET_SIZE, max: 100 }),
    height: fc.integer({ min: MIN_TARGET_SIZE, max: 100 }),
    hasEquivalentAdjacentTarget: fc.constant(false),
  }),
  // Below minimum but has equivalent adjacent target
  fc.record({
    id: fc.uuid(),
    action: actionArb,
    width: fc.integer({ min: 10, max: 100 }),
    height: fc.integer({ min: 10, max: 100 }),
    hasEquivalentAdjacentTarget: fc.constant(true),
  }),
);

/** Generates a non-compliant target: below 44×44 AND no equivalent adjacent target */
const nonCompliantTargetArb: fc.Arbitrary<InteractiveTarget> = fc.record({
  id: fc.uuid(),
  action: actionArb,
  width: fc.integer({ min: 10, max: MIN_TARGET_SIZE - 1 }),
  height: fc.integer({ min: 10, max: MIN_TARGET_SIZE - 1 }),
  hasEquivalentAdjacentTarget: fc.constant(false),
});

/** Generates a mixed target with arbitrary sizes (may or may not be compliant) */
const arbitraryTargetArb: fc.Arbitrary<InteractiveTarget> = fc.record({
  id: fc.uuid(),
  action: actionArb,
  width: fc.integer({ min: 10, max: 100 }),
  height: fc.integer({ min: 10, max: 100 }),
  hasEquivalentAdjacentTarget: fc.boolean(),
});

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 16: Interactive target geometry meets the minimum", () => {
  it("all compliant targets pass validation (width ≥ 44 AND height ≥ 44, or has equivalent adjacent target)", () => {
    fc.assert(
      fc.property(
        fc.array(compliantTargetArb, { minLength: 1, maxLength: 20 }),
        (targets) => {
          const result = validateTargetGeometry(targets);
          expect(result.valid).toBe(true);
          expect(result.violations).toHaveLength(0);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("non-compliant targets (small without equivalent) are always flagged as violations", () => {
    fc.assert(
      fc.property(
        fc.array(nonCompliantTargetArb, { minLength: 1, maxLength: 20 }),
        (targets) => {
          const result = validateTargetGeometry(targets);
          expect(result.valid).toBe(false);
          expect(result.violations.length).toBe(targets.length);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("a single non-compliant target among compliant targets invalidates the set", () => {
    fc.assert(
      fc.property(
        fc.array(compliantTargetArb, { minLength: 0, maxLength: 15 }),
        nonCompliantTargetArb,
        (compliantTargets, badTarget) => {
          const allTargets = [...compliantTargets, badTarget];
          const result = validateTargetGeometry(allTargets);
          expect(result.valid).toBe(false);
          expect(result.violations.length).toBeGreaterThanOrEqual(1);
          // The bad target's id should appear in violations
          const violationText = result.violations.join(" ");
          expect(violationText).toContain(badTarget.id);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("targets with width < 44 but height ≥ 44 still fail without equivalent", () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.uuid(),
          action: actionArb,
          width: fc.integer({ min: 10, max: MIN_TARGET_SIZE - 1 }),
          height: fc.integer({ min: MIN_TARGET_SIZE, max: 100 }),
          hasEquivalentAdjacentTarget: fc.constant(false),
        }),
        (target) => {
          const result = validateTargetGeometry([target]);
          expect(result.valid).toBe(false);
          expect(result.violations).toHaveLength(1);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("targets with height < 44 but width ≥ 44 still fail without equivalent", () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.uuid(),
          action: actionArb,
          width: fc.integer({ min: MIN_TARGET_SIZE, max: 100 }),
          height: fc.integer({ min: 10, max: MIN_TARGET_SIZE - 1 }),
          hasEquivalentAdjacentTarget: fc.constant(false),
        }),
        (target) => {
          const result = validateTargetGeometry([target]);
          expect(result.valid).toBe(false);
          expect(result.violations).toHaveLength(1);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("hasEquivalentAdjacentTarget = true rescues any undersized target", () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.uuid(),
          action: actionArb,
          width: fc.integer({ min: 10, max: MIN_TARGET_SIZE - 1 }),
          height: fc.integer({ min: 10, max: MIN_TARGET_SIZE - 1 }),
          hasEquivalentAdjacentTarget: fc.constant(true),
        }),
        (target) => {
          const result = validateTargetGeometry([target]);
          expect(result.valid).toBe(true);
          expect(result.violations).toHaveLength(0);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("the core property holds: (width ≥ 44 && height ≥ 44) || hasEquivalentAdjacentTarget", () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryTargetArb, { minLength: 1, maxLength: 25 }),
        (targets) => {
          const result = validateTargetGeometry(targets);

          // Manually verify each target
          for (const target of targets) {
            const meetsMin =
              target.width >= MIN_TARGET_SIZE &&
              target.height >= MIN_TARGET_SIZE;
            const hasEquiv = target.hasEquivalentAdjacentTarget;
            const shouldPass = meetsMin || hasEquiv;

            if (!shouldPass) {
              // This target should appear in violations
              expect(result.violations.some((v) => v.includes(target.id))).toBe(
                true,
              );
            }
          }

          // Count expected violations
          const expectedViolations = targets.filter(
            (t) =>
              !(
                t.width >= MIN_TARGET_SIZE && t.height >= MIN_TARGET_SIZE
              ) && !t.hasEquivalentAdjacentTarget,
          );
          expect(result.violations.length).toBe(expectedViolations.length);
          expect(result.valid).toBe(expectedViolations.length === 0);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("empty target array is trivially valid", () => {
    const result = validateTargetGeometry([]);
    expect(result.valid).toBe(true);
    expect(result.violations).toHaveLength(0);
  });

  it("violation messages include target dimensions and minimum requirement", () => {
    fc.assert(
      fc.property(nonCompliantTargetArb, (target) => {
        const result = validateTargetGeometry([target]);
        expect(result.violations).toHaveLength(1);
        const msg = result.violations[0];
        expect(msg).toContain(target.id);
        expect(msg).toContain(`${target.width}×${target.height}px`);
        expect(msg).toContain(`${MIN_TARGET_SIZE}×${MIN_TARGET_SIZE}px`);
        expect(msg).toContain(target.action);
      }),
      { numRuns: 100 },
    );
  });
});
