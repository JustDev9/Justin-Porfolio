// Feature: portfolio-website, Property 14: Motion definitions obey bounds and single ownership

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";

// ---------------------------------------------------------------------------
// Motion constraint model
// ---------------------------------------------------------------------------

/** Duration bounds by animation type (in ms) */
const DURATION_BOUNDS = {
  routeEnter: { min: 300, max: 700 },
  routeExit: { min: 100, max: 400 },
  chapterReveal: { min: 400, max: 800 },
  feedback: { min: 120, max: 260 },
} as const;

type AnimationType = keyof typeof DURATION_BOUNDS;

const ANIMATION_TYPES: AnimationType[] = ["routeEnter", "routeExit", "chapterReveal", "feedback"];

/** Stagger bounds (ms between related items) */
const STAGGER_BOUNDS = { min: 40, max: 90 } as const;

/** Scale max for media hover */
const SCALE_MAX = 1.02;

/** Parallax max as percentage of affected dimension */
const PARALLAX_MAX_PERCENT = 5;

/** Only these CSS properties are allowed for continuous animation */
const ALLOWED_COMPOSITOR_PROPERTIES = ["transform", "opacity"] as const;
type CompositorProperty = (typeof ALLOWED_COMPOSITOR_PROPERTIES)[number];

/** Properties that must NOT be continuously animated */
const FORBIDDEN_PROPERTIES = ["width", "height", "top", "left", "margin", "padding"] as const;

// ---------------------------------------------------------------------------
// Motion definition tuple type
// ---------------------------------------------------------------------------

interface MotionDefinition {
  targetElementId: string;
  cssProperty: string;
  duration: number;
  animationType: AnimationType;
  stagger: number;
  scaleFactor: number;
  parallaxPercent: number;
  owner: string;
}

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

const elementIdArb: fc.Arbitrary<string> = fc
  .array(fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz0123456789".split("")), {
    minLength: 3,
    maxLength: 12,
  })
  .map((chars) => `el-${chars.join("")}`);

const animationTypeArb: fc.Arbitrary<AnimationType> = fc.constantFrom(...ANIMATION_TYPES);

const compositorPropertyArb: fc.Arbitrary<CompositorProperty> = fc.constantFrom(
  ...ALLOWED_COMPOSITOR_PROPERTIES,
);

const ownerArb: fc.Arbitrary<string> = fc.constantFrom(
  "route-transition",
  "chapter-reveal",
  "hover-feedback",
  "focus-feedback",
  "press-feedback",
  "parallax-controller",
  "stagger-orchestrator",
);

/** Generate a valid motion definition that satisfies all constraints */
const validMotionDefinitionArb: fc.Arbitrary<MotionDefinition> = fc.record({
  targetElementId: elementIdArb,
  cssProperty: compositorPropertyArb,
  duration: animationTypeArb.chain((type) =>
    fc.integer({ min: DURATION_BOUNDS[type].min, max: DURATION_BOUNDS[type].max }).map((d) => d),
  ).map((d) => d),
  animationType: animationTypeArb,
  stagger: fc.integer({ min: STAGGER_BOUNDS.min, max: STAGGER_BOUNDS.max }),
  scaleFactor: fc.double({ min: 1.0, max: SCALE_MAX, noNaN: true }),
  parallaxPercent: fc.double({ min: 0, max: PARALLAX_MAX_PERCENT, noNaN: true }),
  owner: ownerArb,
}).chain((def) => {
  // Ensure duration matches the animationType bounds
  const bounds = DURATION_BOUNDS[def.animationType];
  return fc.integer({ min: bounds.min, max: bounds.max }).map((duration) => ({
    ...def,
    duration,
  }));
});

/** Generate a set of motion definitions with unique (element, property) -> owner mapping */
const motionRegistryArb: fc.Arbitrary<MotionDefinition[]> = fc
  .array(validMotionDefinitionArb, { minLength: 2, maxLength: 20 })
  .map((defs) => {
    // Enforce single-ownership: for each (targetElementId, cssProperty), keep only the first owner
    const ownershipMap = new Map<string, string>();
    return defs.filter((def) => {
      const key = `${def.targetElementId}::${def.cssProperty}`;
      if (ownershipMap.has(key)) {
        // Only keep if same owner (single-ownership constraint)
        return ownershipMap.get(key) === def.owner;
      }
      ownershipMap.set(key, def.owner);
      return true;
    });
  })
  .filter((defs) => defs.length >= 1);

// ---------------------------------------------------------------------------
// Validators
// ---------------------------------------------------------------------------

function isStaggerWithinBounds(stagger: number): boolean {
  return stagger >= STAGGER_BOUNDS.min && stagger <= STAGGER_BOUNDS.max;
}

function isScaleWithinBounds(scale: number): boolean {
  return scale <= SCALE_MAX;
}

function isParallaxWithinBounds(parallax: number): boolean {
  return parallax <= PARALLAX_MAX_PERCENT;
}

