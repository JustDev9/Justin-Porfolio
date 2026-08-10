import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { PortfolioContent, ContentValue, HttpsUrl } from "@/lib/governance/models";

// ---------------------------------------------------------------------------
// Test constants
// ---------------------------------------------------------------------------

const TEST_ORIGIN = "https://example.com";

// ---------------------------------------------------------------------------
// Mock data factories
// ---------------------------------------------------------------------------

function verified<T>(value: T): ContentValue<T> {
  return {
    value,
    verification: "verified",
    evidence: [{ source: "test-source", verifiedAt: "2024-01-01T00:00:00Z" }],
    sensitive: false,
  };
}

function sensitive<T>(value: T): ContentValue<T> {
  return {
    value,
    verification: "verified",
    evidence: [{ source: "test-source", verifiedAt: "2024-01-01T00:00:00Z" }],
    sensitive: true,
  };
}

function makeTestContent(overrides?: Partial<PortfolioContent>): PortfolioContent {
  return {
    person: {
      name: verified("Justin O. Del Rosario"),
      positioning: verified("Full Stack Developer"),
      biography: verified("A developer building software that entertains and helps people."),
      location: verified("Philippines"),
      portraitAssetId: "justin-profile",
      email: verified("justin@example.com"),
      github: verified("https://github.com/justindelrosario" as HttpsUrl),
      linkedin: verified("https://linkedin.com/in/justindelrosario" as HttpsUrl),
    },
    projects: [
      {
        id: "meowderer",
        slug: "meowderer",
        publicationStatus: "published",
        nda: false,
        title: verified("Meowderer"),
        role: verified("Lead Developer"),
        summary: verified("A cat-themed game."),
        overview: verified("A cat-themed game with multiple levels."),
        technologies: [verified("TypeScript"), verified("React")],
        sourceUrl: verified("https://github.com/justindelrosario/meowderer" as HttpsUrl),
        mediaAssetIds: [],
        projectField: "clay",
      },
      {
        id: "confidential-nda-project",
        slug: "confidential-nda-project",
        publicationStatus: "published",
        nda: true,
        title: verified("Confidential NDA Project"),
        role: verified("Software Engineer"),
        summary: verified("Enterprise software development under NDA."),
        overview: verified("Enterprise software development under NDA."),
        technologies: [verified("Java")],
        technologyCategory: verified("Software development"),
        ndaLimitation: verified("Project details are subject to a non-disclosure agreement."),
        mediaAssetIds: [],
        projectField: "slate",
      },
    ],
    education: [],
    achievements: [],
    certifications: [],
    skillGroups: [],
    approvals: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Module-level mocks
// ---------------------------------------------------------------------------

const mockContent = makeTestContent();

vi.mock("@/data/content/portfolio-content", () => ({
  portfolioContent: makeTestContent(),
}));

vi.mock("./route-metadata", () => ({
  getCanonicalOrigin: () => TEST_ORIGIN,
}));

// ---------------------------------------------------------------------------
// Import under test (after mocks)
// ---------------------------------------------------------------------------

import {
  generatePersonJsonLd,
  generateProjectJsonLd,
  generateCreativeWorkJsonLd,
  type PersonJsonLd,
  type CreativeWorkJsonLd,
} from "./jsonld";

// ---------------------------------------------------------------------------
// Tests: Person JSON-LD
// ---------------------------------------------------------------------------

describe("generatePersonJsonLd", () => {
  it("includes required schema.org context and type", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    expect(result["@context"]).toBe("https://schema.org");
    expect(result["@type"]).toBe("Person");
  });

  it("includes verified name from governance selectors", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    expect(result.name).toBe("Justin O. Del Rosario");
  });

  it("uses the canonical origin as the url", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    expect(result.url).toBe(TEST_ORIGIN);
  });

  it("includes verified jobTitle (positioning)", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    expect(result.jobTitle).toBe("Full Stack Developer");
  });

  it("includes verified description (biography)", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    expect(result.description).toContain("developer");
  });

  it("includes verified location as address.addressLocality", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    expect(result.address).toBeDefined();
    expect(result.address?.["@type"]).toBe("PostalAddress");
    expect(result.address?.addressLocality).toBe("Philippines");
  });

  it("includes sameAs array with GitHub and LinkedIn URLs", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    expect(result.sameAs).toBeDefined();
    expect(result.sameAs!.length).toBeGreaterThanOrEqual(1);
    // All sameAs URLs should be HTTPS
    for (const url of result.sameAs!) {
      expect(url).toMatch(/^https:\/\//);
    }
  });

  it("includes image field pointing to canonical profile.jpg", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    expect(result.image).toBe(`${TEST_ORIGIN}/images/profile.jpg`);
  });

  it("does NOT contain phone number", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    const serialized = JSON.stringify(result);
    // Should not contain any phone-like patterns
    expect(serialized).not.toMatch(/\+?\d{10,}/);
    expect(serialized).not.toContain("phone");
    expect(serialized).not.toContain("telephone");
  });

  it("does NOT contain date of birth", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("birthDate");
    expect(serialized).not.toContain("dateOfBirth");
  });

  it("all URLs use the canonical origin", () => {
    const result = generatePersonJsonLd(TEST_ORIGIN);
    // The url field should be the origin
    expect(result.url).toBe(TEST_ORIGIN);
    // The image should start with origin
    if (result.image) {
      expect(result.image.startsWith(TEST_ORIGIN)).toBe(true);
    }
  });

  it("defaults to getCanonicalOrigin() when no argument provided", () => {
    const result = generatePersonJsonLd();
    expect(result.url).toBe(TEST_ORIGIN);
  });
});

