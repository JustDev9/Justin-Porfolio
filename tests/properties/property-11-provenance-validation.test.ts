// Feature: portfolio-website, Property 11: Asset provenance validates by subtype

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { AssetManifestEntry, Provenance } from "@/lib/governance/models";
import { validateAssetProvenance } from "@/lib/governance/validators";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MEDIA_CATEGORIES = ["image", "video", "canvas-poster", "social-preview"] as const;
const PUBLICATION_STATUSES = ["approved", "excluded"] as const;

// ---------------------------------------------------------------------------
// Arbitrary generators — base helpers
// ---------------------------------------------------------------------------

const nonEmptyStringArb = fc.string({ minLength: 1, maxLength: 50 });
const httpsUrlArb = fc.string({ minLength: 1, maxLength: 30 }).map(
  (s) => `https://${s.replace(/[^a-z0-9]/gi, "x")}.example.com` as `https://${string}`,
);
const isoDateArb = fc.date({ min: new Date("2020-01-01"), max: new Date("2026-01-01") })
  .filter((d) => !isNaN(d.getTime()))
  .map((d) => d.toISOString());
const approvalIdArb = fc.string({ minLength: 5, maxLength: 20 }).map(
  (s) => `approval-${s.replace(/[^a-z0-9]/gi, "x")}`,
);

// ---------------------------------------------------------------------------
// Arbitrary generators — provenance subtypes
// ---------------------------------------------------------------------------

const ownerSuppliedProvenanceArb: fc.Arbitrary<Provenance> = approvalIdArb.map(
  (id) => ({
    type: "owner-supplied" as const,
    publicationApprovalId: id,
  }),
);

const externalProvenanceUnmodifiedArb: fc.Arbitrary<Provenance> = fc.record({
  type: fc.constant("external" as const),
  sourceUrl: httpsUrlArb,
  creator: nonEmptyStringArb,
  licenseName: nonEmptyStringArb,
  licenseUrl: httpsUrlArb,
  retrievedAt: isoDateArb,
  attributionText: nonEmptyStringArb,
  attributionPlacement: nonEmptyStringArb,
  modified: fc.constant(false as const),
});

const externalProvenanceModifiedArb: fc.Arbitrary<Provenance> = fc.record({
  type: fc.constant("external" as const),
  sourceUrl: httpsUrlArb,
  creator: nonEmptyStringArb,
  licenseName: nonEmptyStringArb,
  licenseUrl: httpsUrlArb,
  retrievedAt: isoDateArb,
  attributionText: nonEmptyStringArb,
  attributionPlacement: nonEmptyStringArb,
  modified: fc.constant(true as const),
  modificationDescription: nonEmptyStringArb,
});

const externalProvenanceArb: fc.Arbitrary<Provenance> = fc.oneof(
  externalProvenanceUnmodifiedArb,
  externalProvenanceModifiedArb,
);

const generatedProvenanceArb: fc.Arbitrary<Provenance> = fc.record({
  type: fc.constant("generated" as const),
  tool: nonEmptyStringArb,
  generatedAt: isoDateArb,
  project: nonEmptyStringArb,
  placement: nonEmptyStringArb,
  promptRecord: nonEmptyStringArb,
  humanReview: fc.constantFrom("passed" as const, "pending" as const),
  nonPersonAndNoUnsupportedOutcome: fc.constant(true as const),
});

const authoredProvenanceArb: fc.Arbitrary<Provenance> = fc.record({
  type: fc.constant("authored" as const),
  creator: nonEmptyStringArb,
  createdAt: isoDateArb,
  project: nonEmptyStringArb,
  placement: nonEmptyStringArb,
  sourceFilePath: nonEmptyStringArb,
});

const validProvenanceArb: fc.Arbitrary<Provenance> = fc.oneof(
  ownerSuppliedProvenanceArb,
  externalProvenanceArb,
  generatedProvenanceArb,
  authoredProvenanceArb,
);

