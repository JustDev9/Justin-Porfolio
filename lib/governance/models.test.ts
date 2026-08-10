import Ajv, { type ValidateFunction } from "ajv";
import acceptanceReportSchema from "@/schemas/acceptance-report.schema.json";
import assetManifestSchema from "@/schemas/asset-manifest.schema.json";
import publicationApprovalSchema from "@/schemas/publication-approval.schema.json";
import sanitizedContentSchema from "@/schemas/sanitized-content.schema.json";
import verificationManifestSchema from "@/schemas/verification-manifest.schema.json";

const schemas = [
  publicationApprovalSchema,
  assetManifestSchema,
  verificationManifestSchema,
  acceptanceReportSchema,
  sanitizedContentSchema,
];

const approval = {
  id: "profile-publication",
  contentKey: "person.portraitAssetId",
  valueDigest: `sha256:${"a".repeat(64)}`,
  approvedSurfaces: ["page"],
  approver: "Justin O. Del Rosario",
  approvedAt: "2025-01-01T00:00:00.000Z",
  expiresAt: "2026-01-01T00:00:00.000Z",
  status: "approved",
};

const verified = (value: string) => ({
  value,
  verification: "verified",
  evidence: [{ source: "legacy-portfolio", verifiedAt: "2025-01-01T00:00:00.000Z" }],
  sensitive: false,
});

const validators = new Map<string, ValidateFunction>();

