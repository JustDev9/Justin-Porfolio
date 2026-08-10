// Feature: portfolio-website, Property 9: Sensitive values require exact-surface approval

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { ContentValue, PublicSurface, PublicationApproval } from "@/lib/governance/models";
import { selectPublicValue, computeDigest, projectSensitiveValue } from "@/lib/governance/selectors";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ALL_SURFACES: readonly PublicSurface[] = [
  "page",
  "metadata",
  "jsonld",
  "sitemap",
  "social-preview",
];

const FIXED_NOW = new Date("2025-06-01T12:00:00Z");

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

/** Generates a random non-empty string value (the "sensitive content"). */
const sensitiveStringArb = fc.string({ minLength: 1, maxLength: 200 });

/** Generates one of the 5 PublicSurface values. */
const surfaceArb: fc.Arbitrary<PublicSurface> = fc.constantFrom(...ALL_SURFACES);

/** Generates a surface that is guaranteed to be different from the given one. */
function differentSurfaceArb(surface: PublicSurface): fc.Arbitrary<PublicSurface> {
  const others = ALL_SURFACES.filter((s) => s !== surface);
  return fc.constantFrom(...others);
}

/** Creates a sensitive ContentValue wrapping the given string. */
function sensitiveContentValue(value: string): ContentValue<string> {
  return {
    value,
    verification: "approval-required",
    evidence: [{ source: "test-gen", verifiedAt: "2025-01-01T00:00:00Z" }],
    sensitive: true,
  };
}

/** Creates a valid, non-expired approval for the exact value + surface. */
function validApproval(
  value: string,
  surface: PublicSurface,
  contentKey: string = "test.key",
): PublicationApproval {
  return {
    id: `approval-valid-${Date.now()}`,
    contentKey,
    valueDigest: computeDigest(value),
    approvedSurfaces: [surface],
    approver: "test-approver",
    approvedAt: "2025-01-01T00:00:00Z",
    expiresAt: "2026-01-01T00:00:00Z",
    status: "approved",
  };
}

/** Creates an approval that is revoked. */
function revokedApproval(
  value: string,
  surface: PublicSurface,
  contentKey: string = "test.key",
): PublicationApproval {
  return {
    ...validApproval(value, surface, contentKey),
    id: `approval-revoked-${Date.now()}`,
    status: "revoked",
  };
}

/** Creates an approval that has expired. */
function expiredApproval(
  value: string,
  surface: PublicSurface,
  contentKey: string = "test.key",
): PublicationApproval {
  return {
    ...validApproval(value, surface, contentKey),
    id: `approval-expired-${Date.now()}`,
    approvedAt: "2024-01-01T00:00:00Z",
    expiresAt: "2024-06-01T00:00:00Z", // expired before FIXED_NOW
  };
}

/** Creates an approval for a different surface than the one being tested. */
function wrongSurfaceApproval(
  value: string,
  wrongSurface: PublicSurface,
  contentKey: string = "test.key",
): PublicationApproval {
  return {
    ...validApproval(value, wrongSurface, contentKey),
    id: `approval-wrong-surface-${Date.now()}`,
    approvedSurfaces: [wrongSurface],
  };
}

/** Creates an approval with a mismatched digest (hashing a different value). */
function wrongDigestApproval(
  surface: PublicSurface,
  contentKey: string = "test.key",
): PublicationApproval {
  return {
    id: `approval-wrong-digest-${Date.now()}`,
    contentKey,
    valueDigest: computeDigest("__completely_different_sentinel_value__"),
    approvedSurfaces: [surface],
    approver: "test-approver",
    approvedAt: "2025-01-01T00:00:00Z",
    expiresAt: "2026-01-01T00:00:00Z",
    status: "approved",
  };
}

type ApprovalVariation =
  | "none"
  | "valid-matching"
  | "revoked"
  | "expired"
  | "wrong-surface"
  | "wrong-digest";

