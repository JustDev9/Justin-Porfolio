import {
  portfolioData,
  type PortfolioData,
  type Project,
  type SkillCategory,
} from "./portfolio-data";
import type {
  ContentValue,
  HttpsUrl,
  PortfolioContent,
  ProjectField,
  SkillGroupCategory,
} from "../lib/governance/models";

const LEGACY_SOURCE = "data/portfolio-data.ts#portfolioData";
const SOURCE_VERIFIED_AT = "2026-08-08T23:16:07+08:00";

const PROJECT_MIGRATION_ORDER = [
  { title: "Meowderer", id: "meowderer", slug: "meowderer", nda: false, projectField: "clay" },
  {
    title: "Sandyfeet Reserve",
    id: "sandyfeet-reserve",
    slug: "sandyfeet-reserve",
    nda: false,
    projectField: "moss",
  },
  {
    title: "Confidential NDA Project",
    id: "confidential-nda-project",
    slug: "confidential-nda-project",
    nda: true,
    projectField: "slate",
  },
] as const satisfies readonly {
  title: string;
  id: string;
  slug: string;
  nda: boolean;
  projectField: ProjectField;
}[];

const SKILL_GROUPS = [
  { sourceName: "Languages", category: "languages" },
  { sourceName: "Frameworks & Libraries", category: "frameworks-libraries" },
  { sourceName: "Tools & Platforms", category: "tools-platforms" },
] as const satisfies readonly { sourceName: string; category: SkillGroupCategory }[];
function evidenceSource(path: string): string {
  return `${LEGACY_SOURCE}.${path}`;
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

function profileLinkEvidenceNote(project: Project, profileUrl: string): string | undefined {
  if (project.sourceUrl !== profileUrl) return undefined;
  return "The legacy sourceUrl is Justin's GitHub profile, not a verified project repository; the public project source URL is unavailable.";
}

function migrateProject(
  source: PortfolioData,
  spec: (typeof PROJECT_MIGRATION_ORDER)[number],
): PortfolioContent["projects"][number] {
  const projectIndex = source.projects.findIndex((project) => project.title === spec.title);
  const project = findExactlyOne(
    source.projects,
    (candidate) => candidate.title === spec.title,
    `legacy project titled ${spec.title}`,
  );
  const basePath = `projects[${projectIndex}]`;
  const unavailableSourceNote = profileLinkEvidenceNote(project, source.personal.github);
  const sourceUrl = project.sourceUrl !== source.personal.github
    ? verified(asHttpsUrl(project.sourceUrl, `${basePath}.sourceUrl`), `${basePath}.sourceUrl`)
    : undefined;
  const liveUrl = project.demoUrl
    ? verified(asHttpsUrl(project.demoUrl, `${basePath}.demoUrl`), `${basePath}.demoUrl`)
    : undefined;
  const migrated = {
    id: spec.id,
    slug: spec.slug,
    publicationStatus: "published" as const,
    nda: spec.nda,
    title: verified(project.title, `${basePath}.title`),
    role: verified(project.role, `${basePath}.role`),
    summary: verified(project.description, `${basePath}.description`, unavailableSourceNote),
    overview: verified(project.description, `${basePath}.description`, unavailableSourceNote),
    technologies: project.technologies.map((technology, index) =>
      verified(technology, `${basePath}.technologies[${index}]`),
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

  return migrated;
}

function migrateSkillGroup(
  source: PortfolioData,
  spec: (typeof SKILL_GROUPS)[number],
): PortfolioContent["skillGroups"][number] {
  const categoryIndex = source.skillCategories.findIndex(
    (category) => category.name === spec.sourceName,
  );
  const category: SkillCategory = findExactlyOne(
    source.skillCategories,
    (candidate) => candidate.name === spec.sourceName,
    `skill category named ${spec.sourceName}`,
  );
  const basePath = `skillCategories[${categoryIndex}]`;
  return {
    category: spec.category,
    label: verified(category.name, `${basePath}.name`),
    skills: category.skills.map((skill, index) =>
      verified(skill.name, `${basePath}.skills[${index}].name`),
    ),
  };
}

/**
 * Deterministically migrates the legacy allowlisted facts into the governed graph.
 * Sensitive legacy fields are deliberately never read into the returned value.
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
    education: source.education.map((education, index) => ({
      id: stableRecordId(`${education.institution}-${education.degree}`),
      institution: verified(education.institution, `education[${index}].institution`),
      program: verified(education.degree, `education[${index}].degree`),
      period: verified(education.period, `education[${index}].period`),
      highlights: education.highlights.map((highlight, highlightIndex) =>
        verified(highlight, `education[${index}].highlights[${highlightIndex}]`),
      ),
    })),
    achievements: source.achievements.map((achievement, index) => ({
      id: stableRecordId(achievement.title),
      title: verified(achievement.title, `achievements[${index}].title`),
      description: verified(
        achievement.description,
        `achievements[${index}].description`,
      ),
      category: verified(achievement.category, `achievements[${index}].category`),
    })),
    certifications: source.certifications.map((certification, index) => ({
      id: stableRecordId(`${certification.provider}-${certification.title}`),
      title: verified(certification.title, `certifications[${index}].title`),
      provider: verified(certification.provider, `certifications[${index}].provider`),
      duration: verified(
        `${certification.hours} ${certification.hours === 1 ? "hour" : "hours"}`,
        `certifications[${index}].hours`,
        "Duration unit is made explicit without changing the recorded value.",
      ),
    })),
    skillGroups: SKILL_GROUPS.map((spec) => migrateSkillGroup(source, spec)),
    approvals: [],
  };
}

export const sanitizedPortfolioContent: PortfolioContent =
  migratePortfolioContent(portfolioData);
