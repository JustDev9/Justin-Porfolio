/**
 * Task 4.5 — Governance edge-case unit tests
 *
 * Concrete edge examples complementary to the property suites.
 * Covers: approval expiry/revocation/digest mismatch, invalid URLs/slugs,
 * title-less projects, unavailable links, NDA projection, profile identity,
 * media without manifest entry.
 *
 * Requirements traced: 1.6, 1.7, 1.8, 1.11, 3.5, 3.6, 3.7, 3.10, 3.11,
 * 4.7, 4.8, 4.9, 6.11, 6.14, 8.3, 10.4, 10.5, 13.8
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import type {
  ContentValue,
  PublicationApproval,
  PortfolioContent,
  ProjectRecord,
  AssetManifestEntry,
  PersonRecord,
} from "@/lib/governance/models";
import {
  selectPublicValue,
  computeDigest,
  selectPublishedProjects,
  buildPublicRouteGraph,
  assertStablePublishedSlugs,
} from "@/lib/governance/selectors";
import {
  validateProfileIdentity,
  validateRenderedAssetJoins,
  validateAbsoluteUrlPolicy,
} from "@/lib/governance/validators";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const NOW = new Date("2025-06-15T12:00:00.000Z");
const YESTERDAY = new Date("2025-06-14T12:00:00.000Z").toISOString();
const TOMORROW = new Date("2025-06-16T12:00:00.000Z").toISOString();
const LAST_WEEK = new Date("2025-06-08T12:00:00.000Z").toISOString();

function cv<T>(value: T, opts: Partial<ContentValue<T>> = {}): ContentValue<T> {
  return {
    value,
    verification: "verified",
    evidence: [{ source: "test", verifiedAt: YESTERDAY }],
    sensitive: false,
    ...opts,
  };
}

function sensitiveCV(value: string): ContentValue<string> {
  return cv(value, { sensitive: true });
}

function makeApproval(
  contentKey: string,
  value: unknown,
  overrides: Partial<PublicationApproval> = {},
): PublicationApproval {
  return {
    id: `approval-${contentKey}`,
    contentKey,
    valueDigest: computeDigest(value),
    approvedSurfaces: ["page"],
    approver: "test-harness",
    approvedAt: YESTERDAY,
    status: "approved",
    expiresAt: TOMORROW,
    ...overrides,
  };
}

function makeProject(overrides: Partial<ProjectRecord> = {}): ProjectRecord {
  return {
    id: "proj-1",
    slug: "test-project",
    publicationStatus: "published",
    nda: false,
    title: cv("Test Project"),
    role: cv("Developer"),
    summary: cv("A test project"),
    overview: cv("Overview text"),
    technologies: [cv("TypeScript"), cv("React")],
    mediaAssetIds: [],
    projectField: "clay",
    ...overrides,
  };
}

function makePerson(): PersonRecord {
  return {
    name: cv("Justin Del Rosario"),
    positioning: cv("Full-stack Developer"),
    biography: cv("Software engineer"),
    location: cv("Philippines"),
    portraitAssetId: "justin-profile",
    email: cv("justin@example.com"),
    github: cv("https://github.com/justindr" as `https://${string}`),
    linkedin: cv("https://linkedin.com/in/justindr" as `https://${string}`),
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

// ---------------------------------------------------------------------------
// Test: Approval expiry excludes value
// ---------------------------------------------------------------------------

describe("Governance Edge Cases", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Approval expiry", () => {
    it("excludes value when approval has expired", () => {
      const value = "Sensitive biography text";
      const content = sensitiveCV(value);
      const expiredApproval = makeApproval("person.biography", value, {
        expiresAt: LAST_WEEK, // expired a week ago
      });

      const result = selectPublicValue(
        "person.biography",
        content,
        "page",
        [expiredApproval],
        NOW,
      );

      expect(result).toBeUndefined();
    });
  });

  // ---------------------------------------------------------------------------
  // Test: Approval revocation excludes value
  // ---------------------------------------------------------------------------

  describe("Approval revocation", () => {
    it("excludes value when approval status is revoked", () => {
      const value = "Confidential client name";
      const content = sensitiveCV(value);
      const revokedApproval = makeApproval("projects.proj-1.context", value, {
        status: "revoked",
      });

      const result = selectPublicValue(
        "projects.proj-1.context",
        content,
        "page",
        [revokedApproval],
        NOW,
      );

      expect(result).toBeUndefined();
    });
  });

  // ---------------------------------------------------------------------------
  // Test: Digest mismatch excludes value
  // ---------------------------------------------------------------------------

  describe("Digest mismatch", () => {
    it("excludes value when approval digest does not match content value", () => {
      const value = "Current role description";
      const content = sensitiveCV(value);
      const mismatchedApproval = makeApproval("projects.proj-1.role", "Old role description", {
        // digest computed for a different value
      });

      const result = selectPublicValue(
        "projects.proj-1.role",
        content,
        "page",
        [mismatchedApproval],
        NOW,
      );

      expect(result).toBeUndefined();
    });
  });

  // ---------------------------------------------------------------------------
  // Test: Invalid (non-HTTPS) URLs are rejected
  // ---------------------------------------------------------------------------

  describe("Invalid URL rejection", () => {
    it("rejects HTTP URLs in content URL fields", () => {
      const content = makeContent({
        person: {
          ...makePerson(),
          github: cv("http://github.com/justindr" as unknown as `https://${string}`),
        },
      });

      const result = validateAbsoluteUrlPolicy(content);

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].message).toContain("HTTPS");
    });

    it("rejects relative URLs in content URL fields", () => {
      const content = makeContent({
        person: {
          ...makePerson(),
          linkedin: cv("/in/justindr" as unknown as `https://${string}`),
        },
      });

      const result = validateAbsoluteUrlPolicy(content);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.path === "person.linkedin")).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Test: Invalid slugs (uppercase, special chars) throw
  // ---------------------------------------------------------------------------

  describe("Invalid slug validation", () => {
    it("throws for slugs with uppercase characters", () => {
      const projects: ProjectRecord[] = [
        makeProject({ slug: "My-Project" }),
      ];

      expect(() => assertStablePublishedSlugs(projects)).toThrow(
        /invalid or unstable slug/,
      );
    });

    it("throws for slugs with special characters", () => {
      const projects: ProjectRecord[] = [
        makeProject({ slug: "project@v2!" }),
      ];

      expect(() => assertStablePublishedSlugs(projects)).toThrow(
        /invalid or unstable slug/,
      );
    });

    it("throws for slugs with spaces", () => {
      const projects: ProjectRecord[] = [
        makeProject({ slug: "my project" }),
      ];

      expect(() => assertStablePublishedSlugs(projects)).toThrow(
        /invalid or unstable slug/,
      );
    });

    it("accepts valid lowercase-with-hyphens slugs", () => {
      const projects: ProjectRecord[] = [
        makeProject({ slug: "valid-project-name" }),
      ];

      expect(() => assertStablePublishedSlugs(projects)).not.toThrow();
    });
  });

  // ---------------------------------------------------------------------------
  // Test: Title-less projects use fallback rendering
  // ---------------------------------------------------------------------------

  describe("Title-less project fallback", () => {
    it("published project without title produces undefined title in public projection", () => {
      const content = makeContent({
        projects: [makeProject({ title: undefined })],
      });

      const [project] = selectPublishedProjects(content, "page", { now: NOW });

      expect(project.kind).toBe("standard");
      if (project.kind === "standard") {
        expect(project.title).toBeUndefined();
      }
    });
  });

  // ---------------------------------------------------------------------------
  // Test: Unavailable links render correct state
  // ---------------------------------------------------------------------------

  describe("Unavailable links", () => {
    it("project without sourceUrl produces unavailable public link", () => {
      const content = makeContent({
        projects: [makeProject({ sourceUrl: undefined })],
      });

      const [project] = selectPublishedProjects(content, "page", { now: NOW });

      expect(project.kind).toBe("standard");
      if (project.kind === "standard") {
        expect(project.source.availability).toBe("unavailable");
        expect(project.source.href).toBeUndefined();
      }
    });

    it("project with non-HTTPS URL produces unavailable public link", () => {
      const content = makeContent({
        projects: [
          makeProject({
            sourceUrl: cv("http://example.com/repo" as unknown as `https://${string}`),
          }),
        ],
      });

      const [project] = selectPublishedProjects(content, "page", { now: NOW });

      if (project.kind === "standard") {
        expect(project.source.availability).toBe("unavailable");
      }
    });
  });

  // ---------------------------------------------------------------------------
  // Test: NDA projection hides forbidden fields
  // ---------------------------------------------------------------------------

  describe("NDA projection", () => {
    it("NDA project exposes only allowlisted fields", () => {
      const ndaProject = makeProject({
        id: "proj-nda",
        slug: "confidential-client",
        nda: true,
        title: cv("Secret Project"),
        context: cv("Internal architecture details"),
        approach: cv("Proprietary algorithm"),
        outcomeOrStatus: cv("Revenue increased 50%"),
        technologyCategory: cv("Cloud Infrastructure"),
        ndaLimitation: cv("Details under NDA"),
      });

      const content = makeContent({ projects: [ndaProject] });
      const [project] = selectPublishedProjects(content, "page", { now: NOW });

      expect(project.kind).toBe("nda");
      if (project.kind === "nda") {
        // Allowed fields
        expect(project.role).toBeDefined();
        expect(project.technologyCategory).toBeDefined();
        expect(project.ndaLimitation).toBeDefined();

        // Forbidden fields must not exist on NDA projection type
        expect("title" in project).toBe(false);
        expect("context" in project).toBe(false);
        expect("approach" in project).toBe(false);
        expect("outcomeOrStatus" in project).toBe(false);
        expect("source" in project).toBe(false);
        expect("live" in project).toBe(false);
      }
    });
  });

  // ---------------------------------------------------------------------------
  // Test: Profile identity validates correctly
  // ---------------------------------------------------------------------------

  describe("Profile identity", () => {
    it("passes when portraitAssetId matches and asset is approved", () => {
      const content = makeContent();
      const manifest: AssetManifestEntry[] = [
        {
          assetId: "justin-profile",
          repositoryPath: "/public/images/justin-profile.webp",
          mediaCategory: "image",
          intendedSurfaces: ["page"],
          publicationStatus: "approved",
          alt: { classification: "informative", text: "Justin Del Rosario" },
          width: 400,
          height: 400,
          provenance: {
            type: "owner-supplied",
            publicationApprovalId: "approval-portrait",
          },
        },
      ];

      const result = validateProfileIdentity(content, manifest);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("fails when portraitAssetId is not justin-profile", () => {
      const content = makeContent({
        person: {
          ...makePerson(),
          portraitAssetId: "wrong-id" as unknown as "justin-profile",
        },
      });
      const manifest: AssetManifestEntry[] = [];

      const result = validateProfileIdentity(content, manifest);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.path === "person.portraitAssetId")).toBe(true);
    });

    it("fails when profile asset is missing from manifest", () => {
      const content = makeContent();
      const manifest: AssetManifestEntry[] = [];

      const result = validateProfileIdentity(content, manifest);

      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.message.includes("must exist"))).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Test: Media without manifest entry is excluded
  // ---------------------------------------------------------------------------

  describe("Media without manifest entry", () => {
    it("flags project media asset ID not present in approved manifest", () => {
      const content = makeContent({
        projects: [makeProject({ mediaAssetIds: ["missing-asset-001"] })],
      });
      const manifest: AssetManifestEntry[] = [];

      const result = validateRenderedAssetJoins(content, manifest);

      expect(result.valid).toBe(false);
      expect(
        result.errors.some((e) => e.message.includes("missing-asset-001")),
      ).toBe(true);
    });

    it("flags asset that exists in manifest but is not approved", () => {
      const content = makeContent({
        projects: [makeProject({ mediaAssetIds: ["excluded-asset"] })],
      });
      const manifest: AssetManifestEntry[] = [
        {
          assetId: "excluded-asset",
          repositoryPath: "/public/images/excluded.webp",
          mediaCategory: "image",
          intendedSurfaces: ["page"],
          publicationStatus: "excluded", // not approved
          alt: { classification: "informative", text: "Test" },
          width: 800,
          height: 600,
          provenance: {
            type: "owner-supplied",
            publicationApprovalId: "approval-x",
          },
        },
      ];

      const result = validateRenderedAssetJoins(content, manifest);

      expect(result.valid).toBe(false);
      expect(
        result.errors.some((e) => e.message.includes("excluded-asset")),
      ).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // Test: Route graph with valid slugs
  // ---------------------------------------------------------------------------

  describe("Route graph construction", () => {
    it("builds correct route graph from published projects", () => {
      const content = makeContent({
        projects: [
          makeProject({ id: "p1", slug: "alpha-project" }),
          makeProject({ id: "p2", slug: "beta-project" }),
        ],
      });

      const graph = buildPublicRouteGraph(content);

      expect(graph.topLevelRoutes).toEqual(["/", "/work", "/about", "/contact"]);
      expect(graph.projectSlugs).toEqual(["alpha-project", "beta-project"]);
      expect(graph.caseStudyRoutes).toEqual(["/work/alpha-project", "/work/beta-project"]);
      expect(graph.projectIdsBySlug["alpha-project"]).toBe("p1");
      expect(graph.projectIdsBySlug["beta-project"]).toBe("p2");
    });

    it("excludes unpublished projects from route graph", () => {
      const content = makeContent({
        projects: [
          makeProject({ id: "p1", slug: "published-one" }),
          makeProject({ id: "p2", slug: "draft-one", publicationStatus: "unpublished" }),
        ],
      });

      const graph = buildPublicRouteGraph(content);

      expect(graph.projectSlugs).toEqual(["published-one"]);
      expect(graph.projectIdsBySlug).not.toHaveProperty("draft-one");
    });
  });
});
