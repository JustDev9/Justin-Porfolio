import {
  portfolioData,
  type PortfolioData,
  type Project,
  type SkillCategory,
} from "../portfolio-data";
import type {
  ContentValue,
  HttpsUrl,
  PortfolioContent,
  ProjectField,
  SkillGroupCategory,
} from "../../lib/governance/models";

// ---------------------------------------------------------------------------
// Migration constants
// ---------------------------------------------------------------------------

const LEGACY_SOURCE = "data/portfolio-data.ts";
const SOURCE_VERIFIED_AT = "2026-08-08T23:16:07+08:00";

/**
 * Explicit, stable project ordering as required by the content governance spec.
 * Meowderer → Sandyfeet Reserve → Confidential NDA Project
 */
const PROJECT_MIGRATION_ORDER = [
  { title: "Meowderer", id: "meowderer", slug: "meowderer", nda: false, projectField: "clay" as ProjectField },
  { title: "Sandyfeet Reserve", id: "sandyfeet-reserve", slug: "sandyfeet-reserve", nda: false, projectField: "moss" as ProjectField },
  { title: "Confidential NDA Project", id: "confidential-nda-project", slug: "confidential-nda-project", nda: true, projectField: "slate" as ProjectField },
] as const;

/**
 * Explicit education IDs as required by the spec (stable, human-readable).
 */
const EDUCATION_ID_MAP: Record<string, string> = {
  "Gordon College": "gordon-college",
  "Columban College Asinan Campus": "columban-college",
};

const SKILL_GROUP_MAP: readonly { sourceName: string; category: SkillGroupCategory }[] = [
  { sourceName: "Languages", category: "languages" },
  { sourceName: "Frameworks & Libraries", category: "frameworks-libraries" },
  { sourceName: "Tools & Platforms", category: "tools-platforms" },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function evidenceSource(path: string): string {
  return `${LEGACY_SOURCE}#portfolioData.${path}`;
}

function verified<T>(value: T, path: string, note?: string): ContentValue<T> {
  return {
    value,
    verification: "verified",
    evidence: [
      {
        source: evidenceSource(path),
        verifiedAt: SOURCE_VERIFIED_AT,
        ...(note ? { note } : {}),
      },
    ],
    sensitive: false,
  };
}

function asHttpsUrl(value: string, path: string): HttpsUrl {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Expected an absolute HTTPS URL at ${evidenceSource(path)}`);
  }
  if (parsed.protocol !== "https:") {
    throw new Error(`Expected an absolute HTTPS URL at ${evidenceSource(path)}`);
  }
  return value as HttpsUrl;
}

function findExactlyOne<T>(
  records: readonly T[],
  predicate: (record: T) => boolean,
  label: string,
): T {
  const matches = records.filter(predicate);
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one ${label}; found ${matches.length}`);
  }
  return matches[0];
}

function stableRecordId(value: string): string {
  const id = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!id) throw new Error("Cannot create a stable record id from an empty value");
  return id;
}


// ---------------------------------------------------------------------------
// Project migration
// ---------------------------------------------------------------------------

function profileLinkNote(project: Project, profileUrl: string): string | undefined {
  if (project.sourceUrl !== profileUrl) return undefined;
  return "The legacy sourceUrl is Justin's GitHub profile, not a verified project repository; the public project source URL is unavailable.";
}

function migrateProject(
  source: PortfolioData,
  spec: (typeof PROJECT_MIGRATION_ORDER)[number],
): PortfolioContent["projects"][number] {
  const projectIndex = source.projects.findIndex((p) => p.title === spec.title);
  const project = findExactlyOne(
    source.projects,
    (p) => p.title === spec.title,
    `legacy project titled "${spec.title}"`,
  );
  const basePath = `projects[${projectIndex}]`;
  const unavailableNote = profileLinkNote(project, source.personal.github);

  // Only include sourceUrl if it is a verified project-specific URL (not Justin's profile)
  const sourceUrl =
    project.sourceUrl !== source.personal.github
      ? verified(asHttpsUrl(project.sourceUrl, `${basePath}.sourceUrl`), `${basePath}.sourceUrl`)
      : undefined;

  const liveUrl = project.demoUrl
    ? verified(asHttpsUrl(project.demoUrl, `${basePath}.demoUrl`), `${basePath}.demoUrl`)
    : undefined;

  const base: PortfolioContent["projects"][number] = {
    id: spec.id,
    slug: spec.slug,
    publicationStatus: "published",
    nda: spec.nda,
    title: verified(project.title, `${basePath}.title`),
    role: verified(project.role, `${basePath}.role`),
    summary: verified(project.description, `${basePath}.description`, unavailableNote),
    overview: verified(project.description, `${basePath}.description`, unavailableNote),
    technologies: project.technologies.map((tech, i) =>
      verified(tech, `${basePath}.technologies[${i}]`),
    ),
    ...(spec.nda
      ? {
          technologyCategory: verified(
            "Software development",
            `${basePath}.description`,
            "General capability preserved from the source description without disclosing project details.",
          ),
          ndaLimitation: verified(
            "Project details are subject to a non-disclosure agreement.",
            `${basePath}.description`,
            "Editorial wording preserves the source confidentiality constraint.",
          ),
        }
      : {}),
    ...(sourceUrl ? { sourceUrl } : {}),
    ...(liveUrl ? { liveUrl } : {}),
    mediaAssetIds: [],
    projectField: spec.projectField,
  };

  return base;
}

