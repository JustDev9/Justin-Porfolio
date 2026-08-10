// Feature: portfolio-website, Property 3: Required work ordering survives publication filtering

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { PortfolioContent, ProjectRecord, ContentValue } from "@/lib/governance/models";
import { selectPublishedProjects } from "@/lib/governance/selectors";

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

/** Minimal verified ContentValue factory. */
function verifiedValue<T>(value: T): ContentValue<T> {
  return {
    value,
    verification: "verified",
    evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }],
    sensitive: false,
  };
}

/** Generates a valid slug: lowercase alphanumeric segments separated by hyphens. */
const slugArb = fc.stringMatching(/^[a-z0-9]+(-[a-z0-9]+)*$/, { minLength: 3, maxLength: 20 });

/** The three required projects in their canonical order. */
const REQUIRED_PROJECTS: readonly ProjectRecord[] = [
  {
    id: "meowderer",
    slug: "meowderer",
    publicationStatus: "published",
    nda: false,
    title: verifiedValue("Meowderer"),
    role: verifiedValue("Developer"),
    summary: verifiedValue("A cat game."),
    overview: verifiedValue("Overview of Meowderer."),
    technologies: [verifiedValue("TypeScript")],
    mediaAssetIds: [],
    projectField: "clay",
  },
  {
    id: "sandyfeet-reserve",
    slug: "sandyfeet-reserve",
    publicationStatus: "published",
    nda: false,
    title: verifiedValue("Sandyfeet Reserve"),
    role: verifiedValue("Developer"),
    summary: verifiedValue("A nature reserve project."),
    overview: verifiedValue("Overview of Sandyfeet Reserve."),
    technologies: [verifiedValue("React")],
    mediaAssetIds: [],
    projectField: "moss",
  },
  {
    id: "confidential-nda-project",
    slug: "confidential-nda-project",
    publicationStatus: "published",
    nda: true,
    role: verifiedValue("Engineer"),
    summary: verifiedValue("Confidential work."),
    overview: verifiedValue("NDA overview."),
    technologyCategory: verifiedValue("Cloud Infrastructure"),
    ndaLimitation: verifiedValue("Cannot disclose details."),
    technologies: [],
    mediaAssetIds: [],
    projectField: "slate",
  },
];

/** Generates a random extra project record (published or unpublished). */
function randomExtraProjectArb(slug: string): fc.Arbitrary<ProjectRecord> {
  return fc.record({
    id: fc.constant(slug),
    slug: fc.constant(slug),
    publicationStatus: fc.constantFrom("published" as const, "unpublished" as const),
    nda: fc.constant(false as const),
    title: fc.constant(verifiedValue(`Extra ${slug}`)),
    role: fc.constant(verifiedValue("Contributor")),
    summary: fc.constant(verifiedValue("An additional project.")),
    overview: fc.constant(verifiedValue("Extra overview.")),
    technologies: fc.constant([verifiedValue("JavaScript")] as readonly ContentValue<string>[]),
    mediaAssetIds: fc.constant([] as readonly string[]),
    projectField: fc.constantFrom("clay" as const, "moss" as const, "slate" as const),
  });
}

/**
 * Generates a PortfolioContent that always contains the 3 required projects
 * mixed with 0-3 random extra projects inserted at arbitrary positions.
 */
const portfolioWithRequiredProjectsArb: fc.Arbitrary<PortfolioContent> = fc
  .tuple(
    // Generate 0-3 unique slugs for extra projects (must not collide with required slugs)
    fc.uniqueArray(slugArb, { minLength: 0, maxLength: 3, comparator: (a, b) => a === b })
      .filter((slugs) =>
        slugs.every(
          (s) => s !== "meowderer" && s !== "sandyfeet-reserve" && s !== "confidential-nda-project",
        ),
      ),
    // Generate insertion positions for required projects within the shuffled array
    fc.nat(),
  )
  .chain(([extraSlugs, seed]) => {
    if (extraSlugs.length === 0) {
      // No extras: just return the required projects in order
      return fc.constant(extraSlugs).map(() => buildPortfolioContent(REQUIRED_PROJECTS.slice()));
    }

    const extraArbs = extraSlugs.map((slug) => randomExtraProjectArb(slug));
    return fc.tuple(...extraArbs, fc.shuffledSubarray([0, 1, 2, 3, 4, 5, 6], { minLength: 0, maxLength: 0 }).map(() => seed))
      .map((...args) => {
        const flattened = args.flat() as unknown[];
        const extras = flattened.slice(0, extraSlugs.length) as ProjectRecord[];

        // Build the projects array: required projects maintain their relative order,
        // extra projects are inserted at various positions between/around them.
        const projects = interleavePreservingOrder(REQUIRED_PROJECTS.slice(), extras, seed);
        return buildPortfolioContent(projects);
      });
  });

/**
 * Interleaves extra projects into the required projects array at pseudo-random
 * positions while preserving the relative order of required projects.
 */
function interleavePreservingOrder(
  required: ProjectRecord[],
  extras: ProjectRecord[],
  seed: number,
): ProjectRecord[] {
  const result: ProjectRecord[] = [...required];
  for (let i = 0; i < extras.length; i++) {
    // Insert at a position derived from seed so it varies across runs
    const insertPos = (seed + i * 7) % (result.length + 1);
    result.splice(insertPos, 0, extras[i]);
  }
  return result;
}

