import { createHash } from "node:crypto";
import type {
  AchievementRecord,
  CertificationRecord,
  ContentValue,
  EducationRecord,
  HttpsUrl,
  PersonRecord,
  PortfolioContent,
  ProjectField,
  ProjectRecord,
  PublicSurface,
  PublicationApproval,
  Sha256Digest,
  SkillGroup,
  SkillGroupCategory,
} from "./models";

export const TOP_LEVEL_PUBLIC_ROUTES = ["/", "/work", "/about", "/contact"] as const;
export type TopLevelPublicRoute = (typeof TOP_LEVEL_PUBLIC_ROUTES)[number];

export interface SelectorOptions {
  now?: Date | string | number;
  approvals?: readonly PublicationApproval[];
}

export interface PublicLink {
  readonly availability: "available" | "unavailable";
  readonly href?: HttpsUrl | `mailto:${string}`;
}

export interface PublicPerson {
  readonly name?: string;
  readonly positioning?: string;
  readonly biography?: string;
  readonly location?: string;
}

interface PublicProjectBase {
  readonly id: string;
  readonly slug: string;
  readonly nda: boolean;
  readonly projectField: ProjectField;
  readonly mediaAssetIds: readonly string[];
}

export interface PublicStandardProject extends PublicProjectBase {
  readonly kind: "standard";
  readonly nda: false;
  readonly title?: string;
  readonly role?: string;
  readonly summary?: string;
  readonly overview?: string;
  readonly context?: string;
  readonly approach?: string;
  readonly outcomeOrStatus?: string;
  readonly technologies: readonly string[];
  readonly source: PublicLink;
  readonly live: PublicLink;
}
export interface PublicNdaProject extends PublicProjectBase {
  readonly kind: "nda";
  readonly nda: true;
  readonly role?: string;
  readonly generalCapability?: string;
  readonly technologyCategory?: string;
  readonly ndaLimitation?: string;
}

export type PublicProject = PublicStandardProject | PublicNdaProject;

export interface PublicEducation {
  readonly id: string;
  readonly institution?: string;
  readonly program?: string;
  readonly period?: string;
  readonly highlights: readonly string[];
}

export interface PublicAchievement {
  readonly id: string;
  readonly title?: string;
  readonly description?: string;
  readonly category?: AchievementRecord["category"]["value"];
}

export interface PublicCertification {
  readonly id: string;
  readonly title?: string;
  readonly provider?: string;
  readonly duration?: string;
}

export interface PublicCredentials {
  readonly education: readonly PublicEducation[];
  readonly achievements: readonly PublicAchievement[];
  readonly certifications: readonly PublicCertification[];
}

export interface PublicSkillGroup {
  readonly category: SkillGroupCategory;
  readonly label?: string;
  readonly skills: readonly string[];
}

export interface PublicContactChannel {
  readonly kind: "email" | "github" | "linkedin";
  readonly label: "Email" | "GitHub" | "LinkedIn";
  readonly value?: string;
  readonly link: PublicLink;
}

export interface PublicRouteGraph {
  readonly topLevelRoutes: readonly TopLevelPublicRoute[];
  readonly projectSlugs: readonly string[];
  readonly caseStudyRoutes: readonly `/work/${string}`[];
  readonly paths: readonly (TopLevelPublicRoute | `/work/${string}`)[];
  readonly projectIdsBySlug: Readonly<Record<string, string>>;
}

function immutable<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value as Record<string, unknown>)) immutable(child);
    Object.freeze(value);
  }
  return value;
}

function exactDigestInput(value: unknown): string {
  if (typeof value === "string") return value;
  const serialized = JSON.stringify(value);
  if (serialized === undefined) throw new TypeError("Publication values must be serializable");
  return serialized;
}

/** Hashes the exact stored value; strings are hashed as their unmodified UTF-8 bytes. */
export function digestPublicationValue(value: unknown): Sha256Digest {
  return `sha256:${createHash("sha256").update(exactDigestInput(value), "utf8").digest("hex")}`;
}

function timestamp(value: Date | string | number): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

