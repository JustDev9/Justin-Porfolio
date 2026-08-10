import Ajv from "ajv";
import addFormats from "ajv-formats";
import sanitizedContentSchema from "@/schemas/sanitized-content.schema.json";
import assetManifestSchema from "@/schemas/asset-manifest.schema.json";
import publicationApprovalSchema from "@/schemas/publication-approval.schema.json";
import type {
  AssetManifestEntry,
  ContentValue,
  PortfolioContent,
  ProjectRecord,
  PublicationApproval,
} from "./models";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ValidationError {
  path: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: readonly ValidationError[];
}

// ---------------------------------------------------------------------------
// Ajv singleton
// ---------------------------------------------------------------------------

let ajvInstance: Ajv | null = null;

function getAjv(): Ajv {
  if (!ajvInstance) {
    ajvInstance = new Ajv({ allErrors: true });
    addFormats(ajvInstance);
    ajvInstance.addSchema(publicationApprovalSchema);
    ajvInstance.addSchema(assetManifestSchema);
    ajvInstance.addSchema(sanitizedContentSchema);
  }
  return ajvInstance;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function ok(): ValidationResult {
  return { valid: true, errors: [] };
}

function fail(errors: ValidationError[]): ValidationResult {
  return { valid: errors.length === 0, errors };
}

function merge(...results: ValidationResult[]): ValidationResult {
  const errors = results.flatMap((r) => r.errors);
  return { valid: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// 1. Schema validation functions
// ---------------------------------------------------------------------------

export function validateContentSchema(content: unknown): ValidationResult {
  const ajv = getAjv();
  const validate = ajv.getSchema(sanitizedContentSchema.$id);
  if (!validate) {
    return fail([{ path: "", message: "Schema not found: sanitized-content.schema.json" }]);
  }
  const valid = validate(content);
  if (valid) return ok();
  const errors: ValidationError[] = (validate.errors ?? []).map((e) => ({
    path: e.instancePath || "/",
    message: e.message ?? "Unknown validation error",
  }));
  return fail(errors);
}

export function validateAssetManifestSchema(manifest: unknown): ValidationResult {
  const ajv = getAjv();
  const validate = ajv.getSchema(assetManifestSchema.$id);
  if (!validate) {
    return fail([{ path: "", message: "Schema not found: asset-manifest.schema.json" }]);
  }
  const valid = validate(manifest);
  if (valid) return ok();
  const errors: ValidationError[] = (validate.errors ?? []).map((e) => ({
    path: e.instancePath || "/",
    message: e.message ?? "Unknown validation error",
  }));
  return fail(errors);
}

export function validateApprovalsSchema(approvals: unknown): ValidationResult {
  const ajv = getAjv();
  const validate = ajv.getSchema(publicationApprovalSchema.$id);
  if (!validate) {
    return fail([{ path: "", message: "Schema not found: publication-approval.schema.json" }]);
  }
  const valid = validate(approvals);
  if (valid) return ok();
  const errors: ValidationError[] = (validate.errors ?? []).map((e) => ({
    path: e.instancePath || "/",
    message: e.message ?? "Unknown validation error",
  }));
  return fail(errors);
}

// ---------------------------------------------------------------------------
// 2. Slug uniqueness validator
// ---------------------------------------------------------------------------

function normalizeSlug(slug: string): string {
  return slug.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function validateSlugUniqueness(
  projects: readonly ProjectRecord[],
): ValidationResult {
  const errors: ValidationError[] = [];
  const seen = new Map<string, number>();

  for (let i = 0; i < projects.length; i++) {
    const normalized = normalizeSlug(projects[i].slug);
    if (seen.has(normalized)) {
      errors.push({
        path: `projects[${i}].slug`,
        message: `Duplicate normalized slug "${normalized}" (conflicts with projects[${seen.get(normalized)}])`,
      });
    } else {
      seen.set(normalized, i);
    }
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 3. Absolute URL policy
// ---------------------------------------------------------------------------

function isAbsoluteHttps(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateAbsoluteUrlPolicy(
  content: PortfolioContent,
): ValidationResult {
  const errors: ValidationError[] = [];

  const urlFields: { path: string; value: string }[] = [];

  // Person URLs
  urlFields.push({ path: "person.github", value: content.person.github.value });
  urlFields.push({ path: "person.linkedin", value: content.person.linkedin.value });

  // Project URLs
  for (let i = 0; i < content.projects.length; i++) {
    const project = content.projects[i];
    if (project.sourceUrl) {
      urlFields.push({
        path: `projects[${i}].sourceUrl`,
        value: project.sourceUrl.value,
      });
    }
    if (project.liveUrl) {
      urlFields.push({
        path: `projects[${i}].liveUrl`,
        value: project.liveUrl.value,
      });
    }
  }

  for (const field of urlFields) {
    if (!isAbsoluteHttps(field.value)) {
      errors.push({
        path: field.path,
        message: `URL must be absolute HTTPS; got "${field.value}"`,
      });
    }
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 4. Approval digest validation
// ---------------------------------------------------------------------------

const SHA256_PATTERN = /^sha256:[a-f0-9]{64}$/;

export function validateApprovalDigests(
  approvals: readonly PublicationApproval[],
): ValidationResult {
  const errors: ValidationError[] = [];

  for (let i = 0; i < approvals.length; i++) {
    if (!SHA256_PATTERN.test(approvals[i].valueDigest)) {
      errors.push({
        path: `approvals[${i}].valueDigest`,
        message: "Digest must match sha256:[64 hex chars] format",
      });
    }
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 5. Required verified records
// ---------------------------------------------------------------------------

function checkVerified(
  cv: ContentValue<unknown> | undefined,
  path: string,
  errors: ValidationError[],
): void {
  if (!cv) {
    errors.push({ path, message: "Required field is missing" });
    return;
  }
  if (cv.verification !== "verified") {
    errors.push({
      path,
      message: `Field must have verification "verified"; got "${cv.verification}"`,
    });
    return;
  }
  if (!cv.evidence || cv.evidence.length === 0) {
    errors.push({
      path,
      message: "Verified field must have at least one evidence entry",
    });
  }
}

export function validateRequiredVerifiedRecords(
  content: PortfolioContent,
): ValidationResult {
  const errors: ValidationError[] = [];

  // Person fields
  checkVerified(content.person.name, "person.name", errors);
  checkVerified(content.person.positioning, "person.positioning", errors);
  checkVerified(content.person.biography, "person.biography", errors);
  checkVerified(content.person.location, "person.location", errors);
  checkVerified(content.person.email, "person.email", errors);
  checkVerified(content.person.github, "person.github", errors);
  checkVerified(content.person.linkedin, "person.linkedin", errors);

  // Project required fields
  for (let i = 0; i < content.projects.length; i++) {
    const project = content.projects[i];
    checkVerified(project.role, `projects[${i}].role`, errors);
    checkVerified(project.summary, `projects[${i}].summary`, errors);
    checkVerified(project.overview, `projects[${i}].overview`, errors);
    if (project.title) {
      checkVerified(project.title, `projects[${i}].title`, errors);
    }
    for (let j = 0; j < project.technologies.length; j++) {
      checkVerified(
        project.technologies[j],
        `projects[${i}].technologies[${j}]`,
        errors,
      );
    }
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 6. NDA exposure check
// ---------------------------------------------------------------------------

export function validateNdaExposure(
  content: PortfolioContent,
): ValidationResult {
  const errors: ValidationError[] = [];

  for (let i = 0; i < content.projects.length; i++) {
    const project = content.projects[i];
    if (!project.nda) continue;

    if (project.context) {
      errors.push({
        path: `projects[${i}].context`,
        message: "NDA project must not expose context details",
      });
    }
    if (project.approach) {
      errors.push({
        path: `projects[${i}].approach`,
        message: "NDA project must not expose approach details",
      });
    }
    if (project.outcomeOrStatus) {
      errors.push({
        path: `projects[${i}].outcomeOrStatus`,
        message: "NDA project must not expose outcome/status details",
      });
    }
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 7. Asset provenance validation
// ---------------------------------------------------------------------------

export function validateAssetProvenance(
  manifest: readonly AssetManifestEntry[],
): ValidationResult {
  const errors: ValidationError[] = [];

  for (let i = 0; i < manifest.length; i++) {
    const asset = manifest[i];
    const provenance = asset.provenance;
    const basePath = `manifest[${i}].provenance`;

    switch (provenance.type) {
      case "owner-supplied":
        if (!provenance.publicationApprovalId) {
          errors.push({
            path: basePath,
            message: "Owner-supplied asset must have publicationApprovalId",
          });
        }
        break;
      case "external":
        if (!provenance.sourceUrl) {
          errors.push({ path: basePath, message: "External asset must have sourceUrl" });
        }
        if (!provenance.creator) {
          errors.push({ path: basePath, message: "External asset must have creator" });
        }
        if (!provenance.licenseName) {
          errors.push({ path: basePath, message: "External asset must have licenseName" });
        }
        if (!provenance.licenseUrl) {
          errors.push({ path: basePath, message: "External asset must have licenseUrl" });
        }
        if (!provenance.retrievedAt) {
          errors.push({ path: basePath, message: "External asset must have retrievedAt" });
        }
        if (!provenance.attributionText) {
          errors.push({ path: basePath, message: "External asset must have attributionText" });
        }
        if (!provenance.attributionPlacement) {
          errors.push({ path: basePath, message: "External asset must have attributionPlacement" });
        }
        if (provenance.modified && !provenance.modificationDescription) {
          errors.push({
            path: basePath,
            message: "Modified external asset must have modificationDescription",
          });
        }
        break;
      case "generated":
        if (!provenance.tool) {
          errors.push({ path: basePath, message: "Generated asset must have tool" });
        }
        if (!provenance.promptRecord) {
          errors.push({ path: basePath, message: "Generated asset must have promptRecord" });
        }
        if (!provenance.humanReview) {
          errors.push({ path: basePath, message: "Generated asset must have humanReview" });
        }
        if (provenance.nonPersonAndNoUnsupportedOutcome !== true) {
          errors.push({
            path: basePath,
            message: "Generated asset must assert nonPersonAndNoUnsupportedOutcome: true",
          });
        }
        break;
      case "authored":
        if (!provenance.creator) {
          errors.push({ path: basePath, message: "Authored asset must have creator" });
        }
        if (!provenance.createdAt) {
          errors.push({ path: basePath, message: "Authored asset must have createdAt" });
        }
        if (!provenance.sourceFilePath) {
          errors.push({ path: basePath, message: "Authored asset must have sourceFilePath" });
        }
        break;
      default:
        errors.push({ path: basePath, message: "Unknown provenance type" });
    }
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 8. Rendered-asset join validation
// ---------------------------------------------------------------------------

export function validateRenderedAssetJoins(
  content: PortfolioContent,
  manifest: readonly AssetManifestEntry[],
): ValidationResult {
  const errors: ValidationError[] = [];
  const approvedAssetIds = new Set(
    manifest
      .filter((a) => a.publicationStatus === "approved")
      .map((a) => a.assetId),
  );

  for (let i = 0; i < content.projects.length; i++) {
    const project = content.projects[i];
    for (let j = 0; j < project.mediaAssetIds.length; j++) {
      const assetId = project.mediaAssetIds[j];
      if (!approvedAssetIds.has(assetId)) {
        errors.push({
          path: `projects[${i}].mediaAssetIds[${j}]`,
          message: `Referenced asset "${assetId}" must exist in manifest with publicationStatus "approved"`,
        });
      }
    }
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 9. Alt text validation
// ---------------------------------------------------------------------------

export function validateAltBehavior(
  manifest: readonly AssetManifestEntry[],
): ValidationResult {
  const errors: ValidationError[] = [];

  for (let i = 0; i < manifest.length; i++) {
    const asset = manifest[i];
    if (asset.alt.classification === "informative") {
      if (!asset.alt.text || asset.alt.text.trim() === "") {
        errors.push({
          path: `manifest[${i}].alt`,
          message: "Informative asset must have non-empty alt text",
        });
      }
    } else if (asset.alt.classification === "decorative") {
      if (asset.alt.text !== "") {
        errors.push({
          path: `manifest[${i}].alt`,
          message: "Decorative asset must have empty string alt text",
        });
      }
    }
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 10. Responsive source limits
// ---------------------------------------------------------------------------

export function validateResponsiveSourceLimits(
  manifest: readonly AssetManifestEntry[],
): ValidationResult {
  const errors: ValidationError[] = [];

  for (let i = 0; i < manifest.length; i++) {
    const asset = manifest[i];
    if (!asset.responsiveVariants || asset.responsiveVariants.length === 0) continue;

    // Check if any variant targets ≤640px CSS width
    for (let j = 0; j < asset.responsiveVariants.length; j++) {
      const variant = asset.responsiveVariants[j];
      // If the variant is for ≤640px CSS width, its intrinsic width should be ≤1280px
      if (variant.width <= 640 && variant.width > 1280) {
        errors.push({
          path: `manifest[${i}].responsiveVariants[${j}]`,
          message: `Variant at ≤640px CSS width must have intrinsic width ≤1280px; got ${variant.width}px`,
        });
      }
    }

    // If the asset itself is rendered at ≤640px CSS width,
    // any selected source should be ≤1280 intrinsic pixels
    // The responsive variants list sources; for ≤640px display, pick the best match
    const smallVariants = asset.responsiveVariants.filter((v) => v.width <= 640);
    for (const sv of smallVariants) {
      // This variant's width IS the intrinsic width of the source image
      // For ≤640 CSS display, the source should be ≤1280 (2x DPR)
      if (sv.width > 1280) {
        const idx = asset.responsiveVariants.indexOf(sv);
        errors.push({
          path: `manifest[${i}].responsiveVariants[${idx}]`,
          message: `Source for ≤640px CSS display must be ≤1280 intrinsic pixels; got ${sv.width}px`,
        });
      }
    }
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 11. Profile-only identity
// ---------------------------------------------------------------------------

export function validateProfileIdentity(
  content: PortfolioContent,
  manifest: readonly AssetManifestEntry[],
): ValidationResult {
  const errors: ValidationError[] = [];

  if (content.person.portraitAssetId !== "justin-profile") {
    errors.push({
      path: "person.portraitAssetId",
      message: `portraitAssetId must be "justin-profile"; got "${content.person.portraitAssetId}"`,
    });
  }

  const profileAsset = manifest.find((a) => a.assetId === "justin-profile");
  if (!profileAsset) {
    errors.push({
      path: "manifest",
      message: 'Asset "justin-profile" must exist in the asset manifest',
    });
  } else if (profileAsset.publicationStatus !== "approved") {
    errors.push({
      path: "manifest[justin-profile].publicationStatus",
      message: 'Asset "justin-profile" must have publicationStatus "approved"',
    });
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 12. Sensitive content scanner
// ---------------------------------------------------------------------------

// Patterns that detect sensitive data without echoing specific values
const PHONE_PATTERN = /\b\d{4}\s?\d{3}\s?\d{4}\b/;
const DATE_OF_BIRTH_PATTERN =
  /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b/i;

export function scanForSensitiveContent(
  serializedOutput: string,
): ValidationResult {
  const errors: ValidationError[] = [];

  if (PHONE_PATTERN.test(serializedOutput)) {
    errors.push({
      path: "output",
      message: "Detected phone number pattern in client-visible output (value redacted)",
    });
  }

  if (DATE_OF_BIRTH_PATTERN.test(serializedOutput)) {
    errors.push({
      path: "output",
      message: "Detected date of birth pattern in client-visible output (value redacted)",
    });
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 13. Forbidden claims scanner
// ---------------------------------------------------------------------------

// Detect fabricated metrics, unverified testimonials, partnerships, awards
const FORBIDDEN_CLAIM_PATTERNS: { pattern: RegExp; category: string }[] = [
  { pattern: /\b\d+%\s*(?:increase|improvement|reduction|growth|faster|better)\b/i, category: "fabricated metric" },
  { pattern: /\b(?:clients?\s+(?:said|says|reported|mentioned|praised))\b/i, category: "unverified testimonial" },
  { pattern: /\b(?:partnered?\s+with|partnership\s+with|in\s+partnership)\b/i, category: "unverified partnership" },
  { pattern: /\b(?:won|awarded|received)\s+(?:the\s+)?(?:best|top|first|gold|platinum)\b/i, category: "unverified award claim" },
  { pattern: /\b(?:endorsed\s+by|recommended\s+by|backed\s+by)\b/i, category: "unverified endorsement" },
  { pattern: /\b(?:testimonial|client\s+review|customer\s+feedback)\b/i, category: "unverified testimonial reference" },
];

export function scanForForbiddenClaims(
  serializedOutput: string,
): ValidationResult {
  const errors: ValidationError[] = [];

  for (const { pattern, category } of FORBIDDEN_CLAIM_PATTERNS) {
    if (pattern.test(serializedOutput)) {
      errors.push({
        path: "output",
        message: `Detected ${category} in client-visible output (content not echoed)`,
      });
    }
  }

  return fail(errors);
}

// ---------------------------------------------------------------------------
// 14. Aggregate validator
// ---------------------------------------------------------------------------

export function validateAll(
  content: PortfolioContent,
  manifest: readonly AssetManifestEntry[],
  approvals: readonly PublicationApproval[],
): ValidationResult {
  return merge(
    validateSlugUniqueness(content.projects),
    validateAbsoluteUrlPolicy(content),
    validateApprovalDigests(approvals),
    validateRequiredVerifiedRecords(content),
    validateNdaExposure(content),
    validateAssetProvenance(manifest),
    validateRenderedAssetJoins(content, manifest),
    validateAltBehavior(manifest),
    validateResponsiveSourceLimits(manifest),
    validateProfileIdentity(content, manifest),
  );
}
