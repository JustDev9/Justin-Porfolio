import Ajv from "ajv";
import addFormats from "ajv-formats";
import assetManifestSchema from "@/schemas/asset-manifest.schema.json";
import assetManifest from "@/data/manifests/asset-manifest.json";

describe("asset-manifest.json", () => {
  let validate: ReturnType<Ajv["compile"]>;

  beforeAll(() => {
    const ajv = new Ajv({ allErrors: true });
    addFormats(ajv);
    validate = ajv.compile(assetManifestSchema);
  });

  it("validates against asset-manifest.schema.json", () => {
    const valid = validate(assetManifest);
    if (!valid) {
      expect.fail(`Schema validation failed: ${JSON.stringify(validate.errors, null, 2)}`);
    }
    expect(valid).toBe(true);
  });

  it("contains a justin-profile entry", () => {
    const entry = (assetManifest as Array<Record<string, unknown>>).find(
      (a) => a.assetId === "justin-profile",
    );
    expect(entry).toBeDefined();
  });

  it("justin-profile has correct required fields", () => {
    const entry = (assetManifest as Array<Record<string, unknown>>).find(
      (a) => a.assetId === "justin-profile",
    )!;

    expect(entry.repositoryPath).toBe("public/images/profile.jpg");
    expect(entry.mediaCategory).toBe("image");
    expect(entry.intendedSurfaces).toEqual(
      expect.arrayContaining(["opening-statement", "about-page", "social-preview"]),
    );
    expect(entry.publicationStatus).toBe("approved");
    expect(entry.width).toBeGreaterThan(0);
    expect(entry.height).toBeGreaterThan(0);
  });

  it("justin-profile alt text is informative and at most 150 characters", () => {
    const entry = (assetManifest as Array<Record<string, unknown>>).find(
      (a) => a.assetId === "justin-profile",
    )!;

    const alt = entry.alt as { classification: string; text: string };
    expect(alt.classification).toBe("informative");
    expect(alt.text.length).toBeGreaterThan(0);
    expect(alt.text.length).toBeLessThanOrEqual(150);
  });

  it("justin-profile provenance is owner-supplied with approval reference", () => {
    const entry = (assetManifest as Array<Record<string, unknown>>).find(
      (a) => a.assetId === "justin-profile",
    )!;

    const provenance = entry.provenance as { type: string; publicationApprovalId: string };
    expect(provenance.type).toBe("owner-supplied");
    expect(provenance.publicationApprovalId).toBe("approval-justin-profile");
  });

  it("justin-profile approval reference exists in publication-approvals.json", async () => {
    const { default: approvals } = await import(
      "@/data/governance/publication-approvals.json"
    );
    const approval = (approvals as Array<Record<string, unknown>>).find(
      (a) => a.id === "approval-justin-profile",
    );
    expect(approval).toBeDefined();
    expect(approval!.contentKey).toBe("asset:justin-profile");
    expect(approval!.status).toBe("approved");
  });
});