export function hasCurrentPublicationApproval<T>(
  contentKey: string,
  value: T,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date | string | number = new Date(),
): boolean {
  const at = timestamp(now);
  if (!Number.isFinite(at)) return false;
  const digest = digestPublicationValue(value);

  return approvals.some((approval) => {
    const approvedAt = timestamp(approval.approvedAt);
    const expiresAt = approval.expiresAt === undefined ? undefined : timestamp(approval.expiresAt);
    return approval.contentKey === contentKey
      && approval.valueDigest === digest
      && approval.approvedSurfaces.includes(surface)
      && approval.status === "approved"
      && Number.isFinite(approvedAt)
      && approvedAt <= at
      && (expiresAt === undefined || (Number.isFinite(expiresAt) && at < expiresAt));
  });
}

export function selectPublicValue<T>(
  contentKey: string,
  content: ContentValue<T> | undefined,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date | string | number = new Date(),
): T | undefined {
  if (!content) return undefined;
  const directlyVerified = content.verification === "verified"
    && content.evidence.length > 0
    && !content.sensitive;
  if (directlyVerified) return content.value;
  return hasCurrentPublicationApproval(contentKey, content.value, surface, approvals, now)
    ? content.value
    : undefined;
}
function optionsFor(content: PortfolioContent, options: SelectorOptions) {
  return {
    approvals: options.approvals ?? content.approvals,
    now: options.now ?? new Date(),
  };
}

function valueAt<T>(
  key: string,
  value: ContentValue<T> | undefined,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date | string | number,
): T | undefined {
  return selectPublicValue(key, value, surface, approvals, now);
}

function isHttpsUrl(value: string | undefined): value is HttpsUrl {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.href === value;
  } catch {
    return false;
  }
}

function unavailableLink(): PublicLink {
  return immutable({ availability: "unavailable" });
}

function httpsLink(value: string | undefined): PublicLink {
  return isHttpsUrl(value)
    ? immutable({ availability: "available", href: value })
    : unavailableLink();
}

function projectValue<T>(
  project: ProjectRecord,
  field: string,
  value: ContentValue<T> | undefined,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date | string | number,
): T | undefined {
  return valueAt(`projects.${project.id}.${field}`, value, surface, approvals, now);
}

export function normalizeSlugForComparison(slug: string): string {
  return slug.normalize("NFKC").toLocaleLowerCase("en-US");
}

export function assertStablePublishedSlugs(projects: readonly ProjectRecord[]): void {
  const seen = new Set<string>();
  for (const project of projects) {
    if (project.publicationStatus !== "published") continue;
    const normalized = normalizeSlugForComparison(project.slug);
    if (project.slug !== normalized || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug)) {
      throw new Error(`Published project ${project.id} has an invalid or unstable slug`);
    }
    if (seen.has(normalized)) {
      throw new Error(`Published project slug is not normalized-unique: ${project.slug}`);
    }
    seen.add(normalized);
  }
}

function projectBase(project: ProjectRecord): PublicProjectBase {
  return {
    id: project.id,
    slug: project.slug,
    nda: project.nda,
    projectField: project.projectField,
    mediaAssetIds: [...project.mediaAssetIds],
  };
}

function selectNdaProject(
  project: ProjectRecord,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date | string | number,
): PublicNdaProject {
  return immutable({
    ...projectBase(project),
    kind: "nda",
    nda: true,
    role: projectValue(project, "role", project.role, surface, approvals, now),
    generalCapability: projectValue(project, "summary", project.summary, surface, approvals, now),
    technologyCategory: projectValue(
      project,
      "technologyCategory",
      project.technologyCategory,
      surface,
      approvals,
      now,
    ),
    ndaLimitation: projectValue(
      project,
      "ndaLimitation",
      project.ndaLimitation,
      surface,
      approvals,
      now,
    ),
  });
}
function selectStandardProject(
  project: ProjectRecord,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date | string | number,
): PublicStandardProject {
  const sourceUrl = projectValue(project, "sourceUrl", project.sourceUrl, surface, approvals, now);
  const liveUrl = projectValue(project, "liveUrl", project.liveUrl, surface, approvals, now);
  return immutable({
    ...projectBase(project),
    kind: "standard",
    nda: false,
    title: projectValue(project, "title", project.title, surface, approvals, now),
    role: projectValue(project, "role", project.role, surface, approvals, now),
    summary: projectValue(project, "summary", project.summary, surface, approvals, now),
    overview: projectValue(project, "overview", project.overview, surface, approvals, now),
    context: projectValue(project, "context", project.context, surface, approvals, now),
    approach: projectValue(project, "approach", project.approach, surface, approvals, now),
    outcomeOrStatus: projectValue(
      project,
      "outcomeOrStatus",
      project.outcomeOrStatus,
      surface,
      approvals,
      now,
    ),
    technologies: project.technologies.flatMap((technology, index) => {
      const selected = projectValue(
        project,
        `technologies.${index}`,
        technology,
        surface,
        approvals,
        now,
      );
      return selected === undefined ? [] : [selected];
    }),
    source: httpsLink(sourceUrl),
    live: httpsLink(liveUrl),
  });
}

