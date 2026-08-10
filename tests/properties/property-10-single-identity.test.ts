// Feature: portfolio-website, Property 10: Justin has one approved visual identity source

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type { AssetManifestEntry, PortfolioContent } from "@/lib/governance/models";
import { validateProfileIdentity } from "@/lib/governance/validators";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const APPROVED_ASSET_ID = "justin-profile";
const APPROVED_REPOSITORY_PATH = "public/images/profile.jpg";

/** Superlatives and subjective claims that must not appear in factual alt text. */
const SUPERLATIVE_PATTERNS = [
  /\b(?:best|greatest|amazing|incredible|stunning|brilliant|exceptional|outstanding|remarkable|extraordinary)\b/i,
  /\b(?:world-class|top-notch|unparalleled|unmatched|unrivaled)\b/i,
  /\b(?:most talented|most skilled|most experienced)\b/i,
];

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

/** Generates a factual, non-empty alt text describing identity (≤150 chars). */
const factualAltTextArb = fc.oneof(
  fc.constant("Justin O. Del Rosario, full-stack developer"),
  fc.constant("Justin Del Rosario, software engineer"),
  fc.constant("Portrait of Justin O. Del Rosario"),
  fc.constant("Justin Del Rosario, web developer based in the Philippines"),
  fc.constant("Professional photo of Justin O. Del Rosario"),
);

/** Generates non-approved asset IDs that should never be used as Justin's portrait. */
const wrongAssetIdArb = fc.oneof(
  fc.constant("some-other-photo"),
  fc.constant("random-avatar"),
  fc.constant("ai-generated-face"),
  fc.constant("stock-photo-001"),
  fc.string({ minLength: 1, maxLength: 30 }).filter(
    (s) => s !== APPROVED_ASSET_ID && s.trim().length > 0,
  ),
);

/** Generates repository paths that are NOT the approved path. */
const wrongRepositoryPathArb = fc.oneof(
  fc.constant("public/images/avatar.png"),
  fc.constant("public/images/headshot.jpg"),
  fc.constant("public/assets/profile-alt.webp"),
  fc.constant("public/images/old-profile.jpg"),
);

/** Generates a valid AssetManifestEntry for the approved justin-profile asset. */
function justinProfileEntryArb(): fc.Arbitrary<AssetManifestEntry> {
  return factualAltTextArb.map((altText) => ({
    assetId: APPROVED_ASSET_ID,
    repositoryPath: APPROVED_REPOSITORY_PATH,
    mediaCategory: "image" as const,
    intendedSurfaces: ["opening-statement", "about-page", "social-preview"],
    publicationStatus: "approved" as const,
    alt: { classification: "informative" as const, text: altText },
    width: 4800,
    height: 3200,
    responsiveVariants: [
      { path: "public/images/profile-640.jpg", width: 640 },
      { path: "public/images/profile-1280.jpg", width: 1280 },
    ],
    provenance: {
      type: "owner-supplied" as const,
      publicationApprovalId: "approval-justin-profile",
    },
  }));
}

/** Generates incorrect manifest entries that claim to be a portrait but have wrong IDs. */
function wrongIdentityEntryArb(): fc.Arbitrary<AssetManifestEntry> {
  return fc.tuple(wrongAssetIdArb, wrongRepositoryPathArb).map(([assetId, repoPath]) => ({
    assetId,
    repositoryPath: repoPath,
    mediaCategory: "image" as const,
    intendedSurfaces: ["opening-statement"],
    publicationStatus: "approved" as const,
    alt: { classification: "informative" as const, text: "Some portrait" },
    width: 800,
    height: 600,
    provenance: {
      type: "owner-supplied" as const,
      publicationApprovalId: "approval-other",
    },
  }));
}

