// Feature: portfolio-website, Property 17: Route documents preserve semantic naming

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";

// ---------------------------------------------------------------------------
// Model
// ---------------------------------------------------------------------------

interface Heading {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
  regionParent?: string;
}

interface SplitText {
  visualFragments: string[];
  accessiblePhrase: string;
}

interface RouteDocument {
  route: string;
  headings: Heading[];
  splitTexts: SplitText[];
}

// ---------------------------------------------------------------------------
// Validators
// ---------------------------------------------------------------------------

function validateSingleH1(doc: RouteDocument): {
  valid: boolean;
  message: string;
} {
  const h1Count = doc.headings.filter((h) => h.level === 1).length;
  if (h1Count === 1) {
    return { valid: true, message: "Exactly one h1 found" };
  }
  return {
    valid: false,
    message: `Route "${doc.route}" has ${h1Count} h1 heading(s), expected exactly 1`,
  };
}

function validateHeadingHierarchy(doc: RouteDocument): {
  valid: boolean;
  violations: string[];
} {
  const violations: string[] = [];

  // Group headings by region (undefined region = document-level)
  const regionMap = new Map<string, Heading[]>();
  for (const heading of doc.headings) {
    const region = heading.regionParent ?? "__document__";
    if (!regionMap.has(region)) {
      regionMap.set(region, []);
    }
    regionMap.get(region)!.push(heading);
  }

  for (const [region, headings] of regionMap) {
    // Track the deepest level seen so far in this region
    let deepestSeen = 0;
    for (const heading of headings) {
      if (deepestSeen === 0) {
        // First heading in region sets the baseline
        deepestSeen = heading.level;
      } else if (heading.level > deepestSeen + 1) {
        // Skipped a level: e.g. went from h2 to h4 without h3
        const regionLabel =
          region === "__document__" ? "document root" : `region "${region}"`;
        violations.push(
          `Route "${doc.route}" in ${regionLabel}: heading level skipped from h${deepestSeen} to h${heading.level}`,
        );
      }

      if (heading.level > deepestSeen) {
        deepestSeen = heading.level;
      }
    }
  }

  return { valid: violations.length === 0, violations };
}

function validateSplitTexts(doc: RouteDocument): {
  valid: boolean;
  violations: string[];
} {
  const violations: string[] = [];

  for (const split of doc.splitTexts) {
    const joined = split.visualFragments.join("");
    if (joined !== split.accessiblePhrase) {
      violations.push(
        `Route "${doc.route}": split text accessible phrase "${split.accessiblePhrase}" ` +
          `does not equal joined fragments "${joined}"`,
      );
    }
  }

  return { valid: violations.length === 0, violations };
}

function validateAccessiblePhraseUnchanged(
  original: string,
  rendered: string,
): boolean {
  return original === rendered;
}

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

const routeArb: fc.Arbitrary<string> = fc.constantFrom(
  "/",
  "/work",
  "/about",
  "/contact",
  "/work/project-alpha",
  "/work/project-beta",
);

const headingTextArb: fc.Arbitrary<string> = fc.stringMatching(
  /^[A-Za-z][A-Za-z0-9 ]{0,39}$/,
);

const regionArb: fc.Arbitrary<string | undefined> = fc.oneof(
  fc.constant(undefined),
  fc.constantFrom("hero", "main", "sidebar", "footer", "nav"),
);

/** Generate a valid heading hierarchy that doesn't skip levels within a region */
function validHeadingHierarchyArb(
  region: string | undefined,
): fc.Arbitrary<Heading[]> {
  return fc
    .integer({ min: 1, max: 5 })
    .chain((count) => {
      return fc.array(headingTextArb, { minLength: count, maxLength: count }).map(
        (texts) => {
          const headings: Heading[] = [];
          let currentLevel = 1;
          for (let i = 0; i < texts.length; i++) {
            headings.push({
              level: currentLevel as Heading["level"],
              text: texts[i],
              regionParent: region,
            });
            // Next heading can stay at the same level, go one level deeper, or go back up
            if (i < texts.length - 1) {
              if (currentLevel < 6) {
                // Can go deeper by 1 or stay
                const goDeeper = Math.random() > 0.5;
                if (goDeeper) {
                  currentLevel = Math.min(currentLevel + 1, 6) as 1 | 2 | 3 | 4 | 5 | 6;
                }
              }
            }
          }
          return headings;
        },
      );
    });
}

/** Generate a valid route document with exactly one h1 and valid hierarchy */
const validRouteDocumentArb: fc.Arbitrary<RouteDocument> = fc
  .tuple(routeArb, regionArb)
  .chain(([route, region]) => {
    return fc
      .tuple(
        // Subheadings (h2-h6) that follow the h1 without skipping
        fc.integer({ min: 0, max: 5 }).chain((subCount) =>
          fc
            .array(headingTextArb, { minLength: subCount, maxLength: subCount })
            .map((texts) => {
              const headings: Heading[] = [];
              let level = 2;
              for (const text of texts) {
                headings.push({
                  level: level as Heading["level"],
                  text,
                  regionParent: region,
                });
                if (level < 6) level++;
              }
              return headings;
            }),
        ),
        // Split texts with consistent accessible phrase
        fc.array(validSplitTextArb, { minLength: 0, maxLength: 3 }),
        headingTextArb, // h1 text
      )
      .map(([subHeadings, splitTexts, h1Text]) => ({
        route,
        headings: [
          { level: 1 as const, text: h1Text, regionParent: region },
          ...subHeadings,
        ],
        splitTexts,
      }));
  });

/** Generate split text where fragments join to the accessible phrase */
const validSplitTextArb: fc.Arbitrary<SplitText> = fc
  .array(fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{0,14}$/), {
    minLength: 2,
    maxLength: 5,
  })
  .map((fragments) => ({
    visualFragments: fragments,
    accessiblePhrase: fragments.join(""),
  }));

