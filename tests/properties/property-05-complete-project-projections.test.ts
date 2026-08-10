// Feature: portfolio-website, Property 5: Published project projections are complete without fabrication

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type {
  PortfolioContent,
  ProjectRecord,
  ContentValue,
  HttpsUrl,
} from "@/lib/governance/models";
import { selectPublishedProjects } from "@/lib/governance/selectors";
import type { PublicStandardProject } from "@/lib/governance/selectors";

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

const arbNonEmptyString = fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0);

const arbHttpsUrl: fc.Arbitrary<HttpsUrl> = fc
  .webUrl({ validSchemes: ["https"], withFragments: false, withQueryParameters: false })
  .map((url) => {
    // Ensure URL round-trips through new URL().href exactly (selector requires parsed.href === value)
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

function arbPublishedNonNdaProject(index: number): fc.Arbitrary<ProjectRecord> {
  return fc.record({
    id: fc.constant(`test-project-${index}`),
    slug: arbSlug.map((s) => `${s}-${index}`),
    publicationStatus: fc.constant("published" as const),
    nda: fc.constant(false as const),
    title: verifiedContentValue(arbNonEmptyString).map((cv) => cv as ContentValue<string>),
    role: verifiedContentValue(arbNonEmptyString),
    summary: verifiedContentValue(arbNonEmptyString),
    overview: verifiedContentValue(arbNonEmptyString),
    technologies: fc
      .array(verifiedContentValue(arbNonEmptyString), { minLength: 1, maxLength: 8 })
      .map((arr) => arr as readonly ContentValue<string>[]),
    sourceUrl: fc.option(verifiedContentValue(arbHttpsUrl), { nil: undefined }),
    liveUrl: fc.option(verifiedContentValue(arbHttpsUrl), { nil: undefined }),
    mediaAssetIds: fc.constant([] as readonly string[]),
    projectField: arbProjectField,
  });
}

function arbPortfolioContentWithProjects(
  projects: fc.Arbitrary<ProjectRecord[]>,
): fc.Arbitrary<PortfolioContent> {
  return projects.map((projs) => ({
    person: {
      name: { value: "Test", verification: "verified", evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      positioning: { value: "Dev", verification: "verified", evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      biography: { value: "Bio", verification: "verified", evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      location: { value: "Earth", verification: "verified", evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      portraitAssetId: "justin-profile" as const,
      email: { value: "test@example.com", verification: "verified", evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      github: { value: "https://github.com/test" as HttpsUrl, verification: "verified", evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      linkedin: { value: "https://linkedin.com/in/test" as HttpsUrl, verification: "verified", evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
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
// Property test
// ---------------------------------------------------------------------------

describe("Property 5: Published project projections are complete without fabrication", () => {
  it("projected standard projects contain only source-verified fields without fabrication", () => {
    const arbProjects = fc
      .integer({ min: 1, max: 5 })
      .chain((count) =>
        fc.tuple(...Array.from({ length: count }, (_, i) => arbPublishedNonNdaProject(i))),
      )
      .map((tuple) => [...tuple]);

    const arbContent = arbPortfolioContentWithProjects(arbProjects);

    fc.assert(
      fc.property(arbContent, (content) => {
        const projections = selectPublishedProjects(content, "page");

        expect(projections.length).toBe(content.projects.length);

        for (let i = 0; i < projections.length; i++) {
          const projection = projections[i] as PublicStandardProject;
          const source = content.projects[i];

          // Kind must be standard for non-NDA projects
          expect(projection.kind).toBe("standard");
          expect(projection.nda).toBe(false);

          // Required fields present when source is verified
          if (source.title && source.title.verification === "verified" && source.title.evidence.length > 0) {
            expect(projection.title).toBe(source.title.value);
          }
          if (source.role.verification === "verified" && source.role.evidence.length > 0) {
            expect(projection.role).toBe(source.role.value);
          }
          if (source.summary.verification === "verified" && source.summary.evidence.length > 0) {
            expect(projection.summary).toBe(source.summary.value);
          }
          if (source.overview.verification === "verified" && source.overview.evidence.length > 0) {
            expect(projection.overview).toBe(source.overview.value);
          }

          // Source URL link availability
          if (source.sourceUrl === undefined) {
            expect(projection.source.availability).toBe("unavailable");
            expect(projection.source.href).toBeUndefined();
          } else if (
            source.sourceUrl.verification === "verified" &&
            source.sourceUrl.evidence.length > 0
          ) {
            expect(projection.source.availability).toBe("available");
            expect(projection.source.href).toBe(source.sourceUrl.value);
          }

          // Live URL link availability
          if (source.liveUrl === undefined) {
            expect(projection.live.availability).toBe("unavailable");
            expect(projection.live.href).toBeUndefined();
          } else if (
            source.liveUrl.verification === "verified" &&
            source.liveUrl.evidence.length > 0
          ) {
            expect(projection.live.availability).toBe("available");
            expect(projection.live.href).toBe(source.liveUrl.value);
          }

          // No fabrication: technology list contains exactly the source technologies
          const sourceTechValues = source.technologies
            .filter(
              (tech) => tech.verification === "verified" && tech.evidence.length > 0 && !tech.sensitive,
            )
            .map((tech) => tech.value);
          expect(projection.technologies).toEqual(sourceTechValues);
          expect(projection.technologies.length).toBe(sourceTechValues.length);

          // No fabrication: no fields in projection that don't have a corresponding source value
          // Check that title only appears if source had a title
          if (source.title === undefined) {
            expect(projection.title).toBeUndefined();
          }

          // Verify projection fields map directly to source — no extra values synthesized
          if (projection.title !== undefined) {
            expect(source.title).toBeDefined();
            expect(projection.title).toBe(source.title!.value);
          }
          if (projection.role !== undefined) {
            expect(projection.role).toBe(source.role.value);
          }
          if (projection.summary !== undefined) {
            expect(projection.summary).toBe(source.summary.value);
          }
          if (projection.overview !== undefined) {
            expect(projection.overview).toBe(source.overview.value);
          }
          if (projection.context !== undefined) {
            expect(source.context).toBeDefined();
            expect(projection.context).toBe(source.context!.value);
          }
          if (projection.approach !== undefined) {
            expect(source.approach).toBeDefined();
            expect(projection.approach).toBe(source.approach!.value);
          }
          if (projection.outcomeOrStatus !== undefined) {
            expect(source.outcomeOrStatus).toBeDefined();
            expect(projection.outcomeOrStatus).toBe(source.outcomeOrStatus!.value);
          }

          // No extra technology values fabricated (no additions beyond source)
          for (const tech of projection.technologies) {
            expect(sourceTechValues).toContain(tech);
          }
          // No removals from verified source technologies
          for (const sourceTech of sourceTechValues) {
            expect(projection.technologies).toContain(sourceTech);
          }
        }
      }),
      { numRuns: 100 },
    );
  });
});
