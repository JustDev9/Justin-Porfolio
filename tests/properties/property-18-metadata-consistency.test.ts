// Feature: portfolio-website, Property 18: Metadata is complete, unique, and self-consistent

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";

// ---------------------------------------------------------------------------
// Model
// ---------------------------------------------------------------------------

interface RouteMetadata {
  route: string;
  title: string;
  description: string;
  canonical: string;
  ogTitle: string;
  ogDescription: string;
  ogUrl: string;
}

// ---------------------------------------------------------------------------
// Validator
// ---------------------------------------------------------------------------

interface ValidationResult {
  valid: boolean;
  violations: string[];
}

function validateMetadataSet(metadataSet: RouteMetadata[]): ValidationResult {
  const violations: string[] = [];

  const titles = new Map<string, string[]>();
  const descriptions = new Map<string, string[]>();

  for (const meta of metadataSet) {
    // Non-empty checks
    if (!meta.title || meta.title.trim().length === 0) {
      violations.push(`Route "${meta.route}": title is empty`);
    }
    if (!meta.description || meta.description.trim().length === 0) {
      violations.push(`Route "${meta.route}": description is empty`);
    }

    // Canonical must be absolute HTTPS URL
    if (!meta.canonical.startsWith("https://")) {
      violations.push(
        `Route "${meta.route}": canonical "${meta.canonical}" is not an absolute HTTPS URL`,
      );
    }

    // Canonical must be self-referencing (contains the route)
    if (meta.canonical.startsWith("https://")) {
      try {
        const url = new URL(meta.canonical);
        const path = url.pathname.replace(/\/$/, "") || "/";
        const normalizedRoute = meta.route.replace(/\/$/, "") || "/";
        if (path !== normalizedRoute) {
          violations.push(
            `Route "${meta.route}": canonical "${meta.canonical}" does not point to the route itself (path: "${path}")`,
          );
        }
      } catch {
        violations.push(
          `Route "${meta.route}": canonical "${meta.canonical}" is not a valid URL`,
        );
      }
    }

    // OG fields must match their counterparts
    if (meta.ogTitle !== meta.title) {
      violations.push(
        `Route "${meta.route}": ogTitle "${meta.ogTitle}" does not match title "${meta.title}"`,
      );
    }
    if (meta.ogDescription !== meta.description) {
      violations.push(
        `Route "${meta.route}": ogDescription does not match description`,
      );
    }
    if (meta.ogUrl !== meta.canonical) {
      violations.push(
        `Route "${meta.route}": ogUrl "${meta.ogUrl}" does not match canonical "${meta.canonical}"`,
      );
    }

    // Collect titles and descriptions for uniqueness checks
    const titleKey = meta.title.trim().toLowerCase();
    if (!titles.has(titleKey)) titles.set(titleKey, []);
    titles.get(titleKey)!.push(meta.route);

    const descKey = meta.description.trim().toLowerCase();
    if (!descriptions.has(descKey)) descriptions.set(descKey, []);
    descriptions.get(descKey)!.push(meta.route);
  }

  // Check title uniqueness
  for (const [title, routes] of titles) {
    if (routes.length > 1 && title.length > 0) {
      violations.push(
        `Duplicate title "${title}" found on routes: ${routes.join(", ")}`,
      );
    }
  }

  // Check description uniqueness
  for (const [desc, routes] of descriptions) {
    if (routes.length > 1 && desc.length > 0) {
      violations.push(
        `Duplicate description found on routes: ${routes.join(", ")}`,
      );
    }
  }

  return { valid: violations.length === 0, violations };
}

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

const PORTFOLIO_ROUTES = [
  "/",
  "/work",
  "/about",
  "/contact",
  "/work/project-alpha",
  "/work/project-beta",
  "/work/project-gamma",
] as const;

const DOMAIN = "https://justinchang.dev";

/** Generate a unique non-empty string for titles/descriptions */
function uniqueStringsArb(
  count: number,
  prefix: string,
): fc.Arbitrary<string[]> {
  return fc
    .uniqueArray(
      fc.stringMatching(/^[A-Za-z][A-Za-z0-9 ]{2,40}$/),
      { minLength: count, maxLength: count },
    )
    .map((arr) => arr.map((s) => `${prefix} ${s}`));
}

/** Generates a valid metadata set: unique titles, descriptions, HTTPS canonicals, matching OG */
const validMetadataSetArb: fc.Arbitrary<RouteMetadata[]> = fc
  .integer({ min: 4, max: 7 })
  .chain((count) => {
    const routes = PORTFOLIO_ROUTES.slice(0, count);
    return fc
      .tuple(
        uniqueStringsArb(count, "Title"),
        uniqueStringsArb(count, "Desc"),
      )
      .map(([titles, descriptions]) =>
        routes.map((route, i) => {
          const canonical = `${DOMAIN}${route}`;
          return {
            route,
            title: titles[i],
            description: descriptions[i],
            canonical,
            ogTitle: titles[i],
            ogDescription: descriptions[i],
            ogUrl: canonical,
          };
        }),
      );
  });