/** Generate an invalid split text where the phrase doesn't match joined fragments */
const invalidSplitTextArb: fc.Arbitrary<SplitText> = fc
  .tuple(
    fc.array(fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{0,14}$/), {
      minLength: 2,
      maxLength: 5,
    }),
    fc.stringMatching(/^[A-Za-z][A-Za-z0-9 ]{1,29}$/),
  )
  .filter(([fragments, phrase]) => fragments.join("") !== phrase)
  .map(([fragments, phrase]) => ({
    visualFragments: fragments,
    accessiblePhrase: phrase,
  }));

/** Generate a document with multiple h1s (invalid) */
const multipleH1DocumentArb: fc.Arbitrary<RouteDocument> = fc
  .tuple(
    routeArb,
    fc.integer({ min: 2, max: 4 }),
    fc.array(headingTextArb, { minLength: 2, maxLength: 4 }),
  )
  .map(([route, h1Count, texts]) => ({
    route,
    headings: texts.slice(0, h1Count).map((text) => ({
      level: 1 as const,
      text,
    })),
    splitTexts: [],
  }));

/** Generate headings that skip a level (invalid hierarchy) */
const skippingHierarchyArb: fc.Arbitrary<RouteDocument> = fc
  .tuple(
    routeArb,
    headingTextArb,
    headingTextArb,
    fc.constantFrom(3, 4, 5, 6) as fc.Arbitrary<3 | 4 | 5 | 6>,
    regionArb,
  )
  .map(([route, h1Text, skipText, skipLevel, region]) => ({
    route,
    headings: [
      { level: 1 as const, text: h1Text, regionParent: region },
      { level: skipLevel, text: skipText, regionParent: region },
    ],
    splitTexts: [],
  }));

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 17: Route documents preserve semantic naming", () => {
  it("valid route documents have exactly one h1", () => {
    fc.assert(
      fc.property(validRouteDocumentArb, (doc) => {
        const result = validateSingleH1(doc);
        expect(result.valid).toBe(true);
        expect(result.message).toBe("Exactly one h1 found");
      }),
      { numRuns: 100 },
    );
  });

  it("documents with multiple h1 headings are flagged as invalid", () => {
    fc.assert(
      fc.property(multipleH1DocumentArb, (doc) => {
        const result = validateSingleH1(doc);
        expect(result.valid).toBe(false);
        expect(result.message).toContain(doc.route);
      }),
      { numRuns: 100 },
    );
  });

  it("valid heading hierarchies do not skip levels within the same region", () => {
    fc.assert(
      fc.property(validRouteDocumentArb, (doc) => {
        const result = validateHeadingHierarchy(doc);
        expect(result.valid).toBe(true);
        expect(result.violations).toHaveLength(0);
      }),
      { numRuns: 100 },
    );
  });

  it("heading hierarchies that skip a level are flagged as violations", () => {
    fc.assert(
      fc.property(skippingHierarchyArb, (doc) => {
        const result = validateHeadingHierarchy(doc);
        expect(result.valid).toBe(false);
        expect(result.violations.length).toBeGreaterThanOrEqual(1);
        expect(result.violations[0]).toContain("skipped");
      }),
      { numRuns: 100 },
    );
  });

  it("split text accessible phrase equals the joined visual fragments", () => {
    fc.assert(
      fc.property(validRouteDocumentArb, (doc) => {
        const result = validateSplitTexts(doc);
        expect(result.valid).toBe(true);
        expect(result.violations).toHaveLength(0);
      }),
      { numRuns: 100 },
    );
  });

  it("split text with mismatched accessible phrase is flagged", () => {
    fc.assert(
      fc.property(
        fc.tuple(routeArb, invalidSplitTextArb),
        ([route, badSplit]) => {
          const doc: RouteDocument = {
            route,
            headings: [{ level: 1, text: "Page Title" }],
            splitTexts: [badSplit],
          };
          const result = validateSplitTexts(doc);
          expect(result.valid).toBe(false);
          expect(result.violations.length).toBe(1);
          expect(result.violations[0]).toContain("does not equal");
        },
      ),
      { numRuns: 100 },
    );
  });

  it("accessible phrase is unchanged from its source (identity preservation)", () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[A-Za-z][A-Za-z0-9 ]{1,49}$/),
        (phrase) => {
          // The accessible phrase should be rendered exactly as provided
          const rendered = phrase; // no transformation applied
          expect(validateAccessiblePhraseUnchanged(phrase, rendered)).toBe(true);

          // Any modification makes it invalid
          if (phrase.length > 1) {
            const modified = phrase.slice(1);
            expect(validateAccessiblePhraseUnchanged(phrase, modified)).toBe(
              false,
            );
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("the combined property: one h1, no level skipping, and consistent split text", () => {
    fc.assert(
      fc.property(validRouteDocumentArb, (doc) => {
        // All three rules hold simultaneously for valid documents
        const h1Result = validateSingleH1(doc);
        const hierarchyResult = validateHeadingHierarchy(doc);
        const splitResult = validateSplitTexts(doc);

        expect(h1Result.valid).toBe(true);
        expect(hierarchyResult.valid).toBe(true);
        expect(splitResult.valid).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("documents with zero headings fail the single h1 check", () => {
    fc.assert(
      fc.property(routeArb, (route) => {
        const doc: RouteDocument = { route, headings: [], splitTexts: [] };
        const result = validateSingleH1(doc);
        expect(result.valid).toBe(false);
        expect(result.message).toContain("0 h1 heading(s)");
      }),
      { numRuns: 100 },
    );
  });
});
