import { describe, it, expect } from "vitest";
import type {
  AssetManifestEntry,
  ContentValue,
  HttpsUrl,
  PortfolioContent,
  ProjectRecord,
  PublicationApproval,
} from "./models";
import {
  validateContentSchema,
  validateAssetManifestSchema,
  validateApprovalsSchema,
  validateSlugUniqueness,
  validateAbsoluteUrlPolicy,
  validateApprovalDigests,
  validateRequiredVerifiedRecords,
  validateNdaExposure,
  validateAssetProvenance,
  validateRenderedAssetJoins,
  validateAltBehavior,
  validateResponsiveSourceLimits,
  validateProfileIdentity,
  scanForSensitiveContent,
  scanForForbiddenClaims,
  validateAll,
} from "./validators";

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

function verified<T>(value: T): ContentValue<T> {
  return {
    value,
    verification: "verified",
    evidence: [{ source: "test-source", verifiedAt: "2025-01-01T00:00:00Z" }],
    sensitive: false,
  };
}

function unverified<T>(value: T): ContentValue<T> {
  return {
    value,
    verification: "unverified",
    evidence: [],
    sensitive: false,
  };
}

function makeProject(overrides: Partial<ProjectRecord> = {}): ProjectRecord {
  return {
    id: "test-project",
    slug: "test-project",
    publicationStatus: "published",
    nda: false,
    title: verified("Test Project"),
    role: verified("Developer"),
    summary: verified("A test project summary"),
    overview: verified("A test project overview"),
    technologies: [verified("TypeScript")],
    mediaAssetIds: [],
    projectField: "clay",
    ...overrides,
  };
}

function makePerson(): PortfolioContent["person"] {
  return {
    name: verified("Justin O. Del Rosario"),
    positioning: verified("Full-stack developer"),
    biography: verified("Developer biography"),
    location: verified("Olongapo City"),
    portraitAssetId: "justin-profile",
    email: verified("justin@example.com"),
    github: verified("https://github.com/JustDev9" as HttpsUrl),
    linkedin: verified("https://linkedin.com/in/example" as HttpsUrl),
  };
}

function makeContent(overrides: Partial<PortfolioContent> = {}): PortfolioContent {
  return {
    person: makePerson(),
    projects: [makeProject()],
    education: [],
    achievements: [],
    certifications: [],
    skillGroups: [],
    approvals: [],
    ...overrides,
  };
}

function makeAsset(overrides: Partial<AssetManifestEntry> = {}): AssetManifestEntry {
  return {
    assetId: "justin-profile",
    repositoryPath: "public/images/profile.jpg",
    mediaCategory: "image",
    intendedSurfaces: ["opening-statement"],
    publicationStatus: "approved",
    alt: { classification: "informative", text: "Justin profile photo" },
    width: 4800,
    height: 3200,
    provenance: {
      type: "owner-supplied",
      publicationApprovalId: "approval-justin-profile",
    },
    ...overrides,
  };
}