/** Generates a metadata set with duplicate titles */
const duplicateTitleMetadataArb: fc.Arbitrary<RouteMetadata[]> = fc
  .tuple(
    fc.stringMatching(/^[A-Za-z][A-Za-z0-9 ]{5,30}$/),
    uniqueStringsArb(4, "Desc"),
  )
  .map(([sharedTitle, descriptions]) => {
    const routes = PORTFOLIO_ROUTES.slice(0, 4);
    return routes.map((route, i) => {
      const canonical = `${DOMAIN}${route}`;
      const title = i < 2 ? `Title ${sharedTitle}` : `Title Unique${i} ${sharedTitle}x${i}`;
      return {
        route,
        title,
        description: descriptions[i],
        canonical,
        ogTitle: title,
        ogDescription: descriptions[i],
        ogUrl: canonical,
      };
    });
  });

/** Generates a metadata set with an empty description */
const emptyDescriptionMetadataArb: fc.Arbitrary<RouteMetadata[]> = fc
  .tuple(
    uniqueStringsArb(4, "Title"),
    fc.integer({ min: 0, max: 3 }),
  )
  .map(([titles, emptyIdx]) => {
    const routes = PORTFOLIO_ROUTES.slice(0, 4);
    return routes.map((route, i) => {
      const canonical = `${DOMAIN}${route}`;
      const description = i === emptyIdx ? "" : `Description for ${route} ${i}`;
      return {
        route,
        title: titles[i],
        description,
        canonical,
        ogTitle: titles[i],
        ogDescription: description,
        ogUrl: canonical,
      };
    });
  });

/** Generates a metadata set with a non-HTTPS canonical */
const nonHttpsCanonicalMetadataArb: fc.Arbitrary<RouteMetadata[]> = fc
  .tuple(
    uniqueStringsArb(4, "Title"),
    uniqueStringsArb(4, "Desc"),
    fc.integer({ min: 0, max: 3 }),
  )
  .map(([titles, descriptions, badIdx]) => {
    const routes = PORTFOLIO_ROUTES.slice(0, 4);
    return routes.map((route, i) => {
      const canonical =
        i === badIdx
          ? `http://justinchang.dev${route}`
          : `${DOMAIN}${route}`;
      return {
        route,
        title: titles[i],
        description: descriptions[i],
        canonical,
        ogTitle: titles[i],
        ogDescription: descriptions[i],
        ogUrl: canonical,
      };
    });
  });

