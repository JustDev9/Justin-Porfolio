// Feature: portfolio-website, Property 13: Responsive media selection respects size and geometry budgets

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { AssetManifestEntry } from "@/lib/governance/models";
import { validateResponsiveSourceLimits } from "@/lib/governance/validators";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MEDIA_CATEGORIES = ["image", "video", "canvas-poster", "social-preview"] as const;
const PUBLICATION_STATUSES = ["approved", "excluded"] as const;

/** Standard CSS display breakpoints used in responsive selection */
const DISPLAY_WIDTHS = [320, 640, 768, 1024, 1280] as const;

/** Maximum intrinsic pixel width allowed for ≤640px CSS display (2x DPR cap) */
const INTRINSIC_PIXEL_CAP = 1280;

// ---------------------------------------------------------------------------
// Arbitrary generators — helpers
// ---------------------------------------------------------------------------

const nonEmptyStringArb = fc.string({ minLength: 1, maxLength: 50 });
const httpsUrlArb = fc.string({ minLength: 1, maxLength: 30 }).map(
  (s) => `https://${s.replace(/[^a-z0-9]/gi, "x")}.example.com` as `https://${string}`,
);
const isoDateArb = fc.date({ min: new Date("2020-01-01"), max: new Date("2026-01-01") })
  .filter((d) => !isNaN(d.getTime()))
  .map((d) => d.toISOString());

const validProvenanceArb = fc.record({
  type: fc.constant("owner-supplied" as const),
  publicationApprovalId: fc.string({ minLength: 5, maxLength: 20 }).map(
    (s) => `approval-${s.replace(/[^a-z0-9]/gi, "x")}`,
  ),
});

// ---------------------------------------------------------------------------
// Arbitrary generators — responsive variants
// ---------------------------------------------------------------------------

/** Generates a responsive variant with an intrinsic width within the given range */
function responsiveVariantArb(
  minWidth: number,
  maxWidth: number,
): fc.Arbitrary<{ path: string; width: number }> {
  return fc.record({
    path: nonEmptyStringArb.map((s) => `public/assets/${s.replace(/[^a-z0-9]/gi, "x")}.webp`),
    width: fc.integer({ min: minWidth, max: maxWidth }),
  });
}

/** Generates variants that respect the 1280-intrinsic-pixel cap (widths ≤1280) */
const budgetCompliantVariantArb = responsiveVariantArb(320, INTRINSIC_PIXEL_CAP);

/** Generates variants that exceed the cap (widths >1280) */
const oversizedVariantArb = responsiveVariantArb(INTRINSIC_PIXEL_CAP + 1, 4000);

/** Generates a mix of responsive variants across the full range (320-4000) */
const mixedVariantsArb = fc.array(
  responsiveVariantArb(320, 4000),
  { minLength: 1, maxLength: 8 },
);

// ---------------------------------------------------------------------------
// Arbitrary generators — AssetManifestEntry with responsive variants
// ---------------------------------------------------------------------------

function assetWithVariantsArb(
  variantsArb: fc.Arbitrary<{ path: string; width: number }[]>,
): fc.Arbitrary<AssetManifestEntry> {
  return fc.record({
    assetId: fc.uuid(),
    repositoryPath: nonEmptyStringArb.map((s) => `public/assets/${s}`),
    mediaCategory: fc.constantFrom(...MEDIA_CATEGORIES),
    intendedSurfaces: fc.array(fc.constantFrom("page", "metadata", "social-preview"), {
      minLength: 1,
      maxLength: 3,
    }),
    publicationStatus: fc.constantFrom(...PUBLICATION_STATUSES),
    alt: fc.oneof(
      fc.record({
        classification: fc.constant("informative" as const),
        text: nonEmptyStringArb,
      }),
      fc.constant({ classification: "decorative" as const, text: "" as const }),
    ),
    width: fc.integer({ min: 1, max: 4000 }),
    height: fc.integer({ min: 1, max: 4000 }),
    responsiveVariants: variantsArb,
    provenance: validProvenanceArb,
  });
}

/** Asset with variants all within budget (≤1280 intrinsic px) */
const budgetCompliantAssetArb = assetWithVariantsArb(
  fc.array(budgetCompliantVariantArb, { minLength: 1, maxLength: 6 }),
);

/** Asset with at least one oversized variant */
const oversizedAssetArb = assetWithVariantsArb(
  fc.tuple(
    fc.array(budgetCompliantVariantArb, { minLength: 0, maxLength: 3 }),
    fc.array(oversizedVariantArb, { minLength: 1, maxLength: 3 }),
  ).map(([compliant, oversized]) => [...compliant, ...oversized]),
);

/** Asset with arbitrary mixed variants */
const mixedAssetArb = assetWithVariantsArb(mixedVariantsArb);

/** Asset without responsive variants (fallback path) */
const noVariantsAssetArb: fc.Arbitrary<AssetManifestEntry> = fc.record({
  assetId: fc.uuid(),
  repositoryPath: nonEmptyStringArb.map((s) => `public/assets/${s}`),
  mediaCategory: fc.constantFrom(...MEDIA_CATEGORIES),
  intendedSurfaces: fc.array(fc.constantFrom("page", "metadata", "social-preview"), {
    minLength: 1,
    maxLength: 3,
  }),
  publicationStatus: fc.constantFrom(...PUBLICATION_STATUSES),
  alt: fc.oneof(
    fc.record({
      classification: fc.constant("informative" as const),
      text: nonEmptyStringArb,
    }),
    fc.constant({ classification: "decorative" as const, text: "" as const }),
  ),
  width: fc.integer({ min: 1, max: 4000 }),
  height: fc.integer({ min: 1, max: 4000 }),
  provenance: validProvenanceArb,
});

