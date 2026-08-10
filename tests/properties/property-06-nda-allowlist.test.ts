// Feature: portfolio-website, Property 6: NDA projection is an allowlist

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type {
  PortfolioContent,
  ProjectRecord,
  ContentValue,
  HttpsUrl,
} from "@/lib/governance/models";
import { selectPublishedProjects, type PublicNdaProject } from "@/lib/governance/selectors";

// ---------------------------------------------------------------------------
// Arbitrary helpers
// ---------------------------------------------------------------------------

function verifiedContentValue<T>(value: fc.Arbitrary<T>): fc.Arbitrary<ContentValue<T>> {
  return value.map((v) => ({
    value: v,
    verification: "verified" as const,
    evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }],
    sensitive: false,
  }));
}

const arbNonEmptyString = fc
  .string({ minLength: 1, maxLength: 80 })
  .filter((s) => s.trim().length > 0);

const arbHttpsUrl: fc.Arbitrary<HttpsUrl> = fc
  .webUrl({ validSchemes: ["https"], withFragments: false, withQueryParameters: false })
  .map((url) => {
    try {
      const parsed = new URL(url);
      return parsed.href as HttpsUrl;
    } catch {
      return "https://example.com/" as HttpsUrl;
    }
  });

const arbSlug = fc
  .stringMatching(/^[a-z0-9]+(-[a-z0-9]+)*$/, { minLength: 2, maxLength: 30 })
  .filter((s) => s.length >= 2);

const arbProjectField = fc.constantFrom("clay" as const, "moss" as const, "slate" as const);

// ---------------------------------------------------------------------------
// NDA project arbitrary — includes random extra fields via arbitrary values
// for role, summary, overview, title, context, approach, outcomeOrStatus,
// technologies, technologyCategory, and ndaLimitation.
// ---------------------------------------------------------------------------

function arbNdaProjectRecord(index: number): fc.Arbitrary<ProjectRecord> {
  return fc.record({
    id: fc.constant(`nda-project-${index}`),
    slug: arbSlug.map((s) => `${s}-nda-${index}`),
    publicationStatus: fc.constant("published" as const),
    nda: fc.constant(true as const),
    title: fc.option(verifiedContentValue(arbNonEmptyString), { nil: undefined }),
    role: verifiedContentValue(arbNonEmptyString),
    summary: verifiedContentValue(arbNonEmptyString),
    overview: verifiedContentValue(arbNonEmptyString),
    context: fc.option(verifiedContentValue(arbNonEmptyString), { nil: undefined }),
    approach: fc.option(verifiedContentValue(arbNonEmptyString), { nil: undefined }),
    outcomeOrStatus: fc.option(verifiedContentValue(arbNonEmptyString), { nil: undefined }),
    technologies: fc
      .array(verifiedContentValue(arbNonEmptyString), { minLength: 0, maxLength: 8 })
      .map((arr) => arr as readonly ContentValue<string>[]),
    technologyCategory: fc.option(verifiedContentValue(arbNonEmptyString), { nil: undefined }),
    ndaLimitation: fc.option(verifiedContentValue(arbNonEmptyString), { nil: undefined }),
    sourceUrl: fc.option(verifiedContentValue(arbHttpsUrl), { nil: undefined }),
    liveUrl: fc.option(verifiedContentValue(arbHttpsUrl), { nil: undefined }),
    mediaAssetIds: fc.constant([] as readonly string[]),
    projectField: arbProjectField,
  });
}

function arbPortfolioContentWithNdaProjects(
  projects: fc.Arbitrary<ProjectRecord[]>,
): fc.Arbitrary<PortfolioContent> {
  return projects.map((projs) => ({
    person: {
      name: { value: "Test", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      positioning: { value: "Dev", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      biography: { value: "Bio", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      location: { value: "Earth", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      portraitAssetId: "justin-profile" as const,
      email: { value: "test@example.com", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      github: { value: "https://github.com/test" as HttpsUrl, verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      linkedin: { value: "https://linkedin.com/in/test" as HttpsUrl, verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
    },
    projects: projs,
    education: [],
    achievements: [],
    certifications: [],
    skillGroups: [],
    approvals: [],
  }));
}

// ---------------------------------------------------------------------------
// Allowed fields for NDA projects (the allowlist)
// ---------------------------------------------------------------------------

const NDA_ALLOWED_KEYS: ReadonlySet<string> = new Set([
  "id",
  "slug",
  "nda",
  "kind",
  "projectField",
  "mediaAssetIds",
  "role",
  "generalCapability",
  "technologyCategory",
  "ndaLimitation",
]);

const NDA_FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  "title",
  "summary",
  "overview",
  "technologies",
  "source",
  "live",
  "context",
  "approach",
  "outcomeOrStatus",
]);

// ---------------------------------------------------------------------------
// Property test
// ---------------------------------------------------------------------------

describe("Property 6: NDA projection is an allowlist", () => {
  it("NDA projects expose only allowlisted fields and allowed values come from source", () => {
    const arbProjects = fc
      .integer({ min: 1, max: 5 })
      .chain((count) =>
        fc.tuple(...Array.from({ length: count }, (_, i) => arbNdaProjectRecord(i))),
      )
      .map((tuple) => [...tuple]);

    const arbContent = arbPortfolioContentWithNdaProjects(arbProjects);

    fc.assert(
      fc.property(arbContent, (content) => {
        const projections = selectPublishedProjects(content, "page");

        expect(projections.length).toBe(content.projects.length);

        for (let i = 0; i < projections.length; i++) {
          const projection = projections[i];
          const source = content.projects[i];

          // All projected NDA projects must have kind "nda"
          expect(projection.kind).toBe("nda");
          expect(projection.nda).toBe(true);

          const ndaProjection = projection as PublicNdaProject;

          // 1. Only allowlisted keys may be present on the projection
          const projectionKeys = Object.keys(ndaProjection);
          for (const key of projectionKeys) {
            expect(NDA_ALLOWED_KEYS.has(key)).toBe(true);
          }

          // 2. Forbidden keys must NOT be present
          for (const forbidden of NDA_FORBIDDEN_KEYS) {
            expect(forbidden in ndaProjection).toBe(false);
          }

          // 3. Allowed values come from source (not fabricated)
          if (ndaProjection.role !== undefined) {
            expect(ndaProjection.role).toBe(source.role.value);
          }

          // generalCapability maps from source.summary (as per selector implementation)
          if (ndaProjection.generalCapability !== undefined) {
            expect(ndaProjection.generalCapability).toBe(source.summary.value);
          }

          if (ndaProjection.technologyCategory !== undefined) {
            expect(source.technologyCategory).toBeDefined();
            expect(ndaProjection.technologyCategory).toBe(source.technologyCategory!.value);
          }

          if (ndaProjection.ndaLimitation !== undefined) {
            expect(source.ndaLimitation).toBeDefined();
            expect(ndaProjection.ndaLimitation).toBe(source.ndaLimitation!.value);
          }
        }
      }),
      { numRuns: 100 },
    );
  });
});