/** Selects all and only published projects, preserving source order and exact claim values. */
export function selectPublishedProjects(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): readonly PublicProject[] {
  assertStablePublishedSlugs(content.projects);
  const { approvals, now } = optionsFor(content, options);
  return immutable(content.projects
    .filter((project) => project.publicationStatus === "published")
    .map((project) => project.nda
      ? selectNdaProject(project, surface, approvals, now)
      : selectStandardProject(project, surface, approvals, now)));
}

export function selectPublishedProjectBySlug(
  content: PortfolioContent,
  slug: string,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): PublicProject | undefined {
  const normalized = normalizeSlugForComparison(slug);
  if (slug !== normalized) return undefined;
  return selectPublishedProjects(content, surface, options)
    .find((project) => project.slug === normalized);
}

export function selectPublicPerson(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): PublicPerson {
  const { approvals, now } = optionsFor(content, options);
  const person = content.person;
  return immutable({
    name: valueAt("person.name", person.name, surface, approvals, now),
    positioning: valueAt("person.positioning", person.positioning, surface, approvals, now),
    biography: valueAt("person.biography", person.biography, surface, approvals, now),
    location: valueAt("person.location", person.location, surface, approvals, now),
  });
}

function selectEducationRecord(
  record: EducationRecord,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date | string | number,
): PublicEducation {
  const prefix = `education.${record.id}`;
  return immutable({
    id: record.id,
    institution: valueAt(`${prefix}.institution`, record.institution, surface, approvals, now),
    program: valueAt(`${prefix}.program`, record.program, surface, approvals, now),
    period: valueAt(`${prefix}.period`, record.period, surface, approvals, now),
    highlights: record.highlights.flatMap((highlight, index) => {
      const selected = valueAt(`${prefix}.highlights.${index}`, highlight, surface, approvals, now);
      return selected === undefined ? [] : [selected];
    }),
  });
}
function selectAchievementRecord(
  record: AchievementRecord,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date | string | number,
): PublicAchievement {
  const prefix = `achievements.${record.id}`;
  return immutable({
    id: record.id,
    title: valueAt(`${prefix}.title`, record.title, surface, approvals, now),
    description: valueAt(`${prefix}.description`, record.description, surface, approvals, now),
    category: valueAt(`${prefix}.category`, record.category, surface, approvals, now),
  });
}

function selectCertificationRecord(
  record: CertificationRecord,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date | string | number,
): PublicCertification {
  const prefix = `certifications.${record.id}`;
  return immutable({
    id: record.id,
    title: valueAt(`${prefix}.title`, record.title, surface, approvals, now),
    provider: valueAt(`${prefix}.provider`, record.provider, surface, approvals, now),
    duration: valueAt(`${prefix}.duration`, record.duration, surface, approvals, now),
  });
}

export function selectPublicCredentials(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): PublicCredentials {
  const { approvals, now } = optionsFor(content, options);
  return immutable({
    education: content.education.map((record) =>
      selectEducationRecord(record, surface, approvals, now)),
    achievements: content.achievements.map((record) =>
      selectAchievementRecord(record, surface, approvals, now)),
    certifications: content.certifications.map((record) =>
      selectCertificationRecord(record, surface, approvals, now)),
  });
}

function selectSkillGroup(
  group: SkillGroup,
  index: number,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date | string | number,
): PublicSkillGroup {
  const prefix = `skillGroups.${index}`;
  return immutable({
    category: group.category,
    label: valueAt(`${prefix}.label`, group.label, surface, approvals, now),
    skills: group.skills.flatMap((skill, skillIndex) => {
      const selected = valueAt(`${prefix}.skills.${skillIndex}`, skill, surface, approvals, now);
      return selected === undefined ? [] : [selected];
    }),
  });
}

export function selectPublicSkillGroups(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): readonly PublicSkillGroup[] {
  const { approvals, now } = optionsFor(content, options);
  return immutable(content.skillGroups.map((group, index) =>
    selectSkillGroup(group, index, surface, approvals, now)));
}