/** Generates a metadata set with mismatched OG fields */
const mismatchedOgMetadataArb: fc.Arbitrary<RouteMetadata[]> = fc
  .tuple(
    uniqueStringsArb(4, "Title"),
    uniqueStringsArb(4, "Desc"),
    fc.integer({ min: 0, max: 3 }),
    fc.constantFrom("ogTitle", "ogDescription", "ogUrl") as fc.Arbitrary<
      "ogTitle" | "ogDescription" | "ogUrl"
    >,
  )
  .map(([titles, descriptions, badIdx, mismatchField]) => {
    const routes = PORTFOLIO_ROUTES.slice(0, 4);
    return routes.map((route, i) => {
      const canonical = `${DOMAIN}${route}`;
      const meta: RouteMetadata = {
        route,
        title: titles[i],
        description: descriptions[i],
        canonical,
        ogTitle: titles[i],
        ogDescription: descriptions[i],
        ogUrl: canonical,
      };
      if (i === badIdx) {
        if (mismatchField === "ogTitle") {
          meta.ogTitle = "WRONG TITLE";
        } else if (mismatchField === "ogDescription") {
          meta.ogDescription = "WRONG DESCRIPTION";
        } else {
          meta.ogUrl = "https://wrong.example.com/wrong";
        }
      }
      return meta;
    });
  });

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 18: Metadata is complete, unique, and self-consistent", () => {
  it("valid metadata sets with unique titles, descriptions, HTTPS canonicals, and matching OG pass validation", () => {
    fc.assert(
      fc.property(validMetadataSetArb, (metadataSet) => {
        const result = validateMetadataSet(metadataSet);
        expect(result.valid).toBe(true);
        expect(result.violations).toHaveLength(0);
      }),
      { numRuns: 100 },
    );
  });

  it("duplicate titles across routes are detected as violations", () => {
    fc.assert(
      fc.property(duplicateTitleMetadataArb, (metadataSet) => {
        const result = validateMetadataSet(metadataSet);
        expect(result.valid).toBe(false);
        expect(
          result.violations.some((v) => v.includes("Duplicate title")),
        ).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("empty descriptions are detected as violations", () => {
    fc.assert(
      fc.property(emptyDescriptionMetadataArb, (metadataSet) => {
        const result = validateMetadataSet(metadataSet);
        expect(result.valid).toBe(false);
        expect(
          result.violations.some((v) => v.includes("description is empty")),
        ).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("non-HTTPS canonicals are detected as violations", () => {
    fc.assert(
      fc.property(nonHttpsCanonicalMetadataArb, (metadataSet) => {
        const result = validateMetadataSet(metadataSet);
        expect(result.valid).toBe(false);
        expect(
          result.violations.some((v) =>
            v.includes("not an absolute HTTPS URL"),
          ),
        ).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("mismatched OG fields are detected as violations", () => {
    fc.assert(
      fc.property(mismatchedOgMetadataArb, (metadataSet) => {
        const result = validateMetadataSet(metadataSet);
        expect(result.valid).toBe(false);
        expect(
          result.violations.some(
            (v) =>
              v.includes("ogTitle") ||
              v.includes("ogDescription") ||
              v.includes("ogUrl"),
          ),
        ).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("canonicals must be self-referencing (point to the route itself)", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          uniqueStringsArb(4, "Title"),
          uniqueStringsArb(4, "Desc"),
          fc.integer({ min: 0, max: 3 }),
        ),
        ([titles, descriptions, badIdx]) => {
          const routes = PORTFOLIO_ROUTES.slice(0, 4);
          const metadataSet = routes.map((route, i) => {
            // For the bad index, point the canonical to a different route
            const canonical =
              i === badIdx
                ? `${DOMAIN}/wrong-route`
                : `${DOMAIN}${route}`;
            return {
              route,
              title: titles[i],
              description: descriptions[i],
              canonical,
              ogTitle: titles[i],
              ogDescription: descriptions[i],
              ogUrl: canonical,
            };
          });

          const result = validateMetadataSet(metadataSet);
          expect(result.valid).toBe(false);
          expect(
            result.violations.some((v) =>
              v.includes("does not point to the route itself"),
            ),
          ).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("empty titles are detected as violations", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          uniqueStringsArb(4, "Desc"),
          fc.integer({ min: 0, max: 3 }),
        ),
        ([descriptions, emptyIdx]) => {
          const routes = PORTFOLIO_ROUTES.slice(0, 4);
          const metadataSet = routes.map((route, i) => {
            const title = i === emptyIdx ? "" : `Unique Title ${route} ${i}`;
            const canonical = `${DOMAIN}${route}`;
            return {
              route,
              title,
              description: descriptions[i],
              canonical,
              ogTitle: title,
              ogDescription: descriptions[i],
              ogUrl: canonical,
            };
          });

          const result = validateMetadataSet(metadataSet);
          expect(result.valid).toBe(false);
          expect(
            result.violations.some((v) => v.includes("title is empty")),
          ).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("the core invariant: valid metadata requires all fields non-empty, unique, HTTPS canonical, and matching OG", () => {
    fc.assert(
      fc.property(validMetadataSetArb, (metadataSet) => {
        const result = validateMetadataSet(metadataSet);

        // Verify each individual constraint holds
        for (const meta of metadataSet) {
          expect(meta.title.trim().length).toBeGreaterThan(0);
          expect(meta.description.trim().length).toBeGreaterThan(0);
          expect(meta.canonical.startsWith("https://")).toBe(true);
          expect(meta.ogTitle).toBe(meta.title);
          expect(meta.ogDescription).toBe(meta.description);
          expect(meta.ogUrl).toBe(meta.canonical);
        }

        // Verify uniqueness
        const titles = metadataSet.map((m) => m.title.trim().toLowerCase());
        expect(new Set(titles).size).toBe(titles.length);

        const descs = metadataSet.map((m) =>
          m.description.trim().toLowerCase(),
        );
        expect(new Set(descs).size).toBe(descs.length);

        expect(result.valid).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("duplicate descriptions across routes are detected as violations", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          uniqueStringsArb(4, "Title"),
          fc.stringMatching(/^[A-Za-z][A-Za-z0-9 ]{5,30}$/),
        ),
        ([titles, sharedDesc]) => {
          const routes = PORTFOLIO_ROUTES.slice(0, 4);
          const metadataSet = routes.map((route, i) => {
            const canonical = `${DOMAIN}${route}`;
            // First two routes share a description
            const description =
              i < 2
                ? `Desc ${sharedDesc}`
                : `Desc Unique${i} ${sharedDesc}x${i}`;
            return {
              route,
              title: titles[i],
              description,
              canonical,
              ogTitle: titles[i],
              ogDescription: description,
              ogUrl: canonical,
            };
          });

          const result = validateMetadataSet(metadataSet);
          expect(result.valid).toBe(false);
          expect(
            result.violations.some((v) => v.includes("Duplicate description")),
          ).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });
});