function buildPortfolioContent(projects: ProjectRecord[]): PortfolioContent {
  return {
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
    projects,
    education: [],
    achievements: [],
    certifications: [],
    skillGroups: [],
    approvals: [],
  };
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 3: Required work ordering survives publication filtering", () => {
  it("selectPublishedProjects always returns results containing Meowderer, Sandyfeet Reserve, and the NDA project", () => {
    fc.assert(
      fc.property(portfolioWithRequiredProjectsArb, (content) => {
        const published = selectPublishedProjects(content);
        const ids = published.map((p) => p.id);

        expect(ids).toContain("meowderer");
        expect(ids).toContain("sandyfeet-reserve");
        expect(ids).toContain("confidential-nda-project");
      }),
      { numRuns: 100 },
    );
  });

  it("the relative order is always Meowderer → Sandyfeet Reserve → NDA regardless of extra projects", () => {
    fc.assert(
      fc.property(portfolioWithRequiredProjectsArb, (content) => {
        const published = selectPublishedProjects(content);
        const ids = published.map((p) => p.id);

        const meowdererIdx = ids.indexOf("meowderer");
        const sandyfeetIdx = ids.indexOf("sandyfeet-reserve");
        const ndaIdx = ids.indexOf("confidential-nda-project");

        // All three must be present
        expect(meowdererIdx).toBeGreaterThanOrEqual(0);
        expect(sandyfeetIdx).toBeGreaterThanOrEqual(0);
        expect(ndaIdx).toBeGreaterThanOrEqual(0);

        // Strict ordering: Meowderer < Sandyfeet < NDA
        expect(meowdererIdx).toBeLessThan(sandyfeetIdx);
        expect(sandyfeetIdx).toBeLessThan(ndaIdx);
      }),
      { numRuns: 100 },
    );
  });

  it("ordering is preserved regardless of where additional random projects are inserted in source", () => {
    // Use a more aggressive interleaving strategy with direct position generation
    const aggressiveInterleavingArb: fc.Arbitrary<PortfolioContent> = fc
      .tuple(
        fc.uniqueArray(slugArb, { minLength: 1, maxLength: 3, comparator: (a, b) => a === b })
          .filter((slugs) =>
            slugs.every(
              (s) =>
                s !== "meowderer" &&
                s !== "sandyfeet-reserve" &&
                s !== "confidential-nda-project",
            ),
          ),
        fc.array(fc.nat({ max: 10 }), { minLength: 1, maxLength: 3 }),
      )
      .chain(([extraSlugs, positions]) => {
        const extraArbs = extraSlugs.map((slug) => randomExtraProjectArb(slug));
        return fc.tuple(...extraArbs).map((extras) => {
          const projects: ProjectRecord[] = [...REQUIRED_PROJECTS];
          for (let i = 0; i < extras.length; i++) {
            const pos = positions[i % positions.length] % (projects.length + 1);
            projects.splice(pos, 0, extras[i]);
          }
          return buildPortfolioContent(projects);
        });
      });

    fc.assert(
      fc.property(aggressiveInterleavingArb, (content) => {
        const published = selectPublishedProjects(content);
        const ids = published.map((p) => p.id);

        const meowdererIdx = ids.indexOf("meowderer");
        const sandyfeetIdx = ids.indexOf("sandyfeet-reserve");
        const ndaIdx = ids.indexOf("confidential-nda-project");

        expect(meowdererIdx).toBeLessThan(sandyfeetIdx);
        expect(sandyfeetIdx).toBeLessThan(ndaIdx);
      }),
      { numRuns: 100 },
    );
  });

  it("Home 'Selected Work' chapter (first 3 published projects) places all required projects before any About Preview content", () => {
    // In the canonical data source, the 3 required projects are at indices 0-2.
    // This test generates content where required projects lead the array (matching
    // production layout), with 0-3 extras appended after them. The property verifies
    // that the first 3 published projects are always the required ones, meaning they
    // render in the "Selected Work" chapter before any "About Preview" content.
    const canonicalOrderArb: fc.Arbitrary<PortfolioContent> = fc
      .uniqueArray(slugArb, { minLength: 0, maxLength: 3, comparator: (a, b) => a === b })
      .filter((slugs) =>
        slugs.every(
          (s) =>
            s !== "meowderer" &&
            s !== "sandyfeet-reserve" &&
            s !== "confidential-nda-project",
        ),
      )
      .chain((extraSlugs) => {
        if (extraSlugs.length === 0) {
          return fc.constant(buildPortfolioContent([...REQUIRED_PROJECTS]));
        }
        const extraArbs = extraSlugs.map((slug) => randomExtraProjectArb(slug));
        return fc.tuple(...extraArbs).map((extras) => {
          // Required projects first (canonical positions), extras appended after
          const projects: ProjectRecord[] = [...REQUIRED_PROJECTS, ...extras];
          return buildPortfolioContent(projects);
        });
      });

    fc.assert(
      fc.property(canonicalOrderArb, (content) => {
        const published = selectPublishedProjects(content);

        // The Home page "Selected Work" chapter shows the first 3 published projects.
        // Since required projects are at canonical positions 0-2, they are always
        // the first 3 published, placing them before any "About Preview" content.
        const selectedWork = published.slice(0, 3);
        const selectedWorkIds = selectedWork.map((p) => p.id);

        expect(selectedWorkIds).toContain("meowderer");
        expect(selectedWorkIds).toContain("sandyfeet-reserve");
        expect(selectedWorkIds).toContain("confidential-nda-project");

        // Additionally verify the ordering within Selected Work
        expect(selectedWorkIds[0]).toBe("meowderer");
        expect(selectedWorkIds[1]).toBe("sandyfeet-reserve");
        expect(selectedWorkIds[2]).toBe("confidential-nda-project");
      }),
      { numRuns: 100 },
    );
  });
});
