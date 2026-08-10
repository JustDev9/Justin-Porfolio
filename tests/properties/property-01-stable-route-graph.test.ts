// Feature: portfolio-website, Property 1: Published content produces one stable route graph

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { PortfolioContent, ProjectRecord, ContentValue } from "@/lib/governance/models";
import { buildPublicRouteGraph } from "@/lib/governance/selectors";

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

/** Generates a valid slug: lowercase alphanumeric segments separated by hyphens. */
const slugArb = fc.stringMatching(/^[a-z0-9]+(-[a-z0-9]+)*$/, { minLength: 3, maxLength: 30 });

/** Generates an array of unique slugs (unique after NFKD normalization + case fold). */
function uniqueSlugsArb(minLength: number, maxLength: number): fc.Arbitrary<string[]> {
  return fc
    .uniqueArray(slugArb, {
      minLength,
      maxLength,
      comparator: (a, b) =>
        a.normalize("NFKD").toLowerCase() === b.normalize("NFKD").toLowerCase(),
    });
}

/** Minimal verified ContentValue factory. */
function verifiedValue<T>(value: T): ContentValue<T> {
  return {
    value,
    verification: "verified",
    evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }],
    sensitive: false,
  };
}

/** Generates a valid ProjectRecord. */
function projectRecordArb(
  slug: string,
  publicationStatus: "published" | "unpublished",
): fc.Arbitrary<ProjectRecord> {
  return fc.record({
    id: fc.constant(slug),
    slug: fc.constant(slug),
    publicationStatus: fc.constant(publicationStatus),
    nda: fc.constant(false as const),
    title: fc.constant(verifiedValue(`Project ${slug}`)),
    role: fc.constant(verifiedValue("Developer")),
    summary: fc.constant(verifiedValue("A test project.")),
    overview: fc.constant(verifiedValue("Overview text.")),
    technologies: fc.constant([verifiedValue("TypeScript")] as readonly ContentValue<string>[]),
    mediaAssetIds: fc.constant([] as readonly string[]),
    projectField: fc.constantFrom("clay" as const, "moss" as const, "slate" as const),
  });
}

/** Generates a full valid PortfolioContent with 1-5 published and 0-3 unpublished projects. */
const portfolioContentArb: fc.Arbitrary<PortfolioContent> = fc
  .tuple(
    uniqueSlugsArb(1, 5),
    uniqueSlugsArb(0, 3),
  )
  // Ensure published and unpublished slugs don't overlap
  .filter(([published, unpublished]) => {
    const allNormalized = [...published, ...unpublished].map((s) =>
      s.normalize("NFKD").toLowerCase(),
    );
    return new Set(allNormalized).size === allNormalized.length;
  })
  .chain(([publishedSlugs, unpublishedSlugs]) => {
    const publishedArbs = publishedSlugs.map((slug) => projectRecordArb(slug, "published"));
    const unpublishedArbs = unpublishedSlugs.map((slug) => projectRecordArb(slug, "unpublished"));
    const allProjectsArb =
      publishedArbs.length + unpublishedArbs.length > 0
        ? fc.tuple(...publishedArbs, ...unpublishedArbs)
        : fc.constant([] as ProjectRecord[]);

    return allProjectsArb.map((projects) => ({
      person: {
        name: verifiedValue("Justin"),
        positioning: verifiedValue("Developer"),
        biography: verifiedValue("Bio text."),
        location: verifiedValue("Singapore"),
        portraitAssetId: "justin-profile" as const,
        email: verifiedValue("test@example.com"),
        github: verifiedValue("https://github.com/test" as const),
        linkedin: verifiedValue("https://linkedin.com/in/test" as const),
      },
      projects: projects as unknown as readonly ProjectRecord[],
      education: [],
      achievements: [],
      certifications: [],
      skillGroups: [],
      approvals: [],
    }));
  });

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 1: Published content produces one stable route graph", () => {
  it("route graph always contains the four top-level routes", () => {
    fc.assert(
      fc.property(portfolioContentArb, (content) => {
        const graph = buildPublicRouteGraph(content);
        expect(graph.topLevelRoutes).toEqual(["/", "/work", "/about", "/contact"]);
      }),
      { numRuns: 100 },
    );
  });

  it("case study routes are exactly /work/{slug} for each published project", () => {
    fc.assert(
      fc.property(portfolioContentArb, (content) => {
        const graph = buildPublicRouteGraph(content);
        const publishedSlugs = content.projects
          .filter((p) => p.publicationStatus === "published")
          .map((p) => p.slug);

        // Case study routes match published slugs exactly
        const expectedRoutes = publishedSlugs.map((slug) => `/work/${slug}`);
        expect(graph.caseStudyRoutes).toEqual(expectedRoutes);

        // projectSlugs matches published slugs
        expect(graph.projectSlugs).toEqual(publishedSlugs);

        // paths is the union of top-level + case study
        expect(graph.paths).toEqual(["/", "/work", "/about", "/contact", ...expectedRoutes]);
      }),
      { numRuns: 100 },
    );
  });

  it("all slugs are unique after Unicode NFKD normalization and case folding", () => {
    fc.assert(
      fc.property(portfolioContentArb, (content) => {
        const graph = buildPublicRouteGraph(content);
        const normalizedSlugs = graph.projectSlugs.map((slug) =>
          slug.normalize("NFKD").toLowerCase(),
        );
        const uniqueSet = new Set(normalizedSlugs);
        expect(uniqueSet.size).toBe(normalizedSlugs.length);
      }),
      { numRuns: 100 },
    );
  });

  it("generating the route graph twice from the same content produces identical results", () => {
    fc.assert(
      fc.property(portfolioContentArb, (content) => {
        const graph1 = buildPublicRouteGraph(content);
        const graph2 = buildPublicRouteGraph(content);
        expect(graph1).toEqual(graph2);
      }),
      { numRuns: 100 },
    );
  });
});