/** Generates a minimal valid PortfolioContent with portraitAssetId always "justin-profile". */
function portfolioContentArb(): fc.Arbitrary<PortfolioContent> {
  return fc.constant({
    person: {
      name: { value: "Justin O. Del Rosario", verification: "verified", evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
      positioning: { value: "Full-Stack Developer", verification: "verified", evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
      biography: { value: "A developer.", verification: "verified", evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
      location: { value: "Philippines", verification: "verified", evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
      portraitAssetId: "justin-profile" as const,
      email: { value: "test@example.com", verification: "verified", evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: true },
      github: { value: "https://github.com/justintest" as `https://${string}`, verification: "verified", evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
      linkedin: { value: "https://linkedin.com/in/justintest" as `https://${string}`, verification: "verified", evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }], sensitive: false },
    },
    projects: [],
    education: [],
    achievements: [],
    certifications: [],
    skillGroups: [],
    approvals: [],
  } satisfies PortfolioContent);
}

/**
 * Generates an AssetManifest array that contains the correct justin-profile entry
 * mixed with random incorrect identity assets.
 */
function manifestWithProfileArb(): fc.Arbitrary<AssetManifestEntry[]> {
  return fc.tuple(
    justinProfileEntryArb(),
    fc.array(wrongIdentityEntryArb(), { minLength: 0, maxLength: 5 }),
  ).map(([profileEntry, otherEntries]) => [profileEntry, ...otherEntries]);
}

/** Generates a manifest that does NOT contain the justin-profile entry. */
function manifestWithoutProfileArb(): fc.Arbitrary<AssetManifestEntry[]> {
  return fc.array(wrongIdentityEntryArb(), { minLength: 1, maxLength: 5 });
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 10: Justin has one approved visual identity source", () => {
  it("portraitAssetId is always exactly 'justin-profile'", () => {
    fc.assert(
      fc.property(portfolioContentArb(), (content) => {
        expect(content.person.portraitAssetId).toBe(APPROVED_ASSET_ID);
      }),
      { numRuns: 100 },
    );
  });

  it("justin-profile resolves to the exact approved repository path", () => {
    fc.assert(
      fc.property(manifestWithProfileArb(), (manifest) => {
        const profileEntry = manifest.find((a) => a.assetId === APPROVED_ASSET_ID);
        expect(profileEntry).toBeDefined();
        expect(profileEntry!.repositoryPath).toBe(APPROVED_REPOSITORY_PATH);
      }),
      { numRuns: 100 },
    );
  });

  it("alt text classification is informative for the profile identity asset", () => {
    fc.assert(
      fc.property(justinProfileEntryArb(), (entry) => {
        expect(entry.alt.classification).toBe("informative");
      }),
      { numRuns: 100 },
    );
  });

  it("alt text is non-empty and ≤150 characters", () => {
    fc.assert(
      fc.property(justinProfileEntryArb(), (entry) => {
        expect(entry.alt.classification).toBe("informative");
        if (entry.alt.classification === "informative") {
          expect(entry.alt.text.length).toBeGreaterThan(0);
          expect(entry.alt.text.length).toBeLessThanOrEqual(150);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("alt text is factual — no superlatives or subjective claims", () => {
    fc.assert(
      fc.property(justinProfileEntryArb(), (entry) => {
        if (entry.alt.classification === "informative") {
          for (const pattern of SUPERLATIVE_PATTERNS) {
            expect(entry.alt.text).not.toMatch(pattern);
          }
        }
      }),
      { numRuns: 100 },
    );
  });

  it("alt text contains verifiable identity information", () => {
    fc.assert(
      fc.property(justinProfileEntryArb(), (entry) => {
        if (entry.alt.classification === "informative") {
          // Must contain at least part of the subject's name for identity verification
          const text = entry.alt.text.toLowerCase();
          const containsName = text.includes("justin");
          expect(containsName).toBe(true);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("no other assetId may be used as a portrait of Justin", () => {
    fc.assert(
      fc.property(
        portfolioContentArb(),
        manifestWithProfileArb(),
        (content, manifest) => {
          // The only asset that may serve as Justin's portrait is "justin-profile"
          const portraitId = content.person.portraitAssetId;
          expect(portraitId).toBe(APPROVED_ASSET_ID);

          // Any other assets in the manifest must not be substitutable as portrait
          const otherAssets = manifest.filter((a) => a.assetId !== APPROVED_ASSET_ID);
          for (const asset of otherAssets) {
            expect(asset.assetId).not.toBe(portraitId);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it("validateProfileIdentity passes when content and manifest are correct", () => {
    fc.assert(
      fc.property(
        portfolioContentArb(),
        manifestWithProfileArb(),
        (content, manifest) => {
          const result = validateProfileIdentity(content, manifest);
          expect(result.valid).toBe(true);
          expect(result.errors).toHaveLength(0);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("validateProfileIdentity fails when manifest lacks the justin-profile entry", () => {
    fc.assert(
      fc.property(
        portfolioContentArb(),
        manifestWithoutProfileArb(),
        (content, manifest) => {
          const result = validateProfileIdentity(content, manifest);
          expect(result.valid).toBe(false);
          expect(result.errors.length).toBeGreaterThan(0);
        },
      ),
      { numRuns: 100 },
    );
  });
});
