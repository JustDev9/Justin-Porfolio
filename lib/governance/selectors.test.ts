import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import type {
  ContentValue,
  PortfolioContent,
  ProjectRecord,
  PublicationApproval,
  PublicSurface,
  Sha256Digest,
} from "./models";
import {
  computeDigest,
  isApprovalValid,
  projectSensitiveValue,
  getPublicRouteGraph,
  getPublishedProjects,
  selectPublishedProjects,
  selectPublicContacts,
  selectPublicCredentials,
  selectPublicSkillGroups,
  getPublicEducation,
  getPublicAchievements,
  getPublicCertifications,
  getPublicSkillGroups,
  getPublicContact,
  buildPublicRouteGraph,
  digestPublicationValue,
  hasCurrentPublicationApproval,
  selectPublicValue,
  selectPublicPerson,
  TOP_LEVEL_PUBLIC_ROUTES,
} from "./selectors";
import { portfolioContent } from "@/data/content/portfolio-content";

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function sha256(value: string): Sha256Digest {
  return `sha256:${createHash("sha256").update(value, "utf8").digest("hex")}`;
}

function makeApproval(overrides: Partial<PublicationApproval> = {}): PublicationApproval {
  return {
    id: "test-approval",
    contentKey: "test.key",
    valueDigest: sha256("test-value"),
    approvedSurfaces: ["page", "metadata"] as readonly PublicSurface[],
    approver: "tester",
    approvedAt: "2024-01-01T00:00:00Z",
    status: "approved",
    ...overrides,
  };
}

function makeContentValue<T>(value: T, sensitive = false): ContentValue<T> {
  return {
    value,
    verification: "verified",
    evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }],
    sensitive,
  };
}

// ---------------------------------------------------------------------------
// computeDigest / digestPublicationValue
// ---------------------------------------------------------------------------

describe("computeDigest", () => {
  it("produces a valid sha256 hex digest for a string value", () => {
    const result = computeDigest("hello");
    const expected = `sha256:${createHash("sha256").update("hello", "utf8").digest("hex")}`;
    expect(result).toBe(expected);
  });

  it("produces deterministic results for the same input", () => {
    expect(computeDigest("test")).toBe(computeDigest("test"));
  });

  it("produces different digests for different inputs", () => {
    expect(computeDigest("a")).not.toBe(computeDigest("b"));
  });

  it("handles empty string", () => {
    const result = computeDigest("");
    expect(result).toMatch(/^sha256:[a-f0-9]{64}$/);
  });

  it("handles non-string values by JSON serialization", () => {
    const result = digestPublicationValue(42);
    const expected = sha256("42");
    expect(result).toBe(expected);
  });
});

// ---------------------------------------------------------------------------
// isApprovalValid
// ---------------------------------------------------------------------------

