export const PUBLIC_SURFACES = [
  "page",
  "metadata",
  "jsonld",
  "sitemap",
  "social-preview",
] as const;

export type PublicSurface = (typeof PUBLIC_SURFACES)[number];
export type VerificationState = "verified" | "approval-required" | "unverified";
export type HttpsUrl = `https://${string}`;
export type Sha256Digest = `sha256:${string}`;
export type CriterionId = `R${number}.${number}`;
export type IsoDateTime = string;

export interface EvidenceRef {
  source: string;
  verifiedAt: IsoDateTime;
  note?: string;
}

export interface ContentValue<T> {
  value: T;
  verification: VerificationState;
  evidence: readonly EvidenceRef[];
  sensitive: boolean;
}

export interface PersonRecord {
  name: ContentValue<string>;
  positioning: ContentValue<string>;
  biography: ContentValue<string>;
  location: ContentValue<string>;
  portraitAssetId: "justin-profile";
  email: ContentValue<string>;
  github: ContentValue<HttpsUrl>;
  linkedin: ContentValue<HttpsUrl>;
}

export type ProjectPublicationStatus = "published" | "unpublished";
export type ProjectField = "clay" | "moss" | "slate";

export interface ProjectRecord {
  id: string;
  slug: string;
  publicationStatus: ProjectPublicationStatus;
  nda: boolean;
  title?: ContentValue<string>;
  role: ContentValue<string>;
  summary: ContentValue<string>;
  overview: ContentValue<string>;
  context?: ContentValue<string>;
  approach?: ContentValue<string>;
  outcomeOrStatus?: ContentValue<string>;
  technologies: readonly ContentValue<string>[];
  technologyCategory?: ContentValue<string>;
  ndaLimitation?: ContentValue<string>;
  sourceUrl?: ContentValue<HttpsUrl>;
  liveUrl?: ContentValue<HttpsUrl>;
  mediaAssetIds: readonly string[];
  projectField: ProjectField;
}

export interface EducationRecord {
  id: string;
  institution: ContentValue<string>;
  program: ContentValue<string>;
  period: ContentValue<string>;
  highlights: readonly ContentValue<string>[];
}

export interface AchievementRecord {
  id: string;
  title: ContentValue<string>;
  description?: ContentValue<string>;
  category: ContentValue<"competition" | "academic" | "leadership" | "award">;
}

export interface CertificationRecord {
  id: string;
  title: ContentValue<string>;
  provider: ContentValue<string>;
  duration: ContentValue<string>;
}

export type SkillGroupCategory =
  | "languages"
  | "frameworks-libraries"
  | "tools-platforms";

export interface SkillGroup {
  category: SkillGroupCategory;
  label: ContentValue<string>;
  skills: readonly ContentValue<string>[];
}

export interface PortfolioContent {
  person: PersonRecord;
  projects: readonly ProjectRecord[];
  education: readonly EducationRecord[];
  achievements: readonly AchievementRecord[];
  certifications: readonly CertificationRecord[];
  skillGroups: readonly SkillGroup[];
  approvals: readonly PublicationApproval[];
}

export interface PublicationApproval {
  id: string;
  contentKey: string;
  valueDigest: Sha256Digest;
  approvedSurfaces: readonly PublicSurface[];
  approver: string;
  approvedAt: IsoDateTime;
  expiresAt?: IsoDateTime;
  status: "approved" | "revoked";
  note?: string;
}

export type ExternalProvenance =
  | {
      type: "external";
      sourceUrl: HttpsUrl;
      creator: string;
      licenseName: string;
      licenseUrl: HttpsUrl;
      retrievedAt: IsoDateTime;
      attributionText: string;
      attributionPlacement: string;
      modified: false;
      modificationDescription?: never;
    }
  | {
      type: "external";
      sourceUrl: HttpsUrl;
      creator: string;
      licenseName: string;
      licenseUrl: HttpsUrl;
      retrievedAt: IsoDateTime;
      attributionText: string;
      attributionPlacement: string;
      modified: true;
      modificationDescription: string;
    };

export type Provenance =
  | { type: "owner-supplied"; publicationApprovalId: string }
  | ExternalProvenance
  | {
      type: "generated";
      tool: string;
      modelVersion?: string;
      generatedAt: IsoDateTime;
      project: string;
      placement: string;
      promptRecord: string;
      humanReview: "passed" | "pending";
      nonPersonAndNoUnsupportedOutcome: true;
    }
  | {
      type: "authored";
      creator: string;
      createdAt: IsoDateTime;
      project: string;
      placement: string;
      sourceFilePath: string;
    };

export type AssetAlternativeText =
  | { classification: "informative"; text: string }
  | { classification: "decorative"; text: "" };

export interface ResponsiveAssetVariant {
  path: string;
  width: number;
}

export interface AssetManifestEntry {
  assetId: string;
  repositoryPath: string;
  mediaCategory: "image" | "video" | "canvas-poster" | "social-preview";
  intendedSurfaces: readonly string[];
  publicationStatus: "approved" | "excluded";
  alt: AssetAlternativeText;
  width: number;
  height: number;
  responsiveVariants?: readonly ResponsiveAssetVariant[];
  provenance: Provenance;
}

export interface StaticMediaFallback {
  projectId: string;
  presentation: "typographic";
  aspectRatio: `${number}/${number}`;
  label: string;
  narrativePurpose: string;
  intendedSurfaces: readonly string[];
}

export type AssetManifest = readonly AssetManifestEntry[];
export type VerificationType =
  | "unit"
  | "property"
  | "component"
  | "route"
  | "accessibility"
  | "visual"
  | "performance"
  | "schema"
  | "content"
  | "provenance"
  | "manual";
export type MotionMode = "full" | "reduced" | "static";
export type VerificationStatus = "not-run" | "passing" | "failing";

type VerificationEvidenceLocation =
  | { command: string; baseline?: string }
  | { command?: never; baseline: string };

export type VerificationManifestEntry = VerificationEvidenceLocation & {
  criterionId: CriterionId;
  type: VerificationType;
  checkId: string;
  routes: readonly string[];
  viewports: readonly string[];
  motionModes: readonly MotionMode[];
  expected: string;
  artifactPath: string;
  latestStatus: VerificationStatus;
  reviewedRevision?: string;
};

export type VerificationManifest = readonly VerificationManifestEntry[];
export type ReportStatus = "passing" | "failing";

export interface CommandResult {
  checkId: string;
  command: string;
  status: ReportStatus;
  exitCode: number;
  startedAt: IsoDateTime;
  completedAt: IsoDateTime;
  artifactPaths: readonly string[];
}

export interface ResultSummary {
  status: ReportStatus;
  checkCount: number;
  passingCount: number;
  failingCount: number;
  artifactPaths: readonly string[];
  details?: string;
}

export interface AcceptanceReport {
  schemaVersion: string;
  timestamp: IsoDateTime;
  sourceRevision: string;
  environmentId: string;
  commandVersions: Readonly<Record<string, string>>;
  commandResults: readonly CommandResult[];
  criterionStatuses: Readonly<Record<CriterionId, ReportStatus>>;
  coverage: {
    routes: readonly string[];
    viewports: readonly string[];
    motionModes: readonly MotionMode[];
  };
  accessibility: ResultSummary;
  visual: ResultSummary;
  performance: ResultSummary;
  metadata: ResultSummary;
  contentIntegrity: ResultSummary;
  assetProvenance: ResultSummary;
}