// ---------------------------------------------------------------------------
// Arbitrary generators — AssetManifestEntry
// ---------------------------------------------------------------------------

function assetManifestEntryArb(
  provenance: fc.Arbitrary<Provenance>,
  assetId?: fc.Arbitrary<string>,
): fc.Arbitrary<AssetManifestEntry> {
  return fc.record({
    assetId: assetId ?? fc.uuid(),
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
    width: fc.integer({ min: 100, max: 4000 }),
    height: fc.integer({ min: 100, max: 4000 }),
    provenance,
  });
}

const validAssetManifestEntryArb = assetManifestEntryArb(validProvenanceArb);

// ---------------------------------------------------------------------------
// Arbitrary generators — malformed provenance (missing required fields)
// ---------------------------------------------------------------------------

/** owner-supplied missing publicationApprovalId */
const malformedOwnerSuppliedArb: fc.Arbitrary<Provenance> = fc.constant({
  type: "owner-supplied",
  publicationApprovalId: "",
} as Provenance);

/** external missing various required fields */
const malformedExternalArb: fc.Arbitrary<Provenance> = fc.constantFrom(
  // missing sourceUrl
  {
    type: "external",
    sourceUrl: "",
    creator: "someone",
    licenseName: "MIT",
    licenseUrl: "https://example.com",
    retrievedAt: "2025-01-01T00:00:00Z",
    attributionText: "credit",
    attributionPlacement: "footer",
    modified: false,
  } as unknown as Provenance,
  // missing creator
  {
    type: "external",
    sourceUrl: "https://example.com/img.png",
    creator: "",
    licenseName: "MIT",
    licenseUrl: "https://example.com",
    retrievedAt: "2025-01-01T00:00:00Z",
    attributionText: "credit",
    attributionPlacement: "footer",
    modified: false,
  } as unknown as Provenance,
  // missing licenseName
  {
    type: "external",
    sourceUrl: "https://example.com/img.png",
    creator: "someone",
    licenseName: "",
    licenseUrl: "https://example.com",
    retrievedAt: "2025-01-01T00:00:00Z",
    attributionText: "credit",
    attributionPlacement: "footer",
    modified: false,
  } as unknown as Provenance,
  // missing licenseUrl
  {
    type: "external",
    sourceUrl: "https://example.com/img.png",
    creator: "someone",
    licenseName: "MIT",
    licenseUrl: "",
    retrievedAt: "2025-01-01T00:00:00Z",
    attributionText: "credit",
    attributionPlacement: "footer",
    modified: false,
  } as unknown as Provenance,
  // missing retrievedAt
  {
    type: "external",
    sourceUrl: "https://example.com/img.png",
    creator: "someone",
    licenseName: "MIT",
    licenseUrl: "https://example.com",
    retrievedAt: "",
    attributionText: "credit",
    attributionPlacement: "footer",
    modified: false,
  } as unknown as Provenance,
  // missing attributionText
  {
    type: "external",
    sourceUrl: "https://example.com/img.png",
    creator: "someone",
    licenseName: "MIT",
    licenseUrl: "https://example.com",
    retrievedAt: "2025-01-01T00:00:00Z",
    attributionText: "",
    attributionPlacement: "footer",
    modified: false,
  } as unknown as Provenance,
  // missing attributionPlacement
  {
    type: "external",
    sourceUrl: "https://example.com/img.png",
    creator: "someone",
    licenseName: "MIT",
    licenseUrl: "https://example.com",
    retrievedAt: "2025-01-01T00:00:00Z",
    attributionText: "credit",
    attributionPlacement: "",
    modified: false,
  } as unknown as Provenance,
  // modified=true but missing modificationDescription
  {
    type: "external",
    sourceUrl: "https://example.com/img.png",
    creator: "someone",
    licenseName: "MIT",
    licenseUrl: "https://example.com",
    retrievedAt: "2025-01-01T00:00:00Z",
    attributionText: "credit",
    attributionPlacement: "footer",
    modified: true,
    modificationDescription: "",
  } as unknown as Provenance,
);