describe("isApprovalValid", () => {
  const now = new Date("2024-06-01T00:00:00Z");

  it("returns true for a valid approval matching value, surface, and status", () => {
    const approval = makeApproval({ valueDigest: sha256("test-value") });
    expect(isApprovalValid(approval, "test-value", "page", now)).toBe(true);
  });

  it("returns false when status is revoked", () => {
    const approval = makeApproval({
      valueDigest: sha256("test-value"),
      status: "revoked",
    });
    expect(isApprovalValid(approval, "test-value", "page", now)).toBe(false);
  });

  it("returns false when digest does not match the value", () => {
    const approval = makeApproval({ valueDigest: sha256("other-value") });
    expect(isApprovalValid(approval, "test-value", "page", now)).toBe(false);
  });

  it("returns false when surface is not in approvedSurfaces", () => {
    const approval = makeApproval({
      valueDigest: sha256("test-value"),
      approvedSurfaces: ["metadata"],
    });
    expect(isApprovalValid(approval, "test-value", "jsonld", now)).toBe(false);
  });

  it("returns false when approval is expired", () => {
    const approval = makeApproval({
      valueDigest: sha256("test-value"),
      expiresAt: "2024-03-01T00:00:00Z", // before now (June 2024)
    });
    expect(isApprovalValid(approval, "test-value", "page", now)).toBe(false);
  });

  it("returns true when expiresAt is in the future", () => {
    const approval = makeApproval({
      valueDigest: sha256("test-value"),
      expiresAt: "2025-01-01T00:00:00Z", // after now
    });
    expect(isApprovalValid(approval, "test-value", "page", now)).toBe(true);
  });

  it("returns true when expiresAt is not set (no expiration)", () => {
    const approval = makeApproval({ valueDigest: sha256("test-value") });
    delete (approval as Record<string, unknown>).expiresAt;
    expect(isApprovalValid(approval, "test-value", "page", now)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// projectSensitiveValue
// ---------------------------------------------------------------------------

describe("projectSensitiveValue", () => {
  const now = new Date("2024-06-01T00:00:00Z");

  it("returns value directly when content is not sensitive", () => {
    const cv = makeContentValue("public-data", false);
    const result = projectSensitiveValue(cv, "page", [], now);
    expect(result).toBe("public-data");
  });

  it("returns null when content is sensitive and no approval exists", () => {
    const cv = makeContentValue("secret-data", true);
    const result = projectSensitiveValue(cv, "page", [], now);
    expect(result).toBeNull();
  });

  it("returns value when sensitive but a valid approval exists", () => {
    const cv = makeContentValue("secret-data", true);
    const approval = makeApproval({
      valueDigest: sha256("secret-data"),
      approvedSurfaces: ["page"],
    });
    const result = projectSensitiveValue(cv, "page", [approval], now);
    expect(result).toBe("secret-data");
  });

  it("returns null when sensitive approval exists for wrong surface", () => {
    const cv = makeContentValue("secret-data", true);
    const approval = makeApproval({
      valueDigest: sha256("secret-data"),
      approvedSurfaces: ["metadata"],
    });
    const result = projectSensitiveValue(cv, "page", [approval], now);
    expect(result).toBeNull();
  });

  it("returns null when sensitive approval is expired", () => {
    const cv = makeContentValue("secret-data", true);
    const approval = makeApproval({
      valueDigest: sha256("secret-data"),
      approvedSurfaces: ["page"],
      expiresAt: "2024-01-01T00:00:00Z", // before now
    });
    const result = projectSensitiveValue(cv, "page", [approval], now);
    expect(result).toBeNull();
  });

  it("returns null when sensitive approval digest mismatches", () => {
    const cv = makeContentValue("secret-data", true);
    const approval = makeApproval({
      valueDigest: sha256("wrong-data"),
      approvedSurfaces: ["page"],
    });
    const result = projectSensitiveValue(cv, "page", [approval], now);
    expect(result).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Route graph
// ---------------------------------------------------------------------------

describe("getPublicRouteGraph / buildPublicRouteGraph", () => {
  it("contains the four top-level routes", () => {
    const graph = getPublicRouteGraph(portfolioContent);
    expect(graph.topLevelRoutes).toEqual(["/", "/work", "/about", "/contact"]);
  });

  it("contains case study routes for published projects", () => {
    const graph = buildPublicRouteGraph(portfolioContent);
    expect(graph.caseStudyRoutes).toContain("/work/meowderer");
    expect(graph.caseStudyRoutes).toContain("/work/sandyfeet-reserve");
    expect(graph.caseStudyRoutes).toContain("/work/confidential-nda-project");
  });

  it("has paths combining topLevel and caseStudy routes", () => {
    const graph = getPublicRouteGraph(portfolioContent);
    expect(graph.paths.length).toBe(
      graph.topLevelRoutes.length + graph.caseStudyRoutes.length,
    );
    for (const route of graph.topLevelRoutes) {
      expect(graph.paths).toContain(route);
    }
    for (const route of graph.caseStudyRoutes) {
      expect(graph.paths).toContain(route);
    }
  });

  it("maps project slugs to project IDs", () => {
    const graph = buildPublicRouteGraph(portfolioContent);
    expect(graph.projectIdsBySlug["meowderer"]).toBe("meowderer");
    expect(graph.projectIdsBySlug["sandyfeet-reserve"]).toBe("sandyfeet-reserve");
  });

  it("returns immutable frozen result", () => {
    const graph = getPublicRouteGraph(portfolioContent);
    expect(Object.isFrozen(graph)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Published projects
// ---------------------------------------------------------------------------

describe("getPublishedProjects / selectPublishedProjects", () => {
  it("returns exactly 3 published projects in source order", () => {
    const projects = getPublishedProjects(portfolioContent);
    expect(projects).toHaveLength(3);
    expect(projects[0].slug).toBe("meowderer");
    expect(projects[1].slug).toBe("sandyfeet-reserve");
    expect(projects[2].slug).toBe("confidential-nda-project");
  });

  it("marks the NDA project correctly", () => {
    const projects = selectPublishedProjects(portfolioContent);
    const ndaProject = projects.find((p) => p.slug === "confidential-nda-project");
    expect(ndaProject).toBeDefined();
    expect(ndaProject!.nda).toBe(true);
    expect(ndaProject!.kind).toBe("nda");
  });

  it("marks standard projects correctly", () => {
    const projects = selectPublishedProjects(portfolioContent);
    const standard = projects.find((p) => p.slug === "meowderer");
    expect(standard).toBeDefined();
    expect(standard!.nda).toBe(false);
    expect(standard!.kind).toBe("standard");
  });

  it("preserves project field values", () => {
    const projects = getPublishedProjects(portfolioContent);
    expect(projects[0].projectField).toBe("clay");
    expect(projects[1].projectField).toBe("moss");
    expect(projects[2].projectField).toBe("slate");
  });
});

// ---------------------------------------------------------------------------
// NDA projection
// ---------------------------------------------------------------------------

describe("NDA project projection", () => {
  it("only exposes role, technologyCategory, and ndaLimitation for NDA projects", () => {
    const projects = selectPublishedProjects(portfolioContent);
    const ndaProject = projects.find((p) => p.kind === "nda");
    expect(ndaProject).toBeDefined();
    if (ndaProject?.kind !== "nda") throw new Error("Expected NDA project");

    // These fields ARE allowed
    expect(ndaProject.role).toBeDefined();
    expect(ndaProject.technologyCategory).toBeDefined();
    expect(ndaProject.ndaLimitation).toBeDefined();

    // Standard project fields must NOT be present
    expect("title" in ndaProject).toBe(false);
    expect("summary" in ndaProject).toBe(false);
    expect("overview" in ndaProject).toBe(false);
    expect("technologies" in ndaProject).toBe(false);
    expect("source" in ndaProject).toBe(false);
    expect("live" in ndaProject).toBe(false);
  });

  it("NDA project still has base fields (id, slug, projectField, mediaAssetIds)", () => {
    const projects = selectPublishedProjects(portfolioContent);
    const ndaProject = projects.find((p) => p.kind === "nda")!;
    expect(ndaProject.id).toBe("confidential-nda-project");
    expect(ndaProject.slug).toBe("confidential-nda-project");
    expect(ndaProject.projectField).toBe("slate");
    expect(ndaProject.mediaAssetIds).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Public project projection (standard projects / missing URLs)
// ---------------------------------------------------------------------------

describe("Public project projection", () => {
  it("standard project includes title, role, summary, overview, technologies", () => {
    const projects = selectPublishedProjects(portfolioContent);
    const meowderer = projects.find((p) => p.slug === "meowderer");
    expect(meowderer).toBeDefined();
    if (meowderer?.kind !== "standard") throw new Error("Expected standard");

    expect(meowderer.title).toBe("Meowderer");
    expect(meowderer.role).toBe("Frontend Developer");
    expect(typeof meowderer.summary).toBe("string");
    expect(typeof meowderer.overview).toBe("string");
    expect(meowderer.technologies.length).toBeGreaterThan(0);
  });

  it("returns unavailable link when sourceUrl is absent (profile link filtered)", () => {
    const projects = selectPublishedProjects(portfolioContent);
    // Meowderer's sourceUrl is Justin's github profile, so it was filtered
    const meowderer = projects.find((p) => p.slug === "meowderer");
    if (meowderer?.kind !== "standard") throw new Error("Expected standard");
    expect(meowderer.source.availability).toBe("unavailable");
  });

  it("returns available link when liveUrl exists", () => {
    const projects = selectPublishedProjects(portfolioContent);
    const meowderer = projects.find((p) => p.slug === "meowderer");
    if (meowderer?.kind !== "standard") throw new Error("Expected standard");
    expect(meowderer.live.availability).toBe("available");
    expect(meowderer.live.href).toBe("https://meowderer.vercel.app/home");
  });

  it("returns unavailable link when liveUrl is absent", () => {
    const projects = selectPublishedProjects(portfolioContent);
    const sandyfeet = projects.find((p) => p.slug === "sandyfeet-reserve");
    if (sandyfeet?.kind !== "standard") throw new Error("Expected standard");
    expect(sandyfeet.live.availability).toBe("unavailable");
  });

  it("never fabricates URLs — absent source links show unavailable", () => {
    const projects = selectPublishedProjects(portfolioContent);
    for (const project of projects) {
      if (project.kind === "standard") {
        if (project.source.availability === "unavailable") {
          expect(project.source.href).toBeUndefined();
        }
        if (project.live.availability === "unavailable") {
          expect(project.live.href).toBeUndefined();
        }
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Sensitive value exclusion without approval
// ---------------------------------------------------------------------------

describe("selectPublicValue — sensitive value exclusion", () => {
  it("returns value for non-sensitive verified content", () => {
    const cv = makeContentValue("public-info", false);
    const result = selectPublicValue("test.key", cv, "page", [], new Date());
    expect(result).toBe("public-info");
  });

  it("returns undefined for sensitive content without valid approval", () => {
    const cv: ContentValue<string> = {
      value: "private-info",
      verification: "verified",
      evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }],
      sensitive: true,
    };
    const result = selectPublicValue("test.key", cv, "page", [], new Date());
    expect(result).toBeUndefined();
  });

  it("returns value for sensitive content with a matching approval", () => {
    const cv: ContentValue<string> = {
      value: "private-info",
      verification: "verified",
      evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }],
      sensitive: true,
    };
    const approval = makeApproval({
      contentKey: "test.key",
      valueDigest: sha256("private-info"),
      approvedSurfaces: ["page"],
    });
    const result = selectPublicValue("test.key", cv, "page", [approval], new Date());
    expect(result).toBe("private-info");
  });

  it("returns undefined for content without evidence", () => {
    const cv: ContentValue<string> = {
      value: "data",
      verification: "verified",
      evidence: [],
      sensitive: false,
    };
    const result = selectPublicValue("test.key", cv, "page", [], new Date());
    expect(result).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Credential selectors
// ---------------------------------------------------------------------------

describe("credential selectors", () => {
  it("getPublicEducation returns education records", () => {
    const education = getPublicEducation(portfolioContent);
    expect(education.length).toBeGreaterThan(0);
    expect(education[0].id).toBe("gordon-college");
    expect(education[0].institution).toBe("Gordon College");
    expect(education[0].program).toBe("BSIT");
  });

  it("getPublicAchievements returns achievement records", () => {
    const achievements = getPublicAchievements(portfolioContent);
    expect(achievements.length).toBeGreaterThan(0);
    const hackathon = achievements.find((a) =>
      a.title?.includes("HackTheKitty"),
    );
    expect(hackathon).toBeDefined();
    expect(hackathon!.category).toBe("competition");
  });

  it("getPublicCertifications returns certification records", () => {
    const certs = getPublicCertifications(portfolioContent);
    expect(certs.length).toBeGreaterThan(0);
    const ccna = certs.find((c) => c.title?.includes("CCNA"));
    expect(ccna).toBeDefined();
    expect(ccna!.provider).toBe("Cisco");
  });

  it("selectPublicCredentials returns all three credential types", () => {
    const creds = selectPublicCredentials(portfolioContent);
    expect(creds.education.length).toBeGreaterThan(0);
    expect(creds.achievements.length).toBeGreaterThan(0);
    expect(creds.certifications.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Skill group selectors
// ---------------------------------------------------------------------------

describe("getPublicSkillGroups / selectPublicSkillGroups", () => {
  it("returns skill groups with correct categories", () => {
    const groups = getPublicSkillGroups(portfolioContent);
    expect(groups).toHaveLength(3);
    const categories = groups.map((g) => g.category);
    expect(categories).toContain("languages");
    expect(categories).toContain("frameworks-libraries");
    expect(categories).toContain("tools-platforms");
  });

  it("each group has skills populated", () => {
    const groups = selectPublicSkillGroups(portfolioContent);
    for (const group of groups) {
      expect(group.skills.length).toBeGreaterThan(0);
      expect(group.label).toBeDefined();
    }
  });
});

// ---------------------------------------------------------------------------
// Contact selectors
// ---------------------------------------------------------------------------

describe("getPublicContact / selectPublicContacts", () => {
  it("returns email, github, and linkedin channels", () => {
    const contacts = getPublicContact(portfolioContent);
    expect(contacts).toHaveLength(3);
    const kinds = contacts.map((c) => c.kind);
    expect(kinds).toEqual(["email", "github", "linkedin"]);
  });

  it("email channel has mailto link when available", () => {
    const contacts = selectPublicContacts(portfolioContent);
    const email = contacts.find((c) => c.kind === "email")!;
    expect(email.value).toBe("justin.delrosario.dev@gmail.com");
    expect(email.link.availability).toBe("available");
    expect(email.link.href).toBe("mailto:justin.delrosario.dev@gmail.com");
  });

  it("github channel has https link", () => {
    const contacts = selectPublicContacts(portfolioContent);
    const github = contacts.find((c) => c.kind === "github")!;
    expect(github.link.availability).toBe("available");
    expect(github.link.href).toMatch(/^https:\/\//);
  });

  it("linkedin channel has https link", () => {
    const contacts = selectPublicContacts(portfolioContent);
    const linkedin = contacts.find((c) => c.kind === "linkedin")!;
    expect(linkedin.link.availability).toBe("available");
    expect(linkedin.link.href).toMatch(/^https:\/\//);
  });

  it("respects surface parameter", () => {
    // All surfaces should work since person data is verified
    for (const surface of ["page", "metadata", "jsonld", "sitemap", "social-preview"] as const) {
      const contacts = selectPublicContacts(portfolioContent, surface);
      expect(contacts).toHaveLength(3);
    }
  });
});

// ---------------------------------------------------------------------------
// selectPublicPerson
// ---------------------------------------------------------------------------

describe("selectPublicPerson", () => {
  it("returns name, positioning, biography, location from verified content", () => {
    const person = selectPublicPerson(portfolioContent);
    expect(person.name).toBe("Justin O. Del Rosario");
    expect(person.positioning).toContain("Full Stack Developer");
    expect(person.biography).toBeDefined();
    expect(person.location).toContain("Olongapo");
  });
});

// ---------------------------------------------------------------------------
// hasCurrentPublicationApproval (core approval check)
// ---------------------------------------------------------------------------

describe("hasCurrentPublicationApproval", () => {
  const now = new Date("2024-06-01T00:00:00Z");

  it("returns true with valid matching approval", () => {
    const approval = makeApproval({
      contentKey: "person.email",
      valueDigest: sha256("test@example.com"),
      approvedSurfaces: ["page"],
    });
    const result = hasCurrentPublicationApproval(
      "person.email", "test@example.com", "page", [approval], now,
    );
    expect(result).toBe(true);
  });

  it("returns false when contentKey does not match", () => {
    const approval = makeApproval({
      contentKey: "person.github",
      valueDigest: sha256("test@example.com"),
      approvedSurfaces: ["page"],
    });
    const result = hasCurrentPublicationApproval(
      "person.email", "test@example.com", "page", [approval], now,
    );
    expect(result).toBe(false);
  });

  it("returns false with revoked approval", () => {
    const approval = makeApproval({
      contentKey: "person.email",
      valueDigest: sha256("test@example.com"),
      approvedSurfaces: ["page"],
      status: "revoked",
    });
    const result = hasCurrentPublicationApproval(
      "person.email", "test@example.com", "page", [approval], now,
    );
    expect(result).toBe(false);
  });

  it("returns false with empty approval list", () => {
    const result = hasCurrentPublicationApproval(
      "person.email", "test@example.com", "page", [], now,
    );
    expect(result).toBe(false);
  });
});