function makeApproval(overrides: Partial<PublicationApproval> = {}): PublicationApproval {
  return {
    id: "approval-justin-profile",
    contentKey: "asset:justin-profile",
    valueDigest: `sha256:${"a".repeat(64)}` as `sha256:${string}`,
    approvedSurfaces: ["page"],
    approver: "justin-del-rosario",
    approvedAt: "2024-01-01T00:00:00Z",
    status: "approved",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Schema validation tests
// ---------------------------------------------------------------------------

describe("validateContentSchema", () => {
  it("passes for valid content structure", () => {
    const content = {
      person: {
        name: verified("Justin O. Del Rosario"),
        positioning: verified("Full-stack developer"),
        biography: verified("Developer biography"),
        location: verified("Olongapo City"),
        portraitAssetId: "justin-profile",
        email: verified("justin@example.com"),
        github: verified("https://github.com/example"),
        linkedin: verified("https://linkedin.com/in/example"),
      },
      projects: [],
      education: [],
      achievements: [],
      certifications: [],
      skillGroups: [],
      approvals: [],
    };
    const result = validateContentSchema(content);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("fails for missing required fields", () => {
    const result = validateContentSchema({});
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe("validateAssetManifestSchema", () => {
  it("passes for valid manifest", () => {
    const manifest = [
      {
        assetId: "justin-profile",
        repositoryPath: "public/images/profile.jpg",
        mediaCategory: "image",
        intendedSurfaces: ["opening-statement"],
        publicationStatus: "approved",
        alt: { classification: "informative", text: "Justin profile photo" },
        width: 4800,
        height: 3200,
        provenance: {
          type: "owner-supplied",
          publicationApprovalId: "approval-justin-profile",
        },
      },
    ];
    const result = validateAssetManifestSchema(manifest);
    expect(result.valid).toBe(true);
  });

  it("fails for invalid manifest structure", () => {
    const result = validateAssetManifestSchema([{ assetId: "bad" }]);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe("validateApprovalsSchema", () => {
  it("passes for valid approval array", () => {
    const approvals = [
      {
        id: "approval-justin-profile",
        contentKey: "asset:justin-profile",
        valueDigest: `sha256:${"a".repeat(64)}`,
        approvedSurfaces: ["page"],
        approver: "justin-del-rosario",
        approvedAt: "2024-01-01T00:00:00Z",
        status: "approved",
      },
    ];
    const result = validateApprovalsSchema(approvals);
    expect(result.valid).toBe(true);
  });

  it("fails for malformed approvals", () => {
    const result = validateApprovalsSchema([{ id: "bad" }]);
    expect(result.valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Slug uniqueness tests
// ---------------------------------------------------------------------------

describe("validateSlugUniqueness", () => {
  it("passes when all slugs are unique", () => {
    const projects = [
      makeProject({ slug: "alpha" }),
      makeProject({ slug: "beta" }),
      makeProject({ slug: "gamma" }),
    ];
    const result = validateSlugUniqueness(projects);
    expect(result.valid).toBe(true);
  });

  it("detects duplicate slugs after normalization", () => {
    const projects = [
      makeProject({ slug: "cafe" }),
      makeProject({ slug: "caf\u00e9" }), // café normalizes to cafe via NFKD
    ];
    const result = validateSlugUniqueness(projects);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("Duplicate normalized slug");
  });

  it("detects case-insensitive duplicates", () => {
    const projects = [
      makeProject({ slug: "my-project" }),
      makeProject({ slug: "my-project" }),
    ];
    const result = validateSlugUniqueness(projects);
    expect(result.valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Absolute URL policy tests
// ---------------------------------------------------------------------------

describe("validateAbsoluteUrlPolicy", () => {
  it("passes when all URLs are absolute HTTPS", () => {
    const content = makeContent();
    const result = validateAbsoluteUrlPolicy(content);
    expect(result.valid).toBe(true);
  });

  it("fails for HTTP URLs", () => {
    const content = makeContent({
      person: {
        ...makePerson(),
        github: verified("http://github.com/JustDev9" as HttpsUrl),
      },
    });
    const result = validateAbsoluteUrlPolicy(content);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("absolute HTTPS");
  });

  it("fails for relative URLs", () => {
    const content = makeContent({
      person: {
        ...makePerson(),
        github: verified("/github/JustDev9" as HttpsUrl),
      },
    });
    const result = validateAbsoluteUrlPolicy(content);
    expect(result.valid).toBe(false);
  });

  it("fails for project non-HTTPS URLs", () => {
    const content = makeContent({
      projects: [
        makeProject({
          sourceUrl: verified("http://github.com/test" as HttpsUrl),
        }),
      ],
    });
    const result = validateAbsoluteUrlPolicy(content);
    expect(result.valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Approval digests tests
// ---------------------------------------------------------------------------

describe("validateApprovalDigests", () => {
  it("passes for valid sha256 digests", () => {
    const result = validateApprovalDigests([makeApproval()]);
    expect(result.valid).toBe(true);
  });

  it("fails for invalid digest format", () => {
    const result = validateApprovalDigests([
      makeApproval({ valueDigest: "sha256:not-valid" as `sha256:${string}` }),
    ]);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("sha256:[64 hex chars]");
  });

  it("fails for non-sha256 prefix", () => {
    const result = validateApprovalDigests([
      makeApproval({ valueDigest: `md5:${"a".repeat(64)}` as `sha256:${string}` }),
    ]);
    expect(result.valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Required verified records tests
// ---------------------------------------------------------------------------

describe("validateRequiredVerifiedRecords", () => {
  it("passes when all required fields are verified with evidence", () => {
    const content = makeContent();
    const result = validateRequiredVerifiedRecords(content);
    expect(result.valid).toBe(true);
  });

  it("fails when person fields are unverified", () => {
    const content = makeContent({
      person: {
        ...makePerson(),
        name: unverified("Justin"),
      },
    });
    const result = validateRequiredVerifiedRecords(content);
    expect(result.valid).toBe(false);
    expect(result.errors[0].path).toBe("person.name");
  });

  it("fails when verified field has no evidence", () => {
    const content = makeContent({
      person: {
        ...makePerson(),
        name: {
          value: "Justin",
          verification: "verified",
          evidence: [],
          sensitive: false,
        },
      },
    });
    const result = validateRequiredVerifiedRecords(content);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("at least one evidence entry");
  });
});

// ---------------------------------------------------------------------------
// NDA exposure tests
// ---------------------------------------------------------------------------

describe("validateNdaExposure", () => {
  it("passes when NDA projects do not expose sensitive fields", () => {
    const content = makeContent({
      projects: [makeProject({ nda: true })],
    });
    const result = validateNdaExposure(content);
    expect(result.valid).toBe(true);
  });

  it("fails when NDA project exposes context", () => {
    const content = makeContent({
      projects: [
        makeProject({
          nda: true,
          context: verified("Secret context details"),
        }),
      ],
    });
    const result = validateNdaExposure(content);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("context");
  });

  it("fails when NDA project exposes approach", () => {
    const content = makeContent({
      projects: [
        makeProject({
          nda: true,
          approach: verified("Secret approach details"),
        }),
      ],
    });
    const result = validateNdaExposure(content);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("approach");
  });

  it("fails when NDA project exposes outcomeOrStatus", () => {
    const content = makeContent({
      projects: [
        makeProject({
          nda: true,
          outcomeOrStatus: verified("Secret outcome"),
        }),
      ],
    });
    const result = validateNdaExposure(content);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("outcome");
  });

  it("allows non-NDA projects to have context/approach/outcome", () => {
    const content = makeContent({
      projects: [
        makeProject({
          nda: false,
          context: verified("Some context"),
          approach: verified("Some approach"),
          outcomeOrStatus: verified("Some outcome"),
        }),
      ],
    });
    const result = validateNdaExposure(content);
    expect(result.valid).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Asset provenance tests
// ---------------------------------------------------------------------------

describe("validateAssetProvenance", () => {
  it("passes for valid owner-supplied provenance", () => {
    const result = validateAssetProvenance([makeAsset()]);
    expect(result.valid).toBe(true);
  });

  it("passes for valid external provenance", () => {
    const asset = makeAsset({
      provenance: {
        type: "external",
        sourceUrl: "https://example.com/image.jpg" as HttpsUrl,
        creator: "Photographer",
        licenseName: "Unsplash",
        licenseUrl: "https://unsplash.com/license" as HttpsUrl,
        retrievedAt: "2025-01-01T00:00:00Z",
        attributionText: "Photo by Photographer",
        attributionPlacement: "Credits page",
        modified: false,
      },
    });
    const result = validateAssetProvenance([asset]);
    expect(result.valid).toBe(true);
  });

  it("passes for valid generated provenance", () => {
    const asset = makeAsset({
      provenance: {
        type: "generated",
        tool: "DALL-E 3",
        generatedAt: "2025-01-01T00:00:00Z",
        project: "Meowderer",
        placement: "Hero section",
        promptRecord: "data/prompts/hero.txt",
        humanReview: "passed",
        nonPersonAndNoUnsupportedOutcome: true,
      },
    });
    const result = validateAssetProvenance([asset]);
    expect(result.valid).toBe(true);
  });

  it("passes for valid authored provenance", () => {
    const asset = makeAsset({
      provenance: {
        type: "authored",
        creator: "Justin",
        createdAt: "2025-01-01T00:00:00Z",
        project: "Meowderer",
        placement: "Project card",
        sourceFilePath: "public/images/authored.png",
      },
    });
    const result = validateAssetProvenance([asset]);
    expect(result.valid).toBe(true);
  });

  it("fails for modified external without modificationDescription", () => {
    const asset = makeAsset({
      provenance: {
        type: "external",
        sourceUrl: "https://example.com/image.jpg" as HttpsUrl,
        creator: "Photographer",
        licenseName: "Unsplash",
        licenseUrl: "https://unsplash.com/license" as HttpsUrl,
        retrievedAt: "2025-01-01T00:00:00Z",
        attributionText: "Photo by Photographer",
        attributionPlacement: "Credits page",
        modified: true,
      } as AssetManifestEntry["provenance"],
    });
    const result = validateAssetProvenance([asset]);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("modificationDescription");
  });

  it("fails for generated with nonPersonAndNoUnsupportedOutcome not true", () => {
    const asset = makeAsset({
      provenance: {
        type: "generated",
        tool: "DALL-E 3",
        generatedAt: "2025-01-01T00:00:00Z",
        project: "Meowderer",
        placement: "Hero",
        promptRecord: "data/prompts/hero.txt",
        humanReview: "passed",
        nonPersonAndNoUnsupportedOutcome: false,
      } as unknown as AssetManifestEntry["provenance"],
    });
    const result = validateAssetProvenance([asset]);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("nonPersonAndNoUnsupportedOutcome");
  });
});

// ---------------------------------------------------------------------------
// Rendered-asset join tests
// ---------------------------------------------------------------------------

describe("validateRenderedAssetJoins", () => {
  it("passes when all referenced assets exist and are approved", () => {
    const content = makeContent({
      projects: [makeProject({ mediaAssetIds: ["justin-profile"] })],
    });
    const manifest = [makeAsset()];
    const result = validateRenderedAssetJoins(content, manifest);
    expect(result.valid).toBe(true);
  });

  it("fails when referenced asset is not in manifest", () => {
    const content = makeContent({
      projects: [makeProject({ mediaAssetIds: ["nonexistent-asset"] })],
    });
    const manifest = [makeAsset()];
    const result = validateRenderedAssetJoins(content, manifest);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("nonexistent-asset");
  });

  it("fails when referenced asset is excluded", () => {
    const content = makeContent({
      projects: [makeProject({ mediaAssetIds: ["justin-profile"] })],
    });
    const manifest = [makeAsset({ publicationStatus: "excluded" })];
    const result = validateRenderedAssetJoins(content, manifest);
    expect(result.valid).toBe(false);
  });

  it("passes when projects have no media assets", () => {
    const content = makeContent();
    const result = validateRenderedAssetJoins(content, []);
    expect(result.valid).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Alt text behavior tests
// ---------------------------------------------------------------------------

describe("validateAltBehavior", () => {
  it("passes for informative assets with non-empty alt text", () => {
    const manifest = [makeAsset()];
    const result = validateAltBehavior(manifest);
    expect(result.valid).toBe(true);
  });

  it("passes for decorative assets with empty alt text", () => {
    const manifest = [
      makeAsset({ alt: { classification: "decorative", text: "" } }),
    ];
    const result = validateAltBehavior(manifest);
    expect(result.valid).toBe(true);
  });

  it("fails for informative assets with empty alt text", () => {
    const manifest = [
      makeAsset({ alt: { classification: "informative", text: "" } }),
    ];
    const result = validateAltBehavior(manifest);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("non-empty alt text");
  });

  it("fails for decorative assets with non-empty alt text", () => {
    const manifest = [
      makeAsset({
        alt: { classification: "decorative", text: "should be empty" } as unknown as AssetManifestEntry["alt"],
      }),
    ];
    const result = validateAltBehavior(manifest);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("empty string alt text");
  });
});

// ---------------------------------------------------------------------------
// Responsive source limits tests
// ---------------------------------------------------------------------------

describe("validateResponsiveSourceLimits", () => {
  it("passes when responsive variants are within limits", () => {
    const manifest = [
      makeAsset({
        responsiveVariants: [
          { path: "public/images/profile-640.jpg", width: 640 },
          { path: "public/images/profile-1280.jpg", width: 1280 },
        ],
      }),
    ];
    const result = validateResponsiveSourceLimits(manifest);
    expect(result.valid).toBe(true);
  });

  it("passes for assets without responsive variants", () => {
    const manifest = [makeAsset({ responsiveVariants: undefined })];
    const result = validateResponsiveSourceLimits(manifest);
    expect(result.valid).toBe(true);
  });

  it("passes when large variants are above 640px", () => {
    const manifest = [
      makeAsset({
        responsiveVariants: [
          { path: "public/images/profile-640.jpg", width: 640 },
          { path: "public/images/profile-1920.jpg", width: 1920 },
        ],
      }),
    ];
    const result = validateResponsiveSourceLimits(manifest);
    expect(result.valid).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Profile identity tests
// ---------------------------------------------------------------------------

describe("validateProfileIdentity", () => {
  it("passes when portraitAssetId is justin-profile and asset exists approved", () => {
    const content = makeContent();
    const manifest = [makeAsset()];
    const result = validateProfileIdentity(content, manifest);
    expect(result.valid).toBe(true);
  });

  it("fails when justin-profile asset is not in manifest", () => {
    const content = makeContent();
    const manifest = [makeAsset({ assetId: "other-asset" })];
    const result = validateProfileIdentity(content, manifest);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("justin-profile");
  });

  it("fails when justin-profile asset is excluded", () => {
    const content = makeContent();
    const manifest = [makeAsset({ publicationStatus: "excluded" })];
    const result = validateProfileIdentity(content, manifest);
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("approved");
  });
});

// ---------------------------------------------------------------------------
// Sensitive content scanner tests
// ---------------------------------------------------------------------------

describe("scanForSensitiveContent", () => {
  it("passes for output without sensitive data", () => {
    const result = scanForSensitiveContent("Hello, this is a clean portfolio page.");
    expect(result.valid).toBe(true);
  });

  it("detects phone number patterns", () => {
    const result = scanForSensitiveContent(
      "Contact me at 0926 116 2058 for inquiries",
    );
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("phone number");
    // Must not echo the actual value
    expect(result.errors[0].message).not.toContain("0926 116 2058");
  });

  it("detects date of birth patterns", () => {
    const result = scanForSensitiveContent(
      "Born on October 10, 2005 in the Philippines",
    );
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("date of birth");
    // Must not echo the actual value
    expect(result.errors[0].message).not.toContain("October 10, 2005");
  });

  it("detects phone numbers without spaces", () => {
    const result = scanForSensitiveContent("Phone: 09261162058");
    expect(result.valid).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Forbidden claims scanner tests
// ---------------------------------------------------------------------------

describe("scanForForbiddenClaims", () => {
  it("passes for output without forbidden claims", () => {
    const result = scanForForbiddenClaims(
      "I built a web application using React and Next.js.",
    );
    expect(result.valid).toBe(true);
  });

  it("detects fabricated metrics", () => {
    const result = scanForForbiddenClaims(
      "Improved performance by 50% increase in speed",
    );
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("fabricated metric");
  });

  it("detects unverified testimonials", () => {
    const result = scanForForbiddenClaims(
      "The client said the work was amazing",
    );
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("testimonial");
  });

  it("detects unverified partnerships", () => {
    const result = scanForForbiddenClaims(
      "Partnered with Google to deliver the solution",
    );
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("partnership");
  });

  it("detects unverified award claims", () => {
    const result = scanForForbiddenClaims(
      "Won the Best Developer Award at the conference",
    );
    expect(result.valid).toBe(false);
    expect(result.errors[0].message).toContain("award");
  });

  it("does not echo the forbidden content in error messages", () => {
    const result = scanForForbiddenClaims(
      "Partnered with Google to deliver the solution",
    );
    expect(result.errors[0].message).not.toContain("Google");
  });
});

// ---------------------------------------------------------------------------
// Aggregate validator tests
// ---------------------------------------------------------------------------

describe("validateAll", () => {
  it("passes when all validators pass", () => {
    const content = makeContent();
    const manifest = [makeAsset()];
    const approvals = [makeApproval()];
    const result = validateAll(content, manifest, approvals);
    expect(result.valid).toBe(true);
  });

  it("aggregates errors from multiple validators", () => {
    const content = makeContent({
      person: {
        ...makePerson(),
        github: verified("http://not-https.com" as HttpsUrl),
        name: unverified("Justin"),
      },
    });
    const manifest = [makeAsset({ publicationStatus: "excluded" })];
    const approvals = [
      makeApproval({ valueDigest: "sha256:bad" as `sha256:${string}` }),
    ];
    const result = validateAll(content, manifest, approvals);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(1);
  });
});