beforeAll(() => {
  const ajv = new Ajv({ allErrors: true });
  ajv.addFormat("date-time", /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/);
  ajv.addFormat("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  ajv.addFormat("uri", /^[a-z][a-z0-9+.-]*:\/\//i);
  for (const schema of schemas) ajv.addSchema(schema);
  for (const schema of schemas) {
    validators.set(schema.$id, ajv.getSchema(schema.$id)!);
  }
});

const validates = (id: string, value: unknown) => validators.get(id)!(value);

describe("governance JSON Schemas", () => {
  it("compiles every schema and accepts a current structurally valid approval", () => {
    expect(validators.size).toBe(schemas.length);
    expect(validates("publication-approval.schema.json", [approval])).toBe(true);
  });

  it("rejects malformed digests, surfaces, expiry dates, revocation states, and extra fields", () => {
    const invalidApprovals = [
      { ...approval, valueDigest: "sha256:not-a-digest" },
      { ...approval, approvedSurfaces: ["page", "private-dashboard"] },
      { ...approval, expiresAt: "next Tuesday" },
      { ...approval, status: "active" },
      { ...approval, leakedValue: "must fail closed" },
    ];

    for (const invalid of invalidApprovals) {
      expect(validates("publication-approval.schema.json", [invalid])).toBe(false);
    }
    expect(
      validates("publication-approval.schema.json", [
        { ...approval, status: "revoked", expiresAt: undefined },
      ]),
    ).toBe(true);
  });

  it("requires every provenance subtype's fields and modification declaration", () => {
    const baseAsset = {
      assetId: "project-field",
      repositoryPath: "public/images/project-field.jpg",
      mediaCategory: "image",
      intendedSurfaces: ["/work"],
      publicationStatus: "approved",
      alt: { classification: "decorative", text: "" },
      width: 1200,
      height: 800,
    };
    const validGenerated = {
      ...baseAsset,
      provenance: {
        type: "generated",
        tool: "Local generator",
        generatedAt: "2025-01-01T00:00:00.000Z",
        project: "Meowderer",
        placement: "Work index",
        promptRecord: "data/prompts/project-field.txt",
        humanReview: "passed",
        nonPersonAndNoUnsupportedOutcome: true,
      },
    };

    expect(validates("asset-manifest.schema.json", [validGenerated])).toBe(true);
    expect(
      validates("asset-manifest.schema.json", [
        {
          ...baseAsset,
          provenance: {
            type: "external",
            sourceUrl: "https://example.com/image",
            creator: "Creator",
            licenseName: "Example license",
            licenseUrl: "https://example.com/license",
            retrievedAt: "2025-01-01T00:00:00.000Z",
            attributionText: "Creator / Example license",
            attributionPlacement: "Credits",
            modified: true,
          },
        },
      ]),
    ).toBe(false);
    expect(
      validates("asset-manifest.schema.json", [
        {
          ...validGenerated,
          provenance: { ...validGenerated.provenance, nonPersonAndNoUnsupportedOutcome: false },
        },
      ]),
    ).toBe(false);
  });

  it("enforces criterion IDs, evidence locations, non-watch commands, and revision status", () => {
    const entry = {
      criterionId: "R13.3",
      type: "schema",
      checkId: "schema.manifest",
      command: "npm run check:schema",
      routes: [],
      viewports: [],
      motionModes: ["static"],
      expected: "All manifest records validate",
      artifactPath: "verification/artifacts/schema.json",
      latestStatus: "not-run",
    };

    expect(validates("verification-manifest.schema.json", [entry])).toBe(true);
    for (const invalid of [
      { ...entry, criterionId: "R0.3" },
      { ...entry, criterionId: "R14.1" },
      { ...entry, command: undefined },
      { ...entry, command: "vitest --watch" },
      { ...entry, latestStatus: "passing" },
    ]) {
      expect(validates("verification-manifest.schema.json", [invalid])).toBe(false);
    }
    expect(
      validates("verification-manifest.schema.json", [
        { ...entry, latestStatus: "passing", reviewedRevision: "abc123" },
      ]),
    ).toBe(true);
  });

  it("requires all revision-bound acceptance report fields", () => {
    const summary = {
      status: "passing",
      checkCount: 1,
      passingCount: 1,
      failingCount: 0,
      artifactPaths: ["verification/artifacts/result.json"],
    };
    const report = {
      schemaVersion: "1.0.0",
      timestamp: "2025-01-01T00:00:00.000Z",
      sourceRevision: "abc123",
      environmentId: "ci-windows-node20",
      commandVersions: { node: "20.18.0" },
      commandResults: [
        {
          checkId: "schema.manifest",
          command: "npm run check:schema",
          status: "passing",
          exitCode: 0,
          startedAt: "2025-01-01T00:00:00.000Z",
          completedAt: "2025-01-01T00:00:01.000Z",
          artifactPaths: ["verification/artifacts/schema.json"],
        },
      ],
      criterionStatuses: { "R13.3": "passing" },
      coverage: { routes: ["/"], viewports: ["1280x800"], motionModes: ["static"] },
      accessibility: summary,
      visual: summary,
      performance: summary,
      metadata: summary,
      contentIntegrity: summary,
      assetProvenance: summary,
    };

    expect(validates("acceptance-report.schema.json", report)).toBe(true);
    const { assetProvenance: _omitted, ...missingCategory } = report;
    expect(validates("acceptance-report.schema.json", missingCategory)).toBe(false);
    expect(
      validates("acceptance-report.schema.json", {
        ...report,
        criterionStatuses: { "requirement-13": "passing" },
      }),
    ).toBe(false);
  });

  it("rejects unsafe slugs and verified content without evidence", () => {
    const person = {
      name: verified("Justin O. Del Rosario"),
      positioning: verified("Full-stack developer"),
      biography: verified("Developer biography"),
      location: verified("Olongapo City"),
      portraitAssetId: "justin-profile",
      email: verified("justin@example.com"),
      github: verified("https://github.com/example"),
      linkedin: verified("https://linkedin.com/in/example"),
    };
    const project = {
      id: "meowderer",
      slug: "meowderer",
      publicationStatus: "published",
      nda: false,
      title: verified("Meowderer"),
      role: verified("Frontend Developer"),
      summary: verified("A verified project summary"),
      overview: verified("A verified project overview"),
      technologies: [verified("Next.js")],
      mediaAssetIds: [],
      projectField: "clay",
    };
    const content = {
      person,
      projects: [project],
      education: [],
      achievements: [],
      certifications: [],
      skillGroups: [],
      approvals: [approval],
    };

    expect(validates("sanitized-content.schema.json", content)).toBe(true);
    expect(
      validates("sanitized-content.schema.json", {
        ...content,
        projects: [{ ...project, slug: "../unsafe" }],
      }),
    ).toBe(false);
    expect(
      validates("sanitized-content.schema.json", {
        ...content,
        person: { ...person, name: { ...person.name, evidence: [] } },
      }),
    ).toBe(false);
  });
});