// ---------------------------------------------------------------------------
// Skill group migration
// ---------------------------------------------------------------------------

function migrateSkillGroup(
  source: PortfolioData,
  spec: (typeof SKILL_GROUP_MAP)[number],
): PortfolioContent["skillGroups"][number] {
  const categoryIndex = source.skillCategories.findIndex((c) => c.name === spec.sourceName);
  const category: SkillCategory = findExactlyOne(
    source.skillCategories,
    (c) => c.name === spec.sourceName,
    `skill category named "${spec.sourceName}"`,
  );
  const basePath = `skillCategories[${categoryIndex}]`;
  return {
    category: spec.category,
    label: verified(category.name, `${basePath}.name`),
    skills: category.skills.map((skill, i) =>
      verified(skill.name, `${basePath}.skills[${i}].name`),
    ),
  };
}

// ---------------------------------------------------------------------------
// Full migration
// ---------------------------------------------------------------------------

/**
 * Deterministically migrates the legacy portfolio data into the sanitized content graph.
 * Sensitive fields (phone, dateOfBirth) are deliberately never read into the result.
 */
export function migratePortfolioContent(source: PortfolioData): PortfolioContent {
  const socialEvidence = (platform: string): string => {
    const index = source.socialLinks.findIndex((link) => link.platform === platform);
    return `socialLinks[${index}].url`;
  };

  return {
    person: {
      name: verified(source.personal.fullName, "personal.fullName"),
      positioning: verified(source.personal.tagline, "personal.tagline"),
      biography: verified(source.personal.bio, "personal.bio"),
      location: verified(source.personal.location, "personal.location"),
      portraitAssetId: "justin-profile",
      email: {
        ...verified(source.personal.email, "personal.email"),
        evidence: [
          ...verified(source.personal.email, "personal.email").evidence,
          {
            source: evidenceSource(socialEvidence("Email")),
            verifiedAt: SOURCE_VERIFIED_AT,
            note: "The legacy mailto contact confirms the same email address.",
          },
        ],
      },
      github: {
        ...verified(
          asHttpsUrl(source.personal.github, "personal.github"),
          "personal.github",
        ),
        evidence: [
          ...verified(source.personal.github, "personal.github").evidence,
          {
            source: evidenceSource(socialEvidence("GitHub")),
            verifiedAt: SOURCE_VERIFIED_AT,
            note: "The legacy social channel confirms Justin's profile URL.",
          },
        ],
      },
      linkedin: {
        ...verified(
          asHttpsUrl(source.personal.linkedIn, "personal.linkedIn"),
          "personal.linkedIn",
        ),
        evidence: [
          ...verified(source.personal.linkedIn, "personal.linkedIn").evidence,
          {
            source: evidenceSource(socialEvidence("LinkedIn")),
            verifiedAt: SOURCE_VERIFIED_AT,
            note: "The legacy social channel confirms Justin's profile URL.",
          },
        ],
      },
    },

    projects: PROJECT_MIGRATION_ORDER.map((spec) => migrateProject(source, spec)),

    education: source.education.map((edu, index) => ({
      id: EDUCATION_ID_MAP[edu.institution] ?? stableRecordId(edu.institution),
      institution: verified(edu.institution, `education[${index}].institution`),
      program: verified(edu.degree, `education[${index}].degree`),
      period: verified(edu.period, `education[${index}].period`),
      highlights: edu.highlights.map((h, hi) =>
        verified(h, `education[${index}].highlights[${hi}]`),
      ),
    })),

    achievements: source.achievements.map((ach, index) => ({
      id: stableRecordId(ach.title),
      title: verified(ach.title, `achievements[${index}].title`),
      description: verified(ach.description, `achievements[${index}].description`),
      category: verified(ach.category, `achievements[${index}].category`),
    })),

    certifications: source.certifications.map((cert, index) => ({
      id: stableRecordId(cert.title),
      title: verified(cert.title, `certifications[${index}].title`),
      provider: verified(cert.provider, `certifications[${index}].provider`),
      duration: verified(
        `${cert.hours} hours`,
        `certifications[${index}].hours`,
        "Duration formatted as string from numeric hours value.",
      ),
    })),

    skillGroups: SKILL_GROUP_MAP.map((spec) => migrateSkillGroup(source, spec)),

    approvals: [],
  };
}

// ---------------------------------------------------------------------------
// Exported singleton
// ---------------------------------------------------------------------------

export const portfolioContent: PortfolioContent = migratePortfolioContent(portfolioData);