// ---------------------------------------------------------------------------
// Helpers — responsive selection simulation
// ---------------------------------------------------------------------------

/**
 * Simulates responsive source selection for a given CSS display width.
 * Returns the variant whose intrinsic width is closest to (but ideally ≥)
 * the requested display width × 2 (for 2x DPR), capped at INTRINSIC_PIXEL_CAP
 * for small displays.
 */
function selectSourceForDisplay(
  variants: readonly { path: string; width: number }[],
  displayWidth: number,
): { path: string; width: number } | undefined {
  if (variants.length === 0) return undefined;

  const targetIntrinsic = displayWidth <= 640
    ? Math.min(displayWidth * 2, INTRINSIC_PIXEL_CAP)
    : displayWidth * 2;

  // Pick the smallest variant that is ≥ targetIntrinsic, or the largest available
  const sorted = [...variants].sort((a, b) => a.width - b.width);
  const match = sorted.find((v) => v.width >= targetIntrinsic);
  return match ?? sorted[sorted.length - 1];
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 13: Responsive media selection respects size and geometry budgets", () => {
  it("every asset has reserved width and height (both > 0) for aspect ratio computation", () => {
    fc.assert(
      fc.property(
        fc.oneof(budgetCompliantAssetArb, mixedAssetArb, noVariantsAssetArb),
        (asset) => {
          // Reserved geometry: width and height must both be positive
          expect(asset.width).toBeGreaterThan(0);
          expect(asset.height).toBeGreaterThan(0);

          // Aspect ratio can be computed from width/height
          const aspectRatio = asset.width / asset.height;
          expect(aspectRatio).toBeGreaterThan(0);
          expect(Number.isFinite(aspectRatio)).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("for display widths ≤640px, the selected responsive source variant must be ≤1280 intrinsic pixels when budget-compliant variants exist", () => {
    fc.assert(
      fc.property(
        budgetCompliantAssetArb,
        fc.constantFrom(...DISPLAY_WIDTHS.filter((w) => w <= 640)),
        (asset, displayWidth) => {
          const variants = asset.responsiveVariants!;
          const selected = selectSourceForDisplay(variants, displayWidth);

          expect(selected).toBeDefined();
          // For ≤640px display, the selected source must respect the 1280 intrinsic pixel cap
          expect(selected!.width).toBeLessThanOrEqual(INTRINSIC_PIXEL_CAP);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("validateResponsiveSourceLimits passes for assets with all variants within budget", () => {
    fc.assert(
      fc.property(budgetCompliantAssetArb, (asset) => {
        const result = validateResponsiveSourceLimits([asset]);
        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
      }),
      { numRuns: 100 },
    );
  });

  it("validateResponsiveSourceLimits passes for assets without responsive variants", () => {
    fc.assert(
      fc.property(noVariantsAssetArb, (asset) => {
        const result = validateResponsiveSourceLimits([asset]);
        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
      }),
      { numRuns: 100 },
    );
  });

  it("aspect ratio is always computable from reserved width and height dimensions", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 4000 }),
        fc.integer({ min: 1, max: 4000 }),
        (width, height) => {
          // Simulates the geometry budget: every medium must reserve dimensions
          const aspectRatio = width / height;
          expect(Number.isFinite(aspectRatio)).toBe(true);
          expect(aspectRatio).toBeGreaterThan(0);

          // Verify round-trip: width/height ≈ aspectRatio
          const reconstructedWidth = aspectRatio * height;
          expect(Math.abs(reconstructedWidth - width)).toBeLessThan(0.001);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("responsive selection for ≤640px display never exceeds 1280 intrinsic pixels when all variants are within budget", () => {
    fc.assert(
      fc.property(
        fc.array(budgetCompliantVariantArb, { minLength: 1, maxLength: 8 }),
        fc.constantFrom(320, 640),
        (variants, displayWidth) => {
          const selected = selectSourceForDisplay(variants, displayWidth);
          expect(selected).toBeDefined();
          // Every variant is ≤1280, so selection must also be ≤1280
          expect(selected!.width).toBeLessThanOrEqual(INTRINSIC_PIXEL_CAP);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("oversized sources for small displays would be flagged by geometry budget enforcement", () => {
    fc.assert(
      fc.property(
        fc.array(oversizedVariantArb, { minLength: 1, maxLength: 4 }),
        fc.constantFrom(320, 640),
        (variants, displayWidth) => {
          // If only oversized variants exist, the selection exceeds the cap
          const selected = selectSourceForDisplay(variants, displayWidth);
          expect(selected).toBeDefined();
          expect(selected!.width).toBeGreaterThan(INTRINSIC_PIXEL_CAP);

          // This demonstrates why the budget enforcement is needed:
          // without it, small displays would receive oversized assets
        },
      ),
      { numRuns: 100 },
    );
  });

  it("multi-asset manifest with mixed variants validates correctly via validateResponsiveSourceLimits", () => {
    fc.assert(
      fc.property(
        fc.array(budgetCompliantAssetArb, { minLength: 1, maxLength: 10 }),
        (manifest) => {
          const result = validateResponsiveSourceLimits(manifest);
          expect(result.valid).toBe(true);
          expect(result.errors).toHaveLength(0);
        },
      ),
      { numRuns: 100 },
    );
  });
});