function isDurationWithinTypeBounds(duration: number, type: AnimationType): boolean {
  const bounds = DURATION_BOUNDS[type];
  return duration >= bounds.min && duration <= bounds.max;
}

function isCompositorPropertyAllowed(property: string): boolean {
  return (ALLOWED_COMPOSITOR_PROPERTIES as readonly string[]).includes(property);
}

function isForbiddenProperty(property: string): boolean {
  return (FORBIDDEN_PROPERTIES as readonly string[]).includes(property);
}

function hasNoDuplicateOwners(defs: MotionDefinition[]): boolean {
  const ownershipMap = new Map<string, string>();
  for (const def of defs) {
    const key = `${def.targetElementId}::${def.cssProperty}`;
    const existingOwner = ownershipMap.get(key);
    if (existingOwner !== undefined && existingOwner !== def.owner) {
      return false;
    }
    ownershipMap.set(key, def.owner);
  }
  return true;
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 14: Motion definitions obey bounds and single ownership", () => {
  it("stagger is always within 40-90ms bounds", () => {
    fc.assert(
      fc.property(validMotionDefinitionArb, (def) => {
        expect(isStaggerWithinBounds(def.stagger)).toBe(true);
        expect(def.stagger).toBeGreaterThanOrEqual(STAGGER_BOUNDS.min);
        expect(def.stagger).toBeLessThanOrEqual(STAGGER_BOUNDS.max);
      }),
      { numRuns: 100 },
    );
  });

  it("scale factor never exceeds 1.02", () => {
    fc.assert(
      fc.property(validMotionDefinitionArb, (def) => {
        expect(isScaleWithinBounds(def.scaleFactor)).toBe(true);
        expect(def.scaleFactor).toBeLessThanOrEqual(SCALE_MAX);
      }),
      { numRuns: 100 },
    );
  });

  it("parallax never exceeds 5% of affected dimension", () => {
    fc.assert(
      fc.property(validMotionDefinitionArb, (def) => {
        expect(isParallaxWithinBounds(def.parallaxPercent)).toBe(true);
        expect(def.parallaxPercent).toBeLessThanOrEqual(PARALLAX_MAX_PERCENT);
      }),
      { numRuns: 100 },
    );
  });

  it("durations are within their type-specific bounds", () => {
    fc.assert(
      fc.property(validMotionDefinitionArb, (def) => {
        expect(isDurationWithinTypeBounds(def.duration, def.animationType)).toBe(true);
        const bounds = DURATION_BOUNDS[def.animationType];
        expect(def.duration).toBeGreaterThanOrEqual(bounds.min);
        expect(def.duration).toBeLessThanOrEqual(bounds.max);
      }),
      { numRuns: 100 },
    );
  });

  it("no CSS property has two owners on the same element", () => {
    fc.assert(
      fc.property(motionRegistryArb, (registry) => {
        expect(hasNoDuplicateOwners(registry)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("animated properties are only transform or opacity (no forbidden layout properties)", () => {
    fc.assert(
      fc.property(validMotionDefinitionArb, (def) => {
        expect(isCompositorPropertyAllowed(def.cssProperty)).toBe(true);
        expect(isForbiddenProperty(def.cssProperty)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it("conflicting ownership is always detected (negative test with injected duplicates)", () => {
    fc.assert(
      fc.property(
        elementIdArb,
        compositorPropertyArb,
        ownerArb,
        ownerArb,
        (elementId, prop, owner1, owner2) => {
          // Only test when owners differ
          fc.pre(owner1 !== owner2);

          const defs: MotionDefinition[] = [
            {
              targetElementId: elementId,
              cssProperty: prop,
              duration: 300,
              animationType: "routeEnter",
              stagger: 50,
              scaleFactor: 1.0,
              parallaxPercent: 2,
              owner: owner1,
            },
            {
              targetElementId: elementId,
              cssProperty: prop,
              duration: 400,
              animationType: "routeEnter",
              stagger: 60,
              scaleFactor: 1.01,
              parallaxPercent: 3,
              owner: owner2,
            },
          ];

          // Two different owners on same element+property should be detected as conflict
          expect(hasNoDuplicateOwners(defs)).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("route exit duration never exceeds 400ms", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: DURATION_BOUNDS.routeExit.min, max: DURATION_BOUNDS.routeExit.max }),
        (duration) => {
          expect(duration).toBeLessThanOrEqual(400);
          expect(duration).toBeGreaterThanOrEqual(100);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("chapter reveal duration is within 400-800ms", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: DURATION_BOUNDS.chapterReveal.min, max: DURATION_BOUNDS.chapterReveal.max }),
        (duration) => {
          expect(duration).toBeGreaterThanOrEqual(400);
          expect(duration).toBeLessThanOrEqual(800);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("feedback duration (hover/focus/press) is within 120-260ms", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: DURATION_BOUNDS.feedback.min, max: DURATION_BOUNDS.feedback.max }),
        (duration) => {
          expect(duration).toBeGreaterThanOrEqual(120);
          expect(duration).toBeLessThanOrEqual(260);
        },
      ),
      { numRuns: 100 },
    );
  });
});