/** generated missing required fields */
const malformedGeneratedArb: fc.Arbitrary<Provenance> = fc.constantFrom(
  // missing tool
  {
    type: "generated",
    tool: "",
    generatedAt: "2025-01-01T00:00:00Z",
    project: "project-x",
    placement: "hero",
    promptRecord: "prompt.md",
    humanReview: "passed",
    nonPersonAndNoUnsupportedOutcome: true,
  } as unknown as Provenance,
  // missing promptRecord
  {
    type: "generated",
    tool: "dall-e-3",
    generatedAt: "2025-01-01T00:00:00Z",
    project: "project-x",
    placement: "hero",
    promptRecord: "",
    humanReview: "passed",
    nonPersonAndNoUnsupportedOutcome: true,
  } as unknown as Provenance,
  // missing humanReview
  {
    type: "generated",
    tool: "dall-e-3",
    generatedAt: "2025-01-01T00:00:00Z",
    project: "project-x",
    placement: "hero",
    promptRecord: "prompt.md",
    humanReview: "",
    nonPersonAndNoUnsupportedOutcome: true,
  } as unknown as Provenance,
  // nonPersonAndNoUnsupportedOutcome not true
  {
    type: "generated",
    tool: "dall-e-3",
    generatedAt: "2025-01-01T00:00:00Z",
    project: "project-x",
    placement: "hero",
    promptRecord: "prompt.md",
    humanReview: "passed",
    nonPersonAndNoUnsupportedOutcome: false,
  } as unknown as Provenance,
);

/** authored missing required fields */
const malformedAuthoredArb: fc.Arbitrary<Provenance> = fc.constantFrom(
  // missing creator
  {
    type: "authored",
    creator: "",
    createdAt: "2025-01-01T00:00:00Z",
    project: "project-x",
    placement: "hero",
    sourceFilePath: "src/assets/logo.svg",
  } as unknown as Provenance,
  // missing createdAt
  {
    type: "authored",
    creator: "Justin",
    createdAt: "",
    project: "project-x",
    placement: "hero",
    sourceFilePath: "src/assets/logo.svg",
  } as unknown as Provenance,
  // missing sourceFilePath
  {
    type: "authored",
    creator: "Justin",
    createdAt: "2025-01-01T00:00:00Z",
    project: "project-x",
    placement: "hero",
    sourceFilePath: "",
  } as unknown as Provenance,
);

const malformedProvenanceArb: fc.Arbitrary<Provenance> = fc.oneof(
  malformedOwnerSuppliedArb,
  malformedExternalArb,
  malformedGeneratedArb,
  malformedAuthoredArb,
);

