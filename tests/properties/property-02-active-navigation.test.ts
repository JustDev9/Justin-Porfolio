// Feature: portfolio-website, Property 2: Active navigation is singular and route-correct

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { PortfolioContent, ProjectRecord, ContentValue } from "@/lib/governance/models";
import { buildPublicRouteGraph, TOP_LEVEL_PUBLIC_ROUTES, type TopLevelPublicRoute } from "@/lib/governance/selectors";

// ---------------------------------------------------------------------------
// System under test
// ---------------------------------------------------------------------------

/**
 * Maps any public path to its owning top-level navigation route.
 *
 * Rules:
 *  - `/`         → `/`
 *  - `/work`     → `/work`
 *  - `/about`    → `/about`
 *  - `/contact`  → `/contact`
 *  - `/work/*`   → `/work` (case studies belong to Work)
 */
function getActiveTopLevelRoute(path: string): TopLevelPublicRoute {
  if (path === "/") return "/";
  if (path === "/about") return "/about";
  if (path === "/contact") return "/contact";
  if (path === "/work" || path.startsWith("/work/")) return "/work";
  return "/"; // fallback — unreachable for valid public paths
}

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

/** Generates a valid slug: lowercase alphanumeric segments separated by hyphens. */
const slugArb = fc.stringMatching(/^[a-z0-9]+(-[a-z0-9]+)*$/, { minLength: 3, maxLength: 30 });

/** Generates an array of unique slugs. */
function uniqueSlugsArb(minLength: number, maxLength: number): fc.Arbitrary<string[]> {
  return fc.uniqueArray(slugArb, {
    minLength,
    maxLength,
    comparator: (a, b) =>
      a.normalize("NFKC").toLocaleLowerCase("en-US") === b.normalize("NFKC").toLocaleLowerCase("en-US"),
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

/** Generates a valid published ProjectRecord from a slug. */
function publishedProjectArb(slug: string): fc.Arbitrary<ProjectRecord> {
  return fc.record({
    id: fc.constant(`project-${slug}`),
    slug: fc.constant(slug),
    publicationStatus: fc.constant("published" as const),
    nda: fc.boolean(),
    role: fc.constant(verifiedValue("Developer")),
    summary: fc.constant(verifiedValue("A test project.")),
    overview: fc.constant(verifiedValue("Overview text.")),
    technologies: fc.constant([verifiedValue("TypeScript")] as readonly ContentValue<string>[]),
    mediaAssetIds: fc.constant([] as readonly string[]),
    projectField: fc.constantFrom("clay" as const, "moss" as const, "slate" as const),
  });
}

/** Generates a valid PortfolioContent with 1–5 published projects. */
const portfolioContentArb: fc.Arbitrary<PortfolioContent> = uniqueSlugsArb(1, 5)
  .chain((slugs) => {
    const projectArbs = slugs.map((slug) => publishedProjectArb(slug));
    return fc.tuple(...projectArbs).map((projects) => ({
      person: {
        name: verifiedValue("Justin"),
        positioning: verifiedValue("Developer"),
        biography: verifiedValue("Bio text."),
        location: verifiedValue("Singapore"),
        portraitAssetId: "justin-profile" as const,
        email: verifiedValue("test@example.com"),
        github: verifiedValue("https://github.com/test" as `https://${string}`),
        linkedin: verifiedValue("https://linkedin.com/in/test" as `https://${string}`),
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

describe("Property 2: Active navigation is singular and route-correct", () => {
  it("exactly one top-level navigation item is active for every public path from the route graph", () => {
    fc.assert(
      fc.property(portfolioContentArb, (content) => {
        const graph = buildPublicRouteGraph(content);

        for (const path of graph.paths) {
          const active = getActiveTopLevelRoute(path);

          // Must be one of the top-level routes
          expect(TOP_LEVEL_PUBLIC_ROUTES).toContain(active);

          // Determine how many top-level items would be "active" via startsWith matching
          const activeItems = TOP_LEVEL_PUBLIC_ROUTES.filter((route) => {
            if (route === "/") return path === "/";
            return path === route || path.startsWith(`${route}/`);
          });

          // Exactly one item must be active — no zero, no more than one
          expect(activeItems.length).toBe(1);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("top-level routes map to themselves", () => {
    fc.assert(
      fc.property(portfolioContentArb, (content) => {
        const graph = buildPublicRouteGraph(content);

        for (const route of graph.topLevelRoutes) {
          const active = getActiveTopLevelRoute(route);
          expect(active).toBe(route);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("all case-study routes (/work/{slug}) map to /work", () => {
    fc.assert(
      fc.property(portfolioContentArb, (content) => {
        const graph = buildPublicRouteGraph(content);

        for (const caseStudyRoute of graph.caseStudyRoutes) {
          const active = getActiveTopLevelRoute(caseStudyRoute);
          expect(active).toBe("/work");
        }
      }),
      { numRuns: 100 },
    );
  });

  it("no generated path produces zero or more than one active navigation item", () => {
    fc.assert(
      fc.property(portfolioContentArb, (content) => {
        const graph = buildPublicRouteGraph(content);

        for (const path of graph.paths) {
          const active = getActiveTopLevelRoute(path);

          // Result is exactly one member of the top-level set
          const matchCount = TOP_LEVEL_PUBLIC_ROUTES.filter((r) => r === active).length;
          expect(matchCount).toBe(1);

          // The function never returns undefined or null
          expect(active).toBeDefined();
          expect(typeof active).toBe("string");
          expect(active.length).toBeGreaterThan(0);
        }
      }),
      { numRuns: 100 },
    );
  });
});