const approvalVariationArb: fc.Arbitrary<ApprovalVariation> = fc.constantFrom(
  "none",
  "valid-matching",
  "revoked",
  "expired",
  "wrong-surface",
  "wrong-digest",
);

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 9: Sensitive values require exact-surface approval", () => {
  it("selectPublicValue excludes sensitive values without valid approval for the exact surface", () => {
    fc.assert(
      fc.property(
        sensitiveStringArb,
        surfaceArb,
        approvalVariationArb,
        (value, surface, variation) => {
          const contentKey = "test.sensitive.field";
          const cv = sensitiveContentValue(value);

          let approvals: PublicationApproval[];

          switch (variation) {
            case "none":
              approvals = [];
              break;
            case "valid-matching":
              approvals = [validApproval(value, surface, contentKey)];
              break;
            case "revoked":
              approvals = [revokedApproval(value, surface, contentKey)];
              break;
            case "expired":
              approvals = [expiredApproval(value, surface, contentKey)];
              break;
            case "wrong-surface": {
              const otherSurfaces = ALL_SURFACES.filter((s) => s !== surface);
              const wrongSurface = otherSurfaces[0];
              approvals = [wrongSurfaceApproval(value, wrongSurface, contentKey)];
              break;
            }
            case "wrong-digest":
              approvals = [wrongDigestApproval(surface, contentKey)];
              break;
          }

          const result = selectPublicValue(contentKey, cv, surface, approvals, FIXED_NOW);

          if (variation === "valid-matching") {
            // Value passes through exactly
            expect(result).toBe(value);
          } else {
            // Value is excluded
            expect(result).toBeUndefined();
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("projectSensitiveValue excludes sensitive values without valid approval for the exact surface", () => {
    fc.assert(
      fc.property(
        sensitiveStringArb,
        surfaceArb,
        approvalVariationArb,
        (value, surface, variation) => {
          const cv = sensitiveContentValue(value);

          let approvals: PublicationApproval[];

          switch (variation) {
            case "none":
              approvals = [];
              break;
            case "valid-matching":
              approvals = [{
                id: "approval-psv-valid",
                contentKey: "any.key",
                valueDigest: computeDigest(value),
                approvedSurfaces: [surface],
                approver: "test-approver",
                approvedAt: "2025-01-01T00:00:00Z",
                expiresAt: "2026-01-01T00:00:00Z",
                status: "approved",
              }];
              break;
            case "revoked":
              approvals = [{
                id: "approval-psv-revoked",
                contentKey: "any.key",
                valueDigest: computeDigest(value),
                approvedSurfaces: [surface],
                approver: "test-approver",
                approvedAt: "2025-01-01T00:00:00Z",
                expiresAt: "2026-01-01T00:00:00Z",
                status: "revoked",
              }];
              break;
            case "expired":
              approvals = [{
                id: "approval-psv-expired",
                contentKey: "any.key",
                valueDigest: computeDigest(value),
                approvedSurfaces: [surface],
                approver: "test-approver",
                approvedAt: "2024-01-01T00:00:00Z",
                expiresAt: "2024-06-01T00:00:00Z",
                status: "approved",
              }];
              break;
            case "wrong-surface": {
              const otherSurfaces = ALL_SURFACES.filter((s) => s !== surface);
              const wrongSurface = otherSurfaces[0];
              approvals = [{
                id: "approval-psv-wrong-surface",
                contentKey: "any.key",
                valueDigest: computeDigest(value),
                approvedSurfaces: [wrongSurface],
                approver: "test-approver",
                approvedAt: "2025-01-01T00:00:00Z",
                expiresAt: "2026-01-01T00:00:00Z",
                status: "approved",
              }];
              break;
            }
            case "wrong-digest":
              approvals = [{
                id: "approval-psv-wrong-digest",
                contentKey: "any.key",
                valueDigest: computeDigest("__different_value_sentinel__"),
                approvedSurfaces: [surface],
                approver: "test-approver",
                approvedAt: "2025-01-01T00:00:00Z",
                expiresAt: "2026-01-01T00:00:00Z",
                status: "approved",
              }];
              break;
          }

          const result = projectSensitiveValue(cv, surface, approvals, FIXED_NOW);

          if (variation === "valid-matching") {
            // Value passes through exactly — byte-identical
            expect(result).toBe(value);
          } else {
            // Value is excluded
            expect(result).toBeNull();
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("approved value passes through byte-identical (not a copy or mutation)", () => {
    fc.assert(
      fc.property(sensitiveStringArb, surfaceArb, (value, surface) => {
        const contentKey = "test.byte-identity";
        const cv = sensitiveContentValue(value);
        const approvals = [validApproval(value, surface, contentKey)];

        const result = selectPublicValue(contentKey, cv, surface, approvals, FIXED_NOW);

        // Strict reference equality — the exact source value passes through
        expect(result).toBe(cv.value);
      }),
      { numRuns: 100 },
    );
  });

  it("approval for one surface does not grant access to any other surface", () => {
    fc.assert(
      fc.property(sensitiveStringArb, surfaceArb, (value, approvedSurface) => {
        const contentKey = "test.cross-surface";
        const cv = sensitiveContentValue(value);
        const approvals = [validApproval(value, approvedSurface, contentKey)];

        // Check every other surface is excluded
        for (const otherSurface of ALL_SURFACES) {
          if (otherSurface === approvedSurface) continue;
          const result = selectPublicValue(contentKey, cv, otherSurface, approvals, FIXED_NOW);
          expect(result).toBeUndefined();
        }
      }),
      { numRuns: 100 },
    );
  });

  it("revoked approvals never grant access regardless of surface", () => {
    fc.assert(
      fc.property(sensitiveStringArb, surfaceArb, (value, surface) => {
        const contentKey = "test.revoked";
        const cv = sensitiveContentValue(value);
        const approvals = [revokedApproval(value, surface, contentKey)];

        const result = selectPublicValue(contentKey, cv, surface, approvals, FIXED_NOW);
        expect(result).toBeUndefined();
      }),
      { numRuns: 100 },
    );
  });

  it("expired approvals never grant access regardless of surface", () => {
    fc.assert(
      fc.property(sensitiveStringArb, surfaceArb, (value, surface) => {
        const contentKey = "test.expired";
        const cv = sensitiveContentValue(value);
        const approvals = [expiredApproval(value, surface, contentKey)];

        const result = selectPublicValue(contentKey, cv, surface, approvals, FIXED_NOW);
        expect(result).toBeUndefined();
      }),
      { numRuns: 100 },
    );
  });

  it("digest mismatch excludes the value even when surface matches", () => {
    fc.assert(
      fc.property(sensitiveStringArb, surfaceArb, (value, surface) => {
        const contentKey = "test.digest-mismatch";
        const cv = sensitiveContentValue(value);
        const approvals = [wrongDigestApproval(surface, contentKey)];

        const result = selectPublicValue(contentKey, cv, surface, approvals, FIXED_NOW);
        expect(result).toBeUndefined();
      }),
      { numRuns: 100 },
    );
  });
});