const malformedAssetManifestEntryArb = assetManifestEntryArb(malformedProvenanceArb);

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 11: Asset provenance validates by subtype", () => {
  it("valid provenance entries pass validation for all subtypes", () => {
    fc.assert(
      fc.property(validAssetManifestEntryArb, (entry) => {
        const result = validateAssetProvenance([entry]);
        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
      }),
      { numRuns: 100 },
    );
  });

  it("malformed provenance entries fail validation with relevant errors", () => {
    fc.assert(
      fc.property(malformedAssetManifestEntryArb, (entry) => {
        const result = validateAssetProvenance([entry]);
        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);

        // Error path should reference provenance
        for (const error of result.errors) {
          expect(error.path).toContain("provenance");
        }
      }),
      { numRuns: 100 },
    );
  });

  it("all assetIds in a generated manifest are unique", () => {
    fc.assert(
      fc.property(
        fc.array(validAssetManifestEntryArb, { minLength: 2, maxLength: 20 }).map(
          (entries) => {
            // Ensure unique IDs by assigning distinct UUIDs
            const usedIds = new Set<string>();
            return entries.map((entry, idx) => {
              let id = entry.assetId;
              while (usedIds.has(id)) {
                id = `${entry.assetId}-${idx}-${Date.now()}`;
              }
              usedIds.add(id);
              return { ...entry, assetId: id };
            });
          },
        ),
        (manifest) => {
          const ids = manifest.map((e) => e.assetId);
          const uniqueIds = new Set(ids);
          expect(uniqueIds.size).toBe(ids.length);

          // All valid entries pass provenance validation
          const result = validateAssetProvenance(manifest);
          expect(result.valid).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("owner-supplied requires publicationApprovalId", () => {
    fc.assert(
      fc.property(
        assetManifestEntryArb(malformedOwnerSuppliedArb),
        (entry) => {
          const result = validateAssetProvenance([entry]);
          expect(result.valid).toBe(false);
          expect(result.errors.some((e) =>
            e.message.toLowerCase().includes("publicationapprovalid"),
          )).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("external requires sourceUrl, creator, licenseName, licenseUrl, retrievedAt, attributionText, attributionPlacement; modified=true requires modificationDescription", () => {
    fc.assert(
      fc.property(
        assetManifestEntryArb(malformedExternalArb),
        (entry) => {
          const result = validateAssetProvenance([entry]);
          expect(result.valid).toBe(false);
          expect(result.errors.length).toBeGreaterThan(0);

          // Each error should reference an external-related field
          const validExternalKeywords = [
            "sourceurl",
            "creator",
            "licensename",
            "licenseurl",
            "retrievedat",
            "attributiontext",
            "attributionplacement",
            "modificationdescription",
            "external",
            "modified",
          ];
          for (const error of result.errors) {
            const msgLower = error.message.toLowerCase();
            expect(
              validExternalKeywords.some((kw) => msgLower.includes(kw)),
            ).toBe(true);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("generated requires tool, promptRecord, humanReview, nonPersonAndNoUnsupportedOutcome=true", () => {
    fc.assert(
      fc.property(
        assetManifestEntryArb(malformedGeneratedArb),
        (entry) => {
          const result = validateAssetProvenance([entry]);
          expect(result.valid).toBe(false);
          expect(result.errors.length).toBeGreaterThan(0);

          const validGeneratedKeywords = [
            "tool",
            "promptrecord",
            "humanreview",
            "nonpersonandnounsupportedoutcome",
            "generated",
          ];
          for (const error of result.errors) {
            const msgLower = error.message.toLowerCase();
            expect(
              validGeneratedKeywords.some((kw) => msgLower.includes(kw)),
            ).toBe(true);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("authored requires creator, createdAt, sourceFilePath", () => {
    fc.assert(
      fc.property(
        assetManifestEntryArb(malformedAuthoredArb),
        (entry) => {
          const result = validateAssetProvenance([entry]);
          expect(result.valid).toBe(false);
          expect(result.errors.length).toBeGreaterThan(0);

          const validAuthoredKeywords = [
            "creator",
            "createdat",
            "sourcefilepath",
            "authored",
          ];
          for (const error of result.errors) {
            const msgLower = error.message.toLowerCase();
            expect(
              validAuthoredKeywords.some((kw) => msgLower.includes(kw)),
            ).toBe(true);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("mixed valid manifest with all 4 subtypes passes validation", () => {
    fc.assert(
      fc.property(
        assetManifestEntryArb(ownerSuppliedProvenanceArb),
        assetManifestEntryArb(externalProvenanceArb),
        assetManifestEntryArb(generatedProvenanceArb),
        assetManifestEntryArb(authoredProvenanceArb),
        (ownerEntry, externalEntry, generatedEntry, authoredEntry) => {
          // Ensure unique asset IDs
          const entries = [
            { ...ownerEntry, assetId: "owner-1" },
            { ...externalEntry, assetId: "external-1" },
            { ...generatedEntry, assetId: "generated-1" },
            { ...authoredEntry, assetId: "authored-1" },
          ];

          const result = validateAssetProvenance(entries);
          expect(result.valid).toBe(true);
          expect(result.errors).toHaveLength(0);
        },
      ),
      { numRuns: 100 },
    );
  });
});