// ---------------------------------------------------------------------------
// Tests: CreativeWork JSON-LD — Standard Project
// ---------------------------------------------------------------------------

describe("generateProjectJsonLd — standard project", () => {
  it("returns a valid CreativeWork for a known published slug", () => {
    const result = generateProjectJsonLd("meowderer", TEST_ORIGIN);
    expect(result).not.toBeNull();
    expect(result!["@context"]).toBe("https://schema.org");
    expect(result!["@type"]).toBe("CreativeWork");
  });

  it("includes the project title as name", () => {
    const result = generateProjectJsonLd("meowderer", TEST_ORIGIN);
    expect(result!.name).toBe("Meowderer");
  });

  it("uses exact route canonical as the url", () => {
    const result = generateProjectJsonLd("meowderer", TEST_ORIGIN);
    expect(result!.url).toBe(`${TEST_ORIGIN}/work/meowderer`);
  });

  it("includes project overview or summary as description", () => {
    const result = generateProjectJsonLd("meowderer", TEST_ORIGIN);
    expect(result!.description).toBeDefined();
    expect(result!.description!.length).toBeGreaterThan(0);
  });

  it("includes author with verified person name and url", () => {
    const result = generateProjectJsonLd("meowderer", TEST_ORIGIN);
    expect(result!.author).toBeDefined();
    expect(result!.author!["@type"]).toBe("Person");
    expect(result!.author!.name).toBe("Justin O. Del Rosario");
    expect(result!.author!.url).toBe(TEST_ORIGIN);
  });

  it("all internal URLs use the canonical origin", () => {
    const result = generateProjectJsonLd("meowderer", TEST_ORIGIN);
    expect(result!.url.startsWith(TEST_ORIGIN)).toBe(true);
    if (result!.author?.url) {
      expect(result!.author.url).toBe(TEST_ORIGIN);
    }
  });
});

// ---------------------------------------------------------------------------
// Tests: CreativeWork JSON-LD — NDA Project
// ---------------------------------------------------------------------------

