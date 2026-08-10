// Feature: portfolio-website, Property 12: Media selection is provenance-complete and accessible

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { AssetManifestEntry, PortfolioContent } from "@/lib/governance/models";
import { validateAssetProvenance, validateAltBehavior, validateRenderedAssetJoins } from "@/lib/governance/validators";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MEDIA_CATEGORIES = ["image", "video", "canvas-poster", "social-preview"] as const;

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
// Arbitrary generators — valid provenance subtypes
// ---------------------------------------------------------------------------

const ownerSuppliedProvenanceArb = approvalIdArb.map((id) => ({
  type: "owner-supplied" as const,
  publicationApprovalId: id,
}));

const externalProvenanceUnmodifiedArb = fc.record({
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

const externalProvenanceModifiedArb = fc.record({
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

const generatedProvenanceArb = fc.record({
  type: fc.constant("generated" as const),
  tool: nonEmptyStringArb,
  generatedAt: isoDateArb,
  project: nonEmptyStringArb,
  placement: nonEmptyStringArb,
  promptRecord: nonEmptyStringArb,
  humanReview: fc.constantFrom("passed" as const, "pending" as const),
  nonPersonAndNoUnsupportedOutcome: fc.constant(true as const),
});

const authoredProvenanceArb = fc.record({
  type: fc.constant("authored" as const),
  creator: nonEmptyStringArb,
  createdAt: isoDateArb,
  project: nonEmptyStringArb,
  placement: nonEmptyStringArb,
  sourceFilePath: nonEmptyStringArb,
});

const validProvenanceArb = fc.oneof(
  ownerSuppliedProvenanceArb,
  externalProvenanceUnmodifiedArb,
  externalProvenanceModifiedArb,
  generatedProvenanceArb,
  authoredProvenanceArb,
);

// ---------------------------------------------------------------------------
// Arbitrary generators — alt text
// ---------------------------------------------------------------------------

/** Alt text with at least one non-whitespace character */
const nonBlankStringArb = fc.string({ minLength: 1, maxLength: 50 })
  .filter((s) => s.trim().length > 0);

const informativeAltArb = fc.record({
  classification: fc.constant("informative" as const),
  text: nonBlankStringArb,
});

const decorativeAltArb = fc.constant({
  classification: "decorative" as const,
  text: "" as const,
});

const validAltArb = fc.oneof(informativeAltArb, decorativeAltArb);

// ---------------------------------------------------------------------------
// Arbitrary generators — AssetManifestEntry
// ---------------------------------------------------------------------------

function approvedCompleteEntryArb(assetIdArb?: fc.Arbitrary<string>): fc.Arbitrary<AssetManifestEntry> {
  return fc.record({
    assetId: assetIdArb ?? fc.uuid(),
    repositoryPath: nonEmptyStringArb.map((s) => `public/assets/${s}`),
    mediaCategory: fc.constantFrom(...MEDIA_CATEGORIES),
    intendedSurfaces: fc.array(fc.constantFrom("page", "metadata", "social-preview"), {
      minLength: 1,
      maxLength: 3,
    }),
    publicationStatus: fc.constant("approved" as const),
    alt: validAltArb,
    width: fc.integer({ min: 100, max: 4000 }),
    height: fc.integer({ min: 100, max: 4000 }),
    provenance: validProvenanceArb,
  });
}

function excludedEntryArb(): fc.Arbitrary<AssetManifestEntry> {
  return fc.record({
    assetId: fc.uuid(),
    repositoryPath: nonEmptyStringArb.map((s) => `public/assets/${s}`),
    mediaCategory: fc.constantFrom(...MEDIA_CATEGORIES),
    intendedSurfaces: fc.array(fc.constantFrom("page", "metadata", "social-preview"), {
      minLength: 1,
      maxLength: 3,
    }),
    publicationStatus: fc.constant("excluded" as const),
    alt: validAltArb,
    width: fc.integer({ min: 100, max: 4000 }),
    height: fc.integer({ min: 100, max: 4000 }),
    provenance: validProvenanceArb,
  });
}

/** Entry with incomplete provenance (missing required fields) */
function incompleteProvenanceEntryArb(): fc.Arbitrary<AssetManifestEntry> {
  const malformedProvenance = fc.constantFrom(
    { type: "owner-supplied", publicationApprovalId: "" } as AssetManifestEntry["provenance"],
    {
      type: "external",
      sourceUrl: "",
      creator: "someone",
      licenseName: "MIT",
      licenseUrl: "https://example.com" as `https://${string}`,
      retrievedAt: "2025-01-01T00:00:00Z",
      attributionText: "credit",
      attributionPlacement: "footer",
      modified: false,
    } as AssetManifestEntry["provenance"],
    {
      type: "generated",
      tool: "",
      generatedAt: "2025-01-01T00:00:00Z",
      project: "project-x",
      placement: "hero",
      promptRecord: "prompt.md",
      humanReview: "passed",
      nonPersonAndNoUnsupportedOutcome: true,
    } as AssetManifestEntry["provenance"],
    {
      type: "authored",
      creator: "",
      createdAt: "2025-01-01T00:00:00Z",
      project: "project-x",
      placement: "hero",
      sourceFilePath: "src/assets/logo.svg",
    } as AssetManifestEntry["provenance"],
    {
      type: "generated",
      tool: "dall-e-3",
      generatedAt: "2025-01-01T00:00:00Z",
      project: "project-x",
      placement: "hero",
      promptRecord: "prompt.md",
      humanReview: "passed",
      nonPersonAndNoUnsupportedOutcome: false,
    } as unknown as AssetManifestEntry["provenance"],
  );

  return fc.record({
    assetId: fc.uuid(),
    repositoryPath: nonEmptyStringArb.map((s) => `public/assets/${s}`),
    mediaCategory: fc.constantFrom(...MEDIA_CATEGORIES),
    intendedSurfaces: fc.array(fc.constantFrom("page", "metadata", "social-preview"), {
      minLength: 1,
      maxLength: 3,
    }),
    publicationStatus: fc.constant("approved" as const),
    alt: validAltArb,
    width: fc.integer({ min: 100, max: 4000 }),
    height: fc.integer({ min: 100, max: 4000 }),
    provenance: malformedProvenance,
  });
}

// ---------------------------------------------------------------------------
// Arbitrary generators — PortfolioContent (minimal for rendered-asset join tests)
// ---------------------------------------------------------------------------

function contentValueArb<T>(value: fc.Arbitrary<T>) {
  return fc.record({
    value,
    verification: fc.constant("verified" as const),
    evidence: fc.constant([{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }] as const),
    sensitive: fc.constant(false),
  });
}

function portfolioContentArb(mediaAssetIds: readonly string[]): fc.Arbitrary<PortfolioContent> {
  return fc.constant({
    person: {
      name: { value: "Justin", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
      positioning: { value: "Developer", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
      biography: { value: "Bio", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
      location: { value: "City", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
      portraitAssetId: "justin-profile" as const,
      email: { value: "test@example.com", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: true },
      github: { value: "https://github.com/test" as `https://${string}`, verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
      linkedin: { value: "https://linkedin.com/in/test" as `https://${string}`, verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
    },
    projects: [
      {
        id: "project-1",
        slug: "project-1",
        publicationStatus: "published",
        nda: false,
        role: { value: "Developer", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
        summary: { value: "Summary", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
        overview: { value: "Overview", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
        technologies: [],
        mediaAssetIds,
        projectField: "clay",
      },
    ],
    education: [],
    achievements: [],
    certifications: [],
    skillGroups: [],
    approvals: [],
  } as unknown as PortfolioContent);
}

// ---------------------------------------------------------------------------
// Helper: simulate production media selection
// ---------------------------------------------------------------------------

/**
 * Production media selection logic:
 * - Only assets with publicationStatus === "approved" AND complete provenance can be selected.
 * - Assets missing from manifest cannot be rendered.
 */
function selectProductionMedia(
  manifest: readonly AssetManifestEntry[],
): readonly AssetManifestEntry[] {
  return manifest.filter((asset) => {
    if (asset.publicationStatus !== "approved") return false;
    const provenanceResult = validateAssetProvenance([asset]);
    return provenanceResult.valid;
  });
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 12: Media selection is provenance-complete and accessible", () => {
  it("only approved assets with complete provenance are selected for production", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.array(approvedCompleteEntryArb(), { minLength: 1, maxLength: 5 }),
          fc.array(excludedEntryArb(), { minLength: 0, maxLength: 3 }),
          fc.array(incompleteProvenanceEntryArb(), { minLength: 0, maxLength: 3 }),
        ),
        ([approvedEntries, excludedEntries, incompleteEntries]) => {
          const manifest = [...approvedEntries, ...excludedEntries, ...incompleteEntries];
          const selected = selectProductionMedia(manifest);

          // Every selected asset must have publicationStatus "approved"
          for (const asset of selected) {
            expect(asset.publicationStatus).toBe("approved");
          }

          // Every selected asset must pass provenance validation
          for (const asset of selected) {
            const result = validateAssetProvenance([asset]);
            expect(result.valid).toBe(true);
          }

          // No excluded assets should be in selection
          const excludedIds = new Set(excludedEntries.map((e) => e.assetId));
          for (const asset of selected) {
            expect(excludedIds.has(asset.assetId)).toBe(false);
          }

          // No incomplete-provenance assets should be in selection
          const incompleteIds = new Set(incompleteEntries.map((e) => e.assetId));
          for (const asset of selected) {
            expect(incompleteIds.has(asset.assetId)).toBe(false);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("informative assets have non-empty alt text", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            assetId: fc.uuid(),
            repositoryPath: nonEmptyStringArb.map((s) => `public/assets/${s}`),
            mediaCategory: fc.constantFrom(...MEDIA_CATEGORIES),
            intendedSurfaces: fc.array(fc.constantFrom("page", "metadata", "social-preview"), {
              minLength: 1,
              maxLength: 3,
            }),
            publicationStatus: fc.constant("approved" as const),
            alt: informativeAltArb,
            width: fc.integer({ min: 100, max: 4000 }),
            height: fc.integer({ min: 100, max: 4000 }),
            provenance: validProvenanceArb,
          }),
          { minLength: 1, maxLength: 10 },
        ),
        (manifest) => {
          const result = validateAltBehavior(manifest);
          expect(result.valid).toBe(true);

          // Verify semantic: every informative asset has non-empty alt
          for (const asset of manifest) {
            expect(asset.alt.classification).toBe("informative");
            expect(asset.alt.text.trim().length).toBeGreaterThan(0);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("decorative assets have empty alt text", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            assetId: fc.uuid(),
            repositoryPath: nonEmptyStringArb.map((s) => `public/assets/${s}`),
            mediaCategory: fc.constantFrom(...MEDIA_CATEGORIES),
            intendedSurfaces: fc.array(fc.constantFrom("page", "metadata", "social-preview"), {
              minLength: 1,
              maxLength: 3,
            }),
            publicationStatus: fc.constant("approved" as const),
            alt: decorativeAltArb,
            width: fc.integer({ min: 100, max: 4000 }),
            height: fc.integer({ min: 100, max: 4000 }),
            provenance: validProvenanceArb,
          }),
          { minLength: 1, maxLength: 10 },
        ),
        (manifest) => {
          const result = validateAltBehavior(manifest);
          expect(result.valid).toBe(true);

          // Verify semantic: every decorative asset has empty alt
          for (const asset of manifest) {
            expect(asset.alt.classification).toBe("decorative");
            expect(asset.alt.text).toBe("");
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("incomplete provenance entries are excluded by validateAssetProvenance", () => {
    fc.assert(
      fc.property(
        fc.array(incompleteProvenanceEntryArb(), { minLength: 1, maxLength: 10 }),
        (manifest) => {
          const result = validateAssetProvenance(manifest);
          expect(result.valid).toBe(false);
          expect(result.errors.length).toBeGreaterThan(0);

          // Each error references provenance
          for (const error of result.errors) {
            expect(error.path).toContain("provenance");
          }

          // Production selection must exclude all incomplete entries
          const selected = selectProductionMedia(manifest);
          expect(selected).toHaveLength(0);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("assets missing from manifest cannot be rendered (validateRenderedAssetJoins)", () => {
    fc.assert(
      fc.property(
        fc.array(approvedCompleteEntryArb(), { minLength: 1, maxLength: 5 }),
        fc.array(fc.uuid(), { minLength: 1, maxLength: 3 }),
        (manifestEntries, missingAssetIds) => {
          // Ensure missing IDs are not in the manifest
          const manifestIds = new Set(manifestEntries.map((e) => e.assetId));
          const trulyMissing = missingAssetIds.filter((id) => !manifestIds.has(id));

          if (trulyMissing.length === 0) return; // skip if no truly missing IDs

          // Build content that references missing assets
          const allReferencedIds = [
            ...manifestEntries.map((e) => e.assetId),
            ...trulyMissing,
          ];

          const content: PortfolioContent = {
            person: {
              name: { value: "Justin", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
              positioning: { value: "Developer", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
              biography: { value: "Bio", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
              location: { value: "City", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
              portraitAssetId: "justin-profile" as const,
              email: { value: "test@example.com", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: true },
              github: { value: "https://github.com/test" as `https://${string}`, verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
              linkedin: { value: "https://linkedin.com/in/test" as `https://${string}`, verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
            },
            projects: [
              {
                id: "project-1",
                slug: "project-1",
                publicationStatus: "published",
                nda: false,
                role: { value: "Developer", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
                summary: { value: "Summary", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
                overview: { value: "Overview", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
                technologies: [],
                mediaAssetIds: allReferencedIds,
                projectField: "clay",
              },
            ],
            education: [],
            achievements: [],
            certifications: [],
            skillGroups: [],
            approvals: [],
          } as unknown as PortfolioContent;

          const result = validateRenderedAssetJoins(content, manifestEntries);

          // Should fail because some referenced assets are not in the approved manifest
          expect(result.valid).toBe(false);
          expect(result.errors.length).toBeGreaterThanOrEqual(trulyMissing.length);

          // Errors should reference the missing asset IDs
          for (const missingId of trulyMissing) {
            expect(
              result.errors.some((e) => e.message.includes(missingId)),
            ).toBe(true);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("approved complete manifest with matching content passes all three validators", () => {
    fc.assert(
      fc.property(
        fc.array(approvedCompleteEntryArb(), { minLength: 1, maxLength: 8 }).map(
          (entries) => {
            // Ensure unique asset IDs
            const used = new Set<string>();
            return entries.map((entry, idx) => {
              let id = entry.assetId;
              while (used.has(id)) {
                id = `${entry.assetId}-${idx}`;
              }
              used.add(id);
              return { ...entry, assetId: id };
            });
          },
        ),
        (manifest) => {
          // All approved, all provenance-complete
          const provenanceResult = validateAssetProvenance(manifest);
          expect(provenanceResult.valid).toBe(true);

          const altResult = validateAltBehavior(manifest);
          expect(altResult.valid).toBe(true);

          // Content references only manifest asset IDs
          const assetIds = manifest.map((e) => e.assetId);
          const content: PortfolioContent = {
            person: {
              name: { value: "Justin", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
              positioning: { value: "Developer", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
              biography: { value: "Bio", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
              location: { value: "City", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
              portraitAssetId: "justin-profile" as const,
              email: { value: "test@example.com", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: true },
              github: { value: "https://github.com/test" as `https://${string}`, verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
              linkedin: { value: "https://linkedin.com/in/test" as `https://${string}`, verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
            },
            projects: [
              {
                id: "project-1",
                slug: "project-1",
                publicationStatus: "published",
                nda: false,
                role: { value: "Developer", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
                summary: { value: "Summary", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
                overview: { value: "Overview", verification: "verified", evidence: [{ source: "manual", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
                technologies: [],
                mediaAssetIds: assetIds,
                projectField: "clay",
              },
            ],
            education: [],
            achievements: [],
            certifications: [],
            skillGroups: [],
            approvals: [],
          } as unknown as PortfolioContent;

          const joinResult = validateRenderedAssetJoins(content, manifest);
          expect(joinResult.valid).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("mixed manifest: only approved+complete assets survive production selection", () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.array(approvedCompleteEntryArb(), { minLength: 1, maxLength: 4 }),
          fc.array(excludedEntryArb(), { minLength: 1, maxLength: 3 }),
          fc.array(incompleteProvenanceEntryArb(), { minLength: 1, maxLength: 3 }),
        ),
        ([approvedEntries, excludedEntries, incompleteEntries]) => {
          const manifest = [...approvedEntries, ...excludedEntries, ...incompleteEntries];
          const selected = selectProductionMedia(manifest);

          // Selected count should be at most approvedEntries.length
          expect(selected.length).toBeLessThanOrEqual(approvedEntries.length);

          // All selected must be approved
          for (const asset of selected) {
            expect(asset.publicationStatus).toBe("approved");
          }

          // All selected must have valid provenance
          if (selected.length > 0) {
            const provenanceResult = validateAssetProvenance(selected);
            expect(provenanceResult.valid).toBe(true);
          }

          // None of the excluded entries should appear in selected
          const excludedIds = new Set(excludedEntries.map((e) => e.assetId));
          for (const asset of selected) {
            expect(excludedIds.has(asset.assetId)).toBe(false);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
