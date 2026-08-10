/**
 * Feature: portfolio-website, Property 4: Public content projection is fail-closed and fact-preserving
 *
 * Validates: Requirements 2.7, 2.8, 3.4, 4.3, 5.8, 12.1, 12.2, 12.3
 *
 * Generates content values with varying verification states, sensitivity flags,
 * approval states, and surfaces; asserts only verified or exact-surface-approved
 * source values survive without inferred additions.
 */
import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type {
  ContentValue,
  PublicSurface,
  PublicationApproval,
  Sha256Digest,
} from "@/lib/governance/models";
import { PUBLIC_SURFACES } from "@/lib/governance/models";
import { selectPublicValue, computeDigest } from "@/lib/governance/selectors";

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

const arbVerificationState = fc.constantFrom(
  "verified" as const,
  "unverified" as const,
  "approval-required" as const,
);

const arbSurface: fc.Arbitrary<PublicSurface> = fc.constantFrom(...PUBLIC_SURFACES);

const arbEvidenceRef = fc.record({
  source: fc.string({ minLength: 1, maxLength: 50 }),
  verifiedAt: fc.date({ min: new Date("2020-01-01"), max: new Date("2030-01-01") }).map(
    (d) => d.toISOString(),
  ),
  note: fc.option(fc.string({ minLength: 1, maxLength: 30 }), { nil: undefined }),
});

const arbContentValue: fc.Arbitrary<ContentValue<string>> = fc.record({
  value: fc.string({ minLength: 1, maxLength: 100 }),
  verification: arbVerificationState,
  evidence: fc.array(arbEvidenceRef, { minLength: 0, maxLength: 3 }),
  sensitive: fc.boolean(),
});

type ApprovalVariant =
  | "valid"
  | "revoked"
  | "expired"
  | "mismatched-digest"
  | "wrong-surface"
  | "absent";

const arbApprovalVariant: fc.Arbitrary<ApprovalVariant> = fc.constantFrom(
  "valid",
  "revoked",
  "expired",
  "mismatched-digest",
  "wrong-surface",
  "absent",
);