describe("generateProjectJsonLd — NDA project", () => {
  it("returns a CreativeWork for NDA projects (limited fields)", () => {
    const result = generateProjectJsonLd("confidential-nda-project", TEST_ORIGIN);
    expect(result).not.toBeNull();
    expect(result!["@context"]).toBe("https://schema.org");
    expect(result!["@type"]).toBe("CreativeWork");
  });

  it("uses role as name for NDA projects", () => {
    const result = generateProjectJsonLd("confidential-nda-project", TEST_ORIGIN);
    // NDA projects use role as name since title is internal
    expect(result!.name).toBe("Software Engineer");
  });

  it("uses general capability as description for NDA projects", () => {
    const result = generateProjectJsonLd("confidential-nda-project", TEST_ORIGIN);
    expect(result!.description).toContain("Enterprise software");
  });

  it("uses exact route canonical URL", () => {
    const result = generateProjectJsonLd("confidential-nda-project", TEST_ORIGIN);
    expect(result!.url).toBe(`${TEST_ORIGIN}/work/confidential-nda-project`);
  });

  it("does NOT expose detailed project content for NDA projects", () => {
    const result = generateProjectJsonLd("confidential-nda-project", TEST_ORIGIN);
    const serialized = JSON.stringify(result);
    // Should not contain technology list details or internal project details
    expect(serialized).not.toContain("Java");
    expect(serialized).not.toContain("technologyCategory");
    expect(serialized).not.toContain("ndaLimitation");
  });

  it("includes author reference even for NDA projects", () => {
    const result = generateProjectJsonLd("confidential-nda-project", TEST_ORIGIN);
    expect(result!.author).toBeDefined();
    expect(result!.author!.name).toBe("Justin O. Del Rosario");
  });
});

// ---------------------------------------------------------------------------
// Tests: Unknown slug
// ---------------------------------------------------------------------------

describe("generateProjectJsonLd — unknown slug", () => {
  it("returns null for an unknown slug", () => {
    const result = generateProjectJsonLd("nonexistent-project", TEST_ORIGIN);
    expect(result).toBeNull();
  });

  it("returns null for an empty slug", () => {
    const result = generateProjectJsonLd("", TEST_ORIGIN);
    expect(result).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Tests: Legacy alias
// ---------------------------------------------------------------------------

describe("generateCreativeWorkJsonLd (legacy alias)", () => {
  it("returns a record for a valid slug", () => {
    const result = generateCreativeWorkJsonLd("meowderer");
    expect(result).toBeDefined();
    expect(result!["@type"]).toBe("CreativeWork");
  });

  it("returns undefined for an unknown slug", () => {
    const result = generateCreativeWorkJsonLd("nonexistent");
    expect(result).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Tests: URL integrity across all JSON-LD outputs
// ---------------------------------------------------------------------------

describe("JSON-LD URL integrity", () => {
  it("Person url field is the exact canonical origin", () => {
    const person = generatePersonJsonLd(TEST_ORIGIN);
    expect(person.url).toBe(TEST_ORIGIN);
    // Must not have trailing slash
    expect(person.url).not.toMatch(/\/$/);
  });

  it("CreativeWork url follows /work/{slug} pattern from canonical origin", () => {
    const result = generateProjectJsonLd("meowderer", TEST_ORIGIN);
    expect(result!.url).toMatch(new RegExp(`^${TEST_ORIGIN}/work/[a-z0-9-]+$`));
  });

  it("no internal URL contains double slashes (except protocol)", () => {
    const person = generatePersonJsonLd(TEST_ORIGIN);
    const work = generateProjectJsonLd("meowderer", TEST_ORIGIN);

    const checkUrl = (url: string) => {
      const withoutProtocol = url.replace("https://", "");
      expect(withoutProtocol).not.toContain("//");
    };

    checkUrl(person.url);
    if (person.image) checkUrl(person.image);
    if (work) checkUrl(work.url);
    if (work?.author?.url) checkUrl(work.author.url);
  });
});