function emailLink(email: string | undefined): PublicLink {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return unavailableLink();
  return immutable({ availability: "available", href: `mailto:${email}` });
}

export function selectPublicContacts(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): readonly PublicContactChannel[] {
  const { approvals, now } = optionsFor(content, options);
  const person: PersonRecord = content.person;
  const email = valueAt("person.email", person.email, surface, approvals, now);
  const github = valueAt("person.github", person.github, surface, approvals, now);
  const linkedin = valueAt("person.linkedin", person.linkedin, surface, approvals, now);
  return immutable([
    { kind: "email", label: "Email", value: email, link: emailLink(email) },
    { kind: "github", label: "GitHub", value: github, link: httpsLink(github) },
    { kind: "linkedin", label: "LinkedIn", value: linkedin, link: httpsLink(linkedin) },
  ] as const);
}

export function buildPublicRouteGraph(content: PortfolioContent): PublicRouteGraph {
  assertStablePublishedSlugs(content.projects);
  const published = content.projects.filter((project) => project.publicationStatus === "published");
  const projectSlugs = published.map((project) => project.slug);
  const caseStudyRoutes = projectSlugs.map((slug) => `/work/${slug}` as const);
  const projectIdsBySlug = Object.fromEntries(
    published.map((project) => [project.slug, project.id]),
  );
  return immutable({
    topLevelRoutes: [...TOP_LEVEL_PUBLIC_ROUTES],
    projectSlugs,
    caseStudyRoutes,
    paths: [...TOP_LEVEL_PUBLIC_ROUTES, ...caseStudyRoutes],
    projectIdsBySlug,
  });
}

// ---------------------------------------------------------------------------
// Convenience aliases matching task specification naming
// ---------------------------------------------------------------------------

/** Alias for `digestPublicationValue` — computes SHA-256 digest of a value. */
export const computeDigest = digestPublicationValue;

/** Alias for `hasCurrentPublicationApproval` — checks approval validity. */
export function isApprovalValid(
  approval: PublicationApproval,
  value: string,
  surface: PublicSurface,
  now: Date = new Date(),
): boolean {
  return hasCurrentPublicationApproval(
    approval.contentKey,
    value,
    surface,
    [approval],
    now,
  );
}

/** Returns the raw value if not sensitive or if a valid approval exists; otherwise null. */
export function projectSensitiveValue<T>(
  cv: ContentValue<T>,
  surface: PublicSurface,
  approvals: readonly PublicationApproval[],
  now: Date = new Date(),
): T | null {
  if (!cv.sensitive) return cv.value;
  const digest = digestPublicationValue(cv.value);
  const hasApproval = approvals.some((a) => {
    const at = timestamp(now);
    const expiresAt = a.expiresAt === undefined ? undefined : timestamp(a.expiresAt);
    return a.valueDigest === digest
      && a.approvedSurfaces.includes(surface)
      && a.status === "approved"
      && (expiresAt === undefined || at < expiresAt);
  });
  return hasApproval ? cv.value : null;
}

/** Alias for `selectPublishedProjects` — returns published projects in order. */
export function getPublishedProjects(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): readonly PublicProject[] {
  return selectPublishedProjects(content, surface, options);
}

/** Alias for `buildPublicRouteGraph`. */
export function getPublicRouteGraph(content: PortfolioContent): PublicRouteGraph {
  return buildPublicRouteGraph(content);
}

/** Alias for `selectPublicCredentials` decomposed into education. */
export function getPublicEducation(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): readonly PublicEducation[] {
  return selectPublicCredentials(content, surface, options).education;
}

/** Alias for `selectPublicCredentials` decomposed into achievements. */
export function getPublicAchievements(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): readonly PublicAchievement[] {
  return selectPublicCredentials(content, surface, options).achievements;
}

/** Alias for `selectPublicCredentials` decomposed into certifications. */
export function getPublicCertifications(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): readonly PublicCertification[] {
  return selectPublicCredentials(content, surface, options).certifications;
}

/** Alias for `selectPublicSkillGroups`. */
export function getPublicSkillGroups(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): readonly PublicSkillGroup[] {
  return selectPublicSkillGroups(content, surface, options);
}

/** Alias for `selectPublicContacts`. */
export function getPublicContact(
  content: PortfolioContent,
  surface: PublicSurface = "page",
  options: SelectorOptions = {},
): readonly PublicContactChannel[] {
  return selectPublicContacts(content, surface, options);
}