function buildApproval(
  contentKey: string,
  value: string,
  surface: PublicSurface,
  variant: ApprovalVariant,
  now: Date,
): PublicationApproval | null {
  if (variant === "absent") return null;

  const correctDigest: Sha256Digest = computeDigest(value);
  const approvedAt = new Date(now.getTime() - 86_400_000).toISOString(); // yesterday

  const base: PublicationApproval = {
    id: `approval-${contentKey}-${variant}`,
    contentKey,
    valueDigest: correctDigest,
    approvedSurfaces: [surface],
    approver: "test-harness",
    approvedAt,
    status: "approved",
  };

  switch (variant) {
    case "valid":
      return { ...base, expiresAt: new Date(now.getTime() + 86_400_000).toISOString() };
    case "revoked":
      return { ...base, status: "revoked" };
    case "expired":
      return {
        ...base,
        expiresAt: new Date(now.getTime() - 1000).toISOString(), // already expired
      };
    case "mismatched-digest":
      return { ...base, valueDigest: `sha256:${"0".repeat(64)}` as Sha256Digest };
    case "wrong-surface": {
      const otherSurfaces = PUBLIC_SURFACES.filter((s) => s !== surface);
      return {
        ...base,
        approvedSurfaces: otherSurfaces.length > 0 ? [otherSurfaces[0]] : [],
      };
    }
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Property Test
// ---------------------------------------------------------------------------

describe("Property 4: Public content projection is fail-closed and fact-preserving", () => {
  const now = new Date("2025-06-01T12:00:00.000Z");
  const contentKey = "test.field";

  it("only verified-with-evidence-non-sensitive values OR approval-matched values pass through unchanged", () => {
    fc.assert(
      fc.property(
        arbContentValue,
        arbSurface,
        arbApprovalVariant,
        (content, surface, approvalVariant) => {
          const approval = buildApproval(contentKey, content.value, surface, approvalVariant, now);
          const approvals: PublicationApproval[] = approval ? [approval] : [];

          const result = selectPublicValue(contentKey, content, surface, approvals, now);

          // Determine expected behavior
          const isDirectlyVerified =
            content.verification === "verified" &&
            content.evidence.length > 0 &&
            content.sensitive === false;

          const hasValidApproval = approvalVariant === "valid";

          if (isDirectlyVerified) {
            // Verified + evidence + non-sensitive: value passes through unchanged
            expect(result).toBe(content.value);
          } else if (hasValidApproval) {
            // Has valid surface-specific approval: value passes through unchanged
            expect(result).toBe(content.value);
          } else {
            // All other cases: value is excluded (fail-closed)
            expect(result).toBeUndefined();
          }

          // Fact-preserving: when a value passes through, it equals the exact source value
          if (result !== undefined) {
            expect(result).toBe(content.value);
            // No modification, no inference — strict reference equality for strings
            expect(result).toStrictEqual(content.value);
          }
        },
      ),
      {
        numRuns: 100,
        seed: 42,
        path: "",
        endOnFailure: false,
        verbose: fc.VerbosityLevel.VeryVerbose,
      },
    );
  });

  it("no additional values are synthesized that were not in the source", () => {
    fc.assert(
      fc.property(
        fc.array(arbContentValue, { minLength: 1, maxLength: 10 }),
        arbSurface,
        arbApprovalVariant,
        (contentValues, surface, approvalVariant) => {
          const sourceValues = new Set(contentValues.map((cv) => cv.value));

          const results = contentValues.map((cv, index) => {
            const key = `batch.${index}`;
            const approval = buildApproval(key, cv.value, surface, approvalVariant, now);
            const approvals: PublicationApproval[] = approval ? [approval] : [];
            return selectPublicValue(key, cv, surface, approvals, now);
          });

          // Every non-undefined result must exist in the original source set
          for (const result of results) {
            if (result !== undefined) {
              expect(sourceValues.has(result)).toBe(true);
            }
          }
        },
      ),
      {
        numRuns: 100,
        seed: 42,
        path: "",
        endOnFailure: false,
      },
    );
  });

  it("sensitive content without valid approval is always excluded regardless of verification", () => {
    fc.assert(
      fc.property(
        arbContentValue.map((cv) => ({ ...cv, sensitive: true })),
        arbSurface,
        fc.constantFrom(
          "absent" as ApprovalVariant,
          "revoked" as ApprovalVariant,
          "expired" as ApprovalVariant,
          "mismatched-digest" as ApprovalVariant,
          "wrong-surface" as ApprovalVariant,
        ),
        (content, surface, approvalVariant) => {
          const approval = buildApproval(contentKey, content.value, surface, approvalVariant, now);
          const approvals: PublicationApproval[] = approval ? [approval] : [];

          const result = selectPublicValue(contentKey, content, surface, approvals, now);

          // Sensitive content without valid approval must be excluded
          expect(result).toBeUndefined();
        },
      ),
      {
        numRuns: 100,
        seed: 42,
        path: "",
        endOnFailure: false,
      },
    );
  });

  it("unverified content without valid approval is always excluded", () => {
    fc.assert(
      fc.property(
        arbContentValue.map((cv) => ({ ...cv, verification: "unverified" as const })),
        arbSurface,
        fc.constantFrom(
          "absent" as ApprovalVariant,
          "revoked" as ApprovalVariant,
          "expired" as ApprovalVariant,
          "mismatched-digest" as ApprovalVariant,
          "wrong-surface" as ApprovalVariant,
        ),
        (content, surface, approvalVariant) => {
          const approval = buildApproval(contentKey, content.value, surface, approvalVariant, now);
          const approvals: PublicationApproval[] = approval ? [approval] : [];

          const result = selectPublicValue(contentKey, content, surface, approvals, now);

          // Unverified without valid approval: excluded
          expect(result).toBeUndefined();
        },
      ),
      {
        numRuns: 100,
        seed: 42,
        path: "",
        endOnFailure: false,
      },
    );
  });

  it("exercises all 5 public surfaces uniformly", () => {
    const surfacesHit = new Set<PublicSurface>();

    fc.assert(
      fc.property(arbContentValue, arbSurface, (content, surface) => {
        surfacesHit.add(surface);
        // Just ensure selectPublicValue doesn't throw for any surface
        const approval = buildApproval(contentKey, content.value, surface, "valid", now);
        const result = selectPublicValue(contentKey, content, surface, approval ? [approval] : [], now);
        // Result is either the value or undefined — never anything else
        expect(result === undefined || result === content.value).toBe(true);
      }),
      {
        numRuns: 100,
        seed: 42,
        path: "",
        endOnFailure: false,
      },
    );

    // All 5 surfaces should have been exercised
    expect(surfacesHit.size).toBe(PUBLIC_SURFACES.length);
  });
});
