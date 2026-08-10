import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv from "ajv";
import assetManifestSchema from "@/schemas/asset-manifest.schema.json";
import publicationApprovalSchema from "@/schemas/publication-approval.schema.json";
import {
  JUSTIN_PROFILE_ASSET_ID,
  assetManifest,
  projectMediaFallbacks,
  publicationApprovals,
  resolveJustinIdentityAsset,
  selectResponsiveSource,
} from "./assets";

const makeAjv = () => {
  const ajv = new Ajv({ allErrors: true });
  ajv.addFormat("date-time", /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/);
  ajv.addFormat("uri", /^[a-z][a-z0-9+.-]*:\/\//i);
  return ajv;
};

describe("governed production assets", () => {
  it("validates the production manifest and scoped approval records", () => {
    const ajv = makeAjv();
    expect(ajv.validate(assetManifestSchema, assetManifest)).toBe(true);
    expect(ajv.validate(publicationApprovalSchema, publicationApprovals)).toBe(true);
  });

  it("resolves Justin only through the approved factual profile asset", () => {
    const profile = resolveJustinIdentityAsset();
    expect(profile.assetId).toBe(JUSTIN_PROFILE_ASSET_ID);
    expect(profile.src).toBe("/images/profile.jpg");
    expect(profile.alt).toContain("Justin O. Del Rosario");
    expect(profile.alt.length).toBeLessThanOrEqual(150);
    expect(assetManifest.filter(({ assetId }) => assetId === JUSTIN_PROFILE_ASSET_ID)).toHaveLength(1);
  });

  it("binds owner-supplied provenance to a scoped approval reference", () => {
    const profile = assetManifest.find(({ assetId }) => assetId === JUSTIN_PROFILE_ASSET_ID)!;
    expect(profile.provenance.type).toBe("owner-supplied");
    if (profile.provenance.type !== "owner-supplied") throw new Error("invalid provenance");
    const approval = publicationApprovals.find(({ id }) => id === profile.provenance.publicationApprovalId)!;
    const digest = createHash("sha256").update(JUSTIN_PROFILE_ASSET_ID).digest("hex");
    expect(approval.contentKey).toBe("asset:justin-profile");
    expect(approval.valueDigest).toBe(`sha256:${digest}`);
    expect(approval.approvedSurfaces).toEqual(["page", "metadata", "social-preview"]);
  });

  it("uses physical responsive variants within the small-render budget", () => {
    const profile = resolveJustinIdentityAsset();
    expect(selectResponsiveSource(profile, 320)).toBe("/images/profile-640.jpg");
    expect(selectResponsiveSource(profile, 640)).toBe("/images/profile-1280.jpg");
    for (const source of profile.sources) {
      expect(existsSync(join(process.cwd(), "public", source.src))).toBe(true);
    }
    expect(profile.width).toBe(4800);
    expect(profile.height).toBe(3200);
  });

  it("documents a reserved typographic fallback for every verified project", () => {
    expect(projectMediaFallbacks.map(({ projectId }) => projectId)).toEqual([
      "meowderer",
      "sandyfeet-reserve",
      "confidential-nda-project",
    ]);
    for (const fallback of projectMediaFallbacks) {
      expect(fallback.presentation).toBe("typographic");
      expect(fallback.aspectRatio).toMatch(/^\d+\/\d+$/);
      expect(fallback.label.length).toBeGreaterThan(0);
      expect(fallback.narrativePurpose.length).toBeGreaterThan(0);
      expect(fallback.intendedSurfaces.length).toBeGreaterThan(0);
    }
  });

  it("contains no direct portrait paths in depiction consumers", () => {
    const consumers = [
      "app/page.tsx",
      "components/sections/HeroSection.tsx",
      "components/sections/AboutSection.tsx",
    ];
    for (const consumer of consumers) {
      const source = readFileSync(join(process.cwd(), consumer), "utf8");
      expect(source).not.toContain("/images/profile.jpg");
    }
  });
});
