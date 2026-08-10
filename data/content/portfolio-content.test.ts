import Ajv from "ajv";
import addFormats from "ajv-formats";
import publicationApprovalSchema from "@/schemas/publication-approval.schema.json";
import sanitizedContentSchema from "@/schemas/sanitized-content.schema.json";
import type { ContentValue, PortfolioContent } from "@/lib/governance/models";
import { portfolioData } from "../portfolio-data";
import { migratePortfolioContent, portfolioContent } from "./portfolio-content";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function allContentValues(obj: unknown, result: ContentValue<unknown>[] = []): ContentValue<unknown>[] {
  if (!obj || typeof obj !== "object") return result;
  if ("verification" in obj && "evidence" in obj && "sensitive" in obj && "value" in obj) {
    result.push(obj as ContentValue<unknown>);
    return result;
  }
  for (const child of Object.values(obj)) allContentValues(child, result);
  return result;
}

// ---------------------------------------------------------------------------
// Schema validator
// ---------------------------------------------------------------------------

const ajv = new Ajv({ allErrors: true });
ajv.addFormat(
  "date-time",
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/,
);
ajv.addFormat("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
ajv.addFormat("uri", /^[a-z][a-z0-9+.-]*:\/\//i);
ajv.addSchema(publicationApprovalSchema);
const validateContent = ajv.compile<PortfolioContent>(sanitizedContentSchema);

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("data/content/portfolio-content — sanitized content graph migration", () => {
  it("exports portfolioContent with the correct PortfolioContent structure", () => {
    expect(portfolioContent).toBeDefined();
    expect(portfolioContent.person).toBeDefined();
    expect(portfolioContent.projects).toBeDefined();
    expect(portfolioContent.education).toBeDefined();
    expect(portfolioContent.achievements).toBeDefined();
    expect(portfolioContent.certifications).toBeDefined();
    expect(portfolioContent.skillGroups).toBeDefined();
    expect(portfolioContent.approvals).toBeDefined();
    expect(portfolioContent.approvals).toEqual([]);
  });

  it("validates against the sanitized-content JSON schema", () => {
    const valid = validateContent(portfolioContent);
    if (!valid) {
      // eslint-disable-next-line no-console
      console.error("Schema errors:", JSON.stringify(validateContent.errors, null, 2));
    }
    expect(valid).toBe(true);
  });

  it("produces deterministic output", () => {
    const first = migratePortfolioContent(portfolioData);
    const second = migratePortfolioContent(portfolioData);
    expect(first).toEqual(second);
    expect(first).toEqual(portfolioContent);
  });

  it("has all projects in the correct order: Meowderer, Sandyfeet Reserve, NDA", () => {
    const titles = portfolioContent.projects.map((p) => p.title?.value);
    expect(titles).toEqual([
      "Meowderer",
      "Sandyfeet Reserve",
      "Confidential NDA Project",
    ]);
  });

  it("uses correct explicit stable slugs for all projects", () => {
    const slugs = portfolioContent.projects.map((p) => p.slug);
    expect(slugs).toEqual([
      "meowderer",
      "sandyfeet-reserve",
      "confidential-nda-project",
    ]);
  });

  it("does NOT contain phone or dateOfBirth anywhere in the exported object", () => {
    const serialized = JSON.stringify(portfolioContent);
    expect(serialized).not.toContain('"phone"');
    expect(serialized).not.toContain('"dateOfBirth"');
    expect(serialized).not.toContain(portfolioData.personal.phone);
    expect(serialized).not.toContain(portfolioData.personal.dateOfBirth);
  });

  it("has correct email, github, and linkedin values", () => {
    const { person } = portfolioContent;
    // Email is the plain address (not mailto:)
    expect(person.email.value).toBe("justin.delrosario.dev@gmail.com");
    // GitHub and LinkedIn are HTTPS URLs
    expect(person.github.value).toBe("https://github.com/JustDev9");
    expect(person.linkedin.value).toBe(
      "https://www.linkedin.com/in/justin-del-rosario-103a17427/",
    );
  });

  it("omits sourceUrl for all projects (legacy URLs point to profile, not repos)", () => {
    for (const project of portfolioContent.projects) {
      expect(project.sourceUrl).toBeUndefined();
    }
  });

  it("sets liveUrl only for Meowderer", () => {
    expect(portfolioContent.projects[0].liveUrl?.value).toBe(
      "https://meowderer.vercel.app/home",
    );
    expect(portfolioContent.projects[1].liveUrl).toBeUndefined();
    expect(portfolioContent.projects[2].liveUrl).toBeUndefined();
  });

  it("assigns correct projectField values", () => {
    expect(portfolioContent.projects[0].projectField).toBe("clay");
    expect(portfolioContent.projects[1].projectField).toBe("moss");
    expect(portfolioContent.projects[2].projectField).toBe("slate");
  });

  it("marks all projects as published, NDA project has nda: true", () => {
    expect(portfolioContent.projects.every((p) => p.publicationStatus === "published")).toBe(true);
    expect(portfolioContent.projects[0].nda).toBe(false);
    expect(portfolioContent.projects[1].nda).toBe(false);
    expect(portfolioContent.projects[2].nda).toBe(true);
  });

  it("NDA project has ndaLimitation and technologyCategory", () => {
    const nda = portfolioContent.projects[2];
    expect(nda.ndaLimitation?.value).toBe(
      "Project details are subject to a non-disclosure agreement.",
    );
    expect(nda.technologyCategory?.value).toBe("Software development");
  });

  it("has portraitAssetId exactly 'justin-profile'", () => {
    expect(portfolioContent.person.portraitAssetId).toBe("justin-profile");
  });

  it("preserves biography factual meaning from original bio", () => {
    expect(portfolioContent.person.biography.value).toBe(portfolioData.personal.bio);
  });

  it("maps skill groups to correct categories", () => {
    const categories = portfolioContent.skillGroups.map((g) => g.category);
    expect(categories).toEqual(["languages", "frameworks-libraries", "tools-platforms"]);
  });

  it("formats certification duration as string with hours", () => {
    for (const cert of portfolioContent.certifications) {
      expect(cert.duration.value).toMatch(/^\d+(\.\d+)? hours$/);
    }
  });

  it("uses kebab-case IDs for achievements", () => {
    for (const ach of portfolioContent.achievements) {
      expect(ach.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it("uses correct education IDs", () => {
    const eduIds = portfolioContent.education.map((e) => e.id);
    expect(eduIds).toEqual(["gordon-college", "columban-college"]);
  });

  it("uses kebab-case IDs for certifications", () => {
    for (const cert of portfolioContent.certifications) {
      expect(cert.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it("every content value has verification: verified with evidence pointing to source", () => {
    const claims = allContentValues(portfolioContent);
    expect(claims.length).toBeGreaterThan(0);
    for (const claim of claims) {
      expect(claim.verification).toBe("verified");
      expect(claim.sensitive).toBe(false);
      expect(claim.evidence.length).toBeGreaterThan(0);
      expect(claim.evidence[0].source).toContain("data/portfolio-data.ts");
    }
  });

  it("maintains project order even if legacy source is reordered", () => {
    const reordered = {
      ...portfolioData,
      projects: [...portfolioData.projects].reverse(),
    };
    const migrated = migratePortfolioContent(reordered);
    expect(migrated.projects.map((p) => p.slug)).toEqual([
      "meowderer",
      "sandyfeet-reserve",
      "confidential-nda-project",
    ]);
  });
});
