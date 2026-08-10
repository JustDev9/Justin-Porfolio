import Ajv from "ajv";
import publicationApprovalSchema from "@/schemas/publication-approval.schema.json";
import sanitizedContentSchema from "@/schemas/sanitized-content.schema.json";
import type { ContentValue, PortfolioContent } from "@/lib/governance/models";
import { portfolioData, type PortfolioData } from "./portfolio-data";
import {
  migratePortfolioContent,
  sanitizedPortfolioContent,
} from "./sanitized-portfolio-content";

function allContentValues(value: unknown, result: ContentValue<unknown>[] = []) {
  if (!value || typeof value !== "object") return result;
  if (
    "verification" in value &&
    "evidence" in value &&
    "sensitive" in value &&
    "value" in value
  ) {
    result.push(value as ContentValue<unknown>);
    return result;
  }
  for (const child of Object.values(value)) allContentValues(child, result);
  return result;
}

function values<T>(records: readonly ContentValue<T>[]): T[] {
  return records.map((record) => record.value);
}

const ajv = new Ajv({ allErrors: true });
ajv.addFormat(
  "date-time",
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/,
);
ajv.addFormat("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
ajv.addFormat("uri", /^[a-z][a-z0-9+.-]*:\/\//i);
ajv.addSchema(publicationApprovalSchema);
const validateContent = ajv.compile<PortfolioContent>(sanitizedContentSchema);

describe("sanitized portfolio migration", () => {
  it("produces a schema-valid deterministic graph with evidence on every claim", () => {
    const first = migratePortfolioContent(portfolioData);
    const second = migratePortfolioContent(portfolioData);

    expect(first).toEqual(second);
    expect(first).toEqual(sanitizedPortfolioContent);
    expect(validateContent(first), JSON.stringify(validateContent.errors)).toBe(true);

    const claims = allContentValues(first);
    expect(claims.length).toBeGreaterThan(0);
    for (const claim of claims) {
      expect(claim.verification).toBe("verified");
      expect(claim.sensitive).toBe(false);
      expect(claim.evidence.length).toBeGreaterThan(0);
      expect(claim.evidence[0].source).toMatch(
        /^data\/portfolio-data\.ts#portfolioData\./,
      );
    }
  });
  it("preserves the verified person and contact facts without phone or date of birth", () => {
    const { person } = sanitizedPortfolioContent;

    expect(person.name.value).toBe(portfolioData.personal.fullName);
    expect(person.positioning.value).toBe(portfolioData.personal.tagline);
    expect(person.biography.value).toBe(portfolioData.personal.bio);
    expect(person.location.value).toBe(portfolioData.personal.location);
    expect(person.email.value).toBe(portfolioData.personal.email);
    expect(person.github.value).toBe(portfolioData.personal.github);
    expect(person.linkedin.value).toBe(portfolioData.personal.linkedIn);

    const serialized = JSON.stringify(sanitizedPortfolioContent);
    expect(serialized).not.toContain('"phone"');
    expect(serialized).not.toContain('"dateOfBirth"');
    expect(serialized).not.toContain(portfolioData.personal.phone);
    expect(serialized).not.toContain(portfolioData.personal.dateOfBirth);
  });

  it("uses explicit stable project order and truthful URL availability", () => {
    const projects = sanitizedPortfolioContent.projects;

    expect(projects.map((project) => project.title?.value)).toEqual([
      "Meowderer",
      "Sandyfeet Reserve",
      "Confidential NDA Project",
    ]);
    expect(projects.map((project) => project.slug)).toEqual([
      "meowderer",
      "sandyfeet-reserve",
      "confidential-nda-project",
    ]);
    expect(projects.every((project) => project.publicationStatus === "published")).toBe(true);
    expect(projects.every((project) => project.sourceUrl === undefined)).toBe(true);
    expect(projects[0].liveUrl?.value).toBe(portfolioData.projects[0].demoUrl);
    expect(projects[1].liveUrl).toBeUndefined();
    expect(projects[2].liveUrl).toBeUndefined();
    expect(projects[0].summary.evidence[0].note).toContain(
      "not a verified project repository",
    );
    expect(sanitizedPortfolioContent.person.github.value).toBe(
      portfolioData.personal.github,
    );
  });

  it("preserves roles and technologies while recording the NDA-safe boundary", () => {
    sanitizedPortfolioContent.projects.forEach((project, index) => {
      expect(project.role.value).toBe(portfolioData.projects[index].role);
      expect(values(project.technologies)).toEqual(
        portfolioData.projects[index].technologies,
      );
    });

    const ndaProject = sanitizedPortfolioContent.projects[2];
    expect(ndaProject.nda).toBe(true);
    expect(ndaProject.summary.value).toBe(portfolioData.projects[2].description);
    expect(ndaProject.technologyCategory?.value).toBe("Software development");
    expect(ndaProject.ndaLimitation?.value).toBe(
      "Project details are subject to a non-disclosure agreement.",
    );
  });
  it("preserves education, achievements, certifications, and skill memberships", () => {
    expect(
      sanitizedPortfolioContent.education.map((record) => ({
        institution: record.institution.value,
        degree: record.program.value,
        period: record.period.value,
        highlights: values(record.highlights),
      })),
    ).toEqual(portfolioData.education);

    expect(
      sanitizedPortfolioContent.achievements.map((record) => ({
        title: record.title.value,
        description: record.description?.value,
        category: record.category.value,
      })),
    ).toEqual(
      portfolioData.achievements.map(({ title, description, category }) => ({
        title,
        description,
        category,
      })),
    );

    expect(
      sanitizedPortfolioContent.certifications.map((record) => ({
        title: record.title.value,
        provider: record.provider.value,
        duration: record.duration.value,
      })),
    ).toEqual(
      portfolioData.certifications.map(({ title, provider, hours }) => ({
        title,
        provider,
        duration: `${hours} ${hours === 1 ? "hour" : "hours"}`,
      })),
    );

    expect(
      sanitizedPortfolioContent.skillGroups.map((group) => ({
        label: group.label.value,
        skills: values(group.skills),
      })),
    ).toEqual(
      portfolioData.skillCategories.map((group) => ({
        label: group.name,
        skills: group.skills.map((skill) => skill.name),
      })),
    );
  });

  it("keeps required project slugs and order stable if legacy records are reordered", () => {
    const reorderedSource: PortfolioData = {
      ...portfolioData,
      projects: [...portfolioData.projects].reverse(),
    };

    const migrated = migratePortfolioContent(reorderedSource);
    expect(migrated.projects.map((project) => project.slug)).toEqual([
      "meowderer",
      "sandyfeet-reserve",
      "confidential-nda-project",
    ]);
  });
});
