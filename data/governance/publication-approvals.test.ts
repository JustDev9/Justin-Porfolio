import Ajv from "ajv";
import addFormats from "ajv-formats";
import publicationApprovalSchema from "@/schemas/publication-approval.schema.json";
import approvals from "@/data/governance/publication-approvals.json";

describe("publication-approvals.json", () => {
  let validate: ReturnType<Ajv["compile"]>;

  beforeAll(() => {
    const ajv = new Ajv({ allErrors: true });
    addFormats(ajv);
    validate = ajv.compile(publicationApprovalSchema);
  });

  it("validates against publication-approval.schema.json", () => {
    const valid = validate(approvals);
    if (!valid) {
      expect.fail(`Schema validation failed: ${JSON.stringify(validate.errors, null, 2)}`);
    }
    expect(valid).toBe(true);
  });

  it("contains an approval record for justin-profile", () => {
    const approval = (approvals as Array<Record<string, unknown>>).find(
      (a) => a.id === "approval-justin-profile",
    );
    expect(approval).toBeDefined();
  });

  it("approval-justin-profile has correct fields and status", () => {
    const approval = (approvals as Array<Record<string, unknown>>).find(
      (a) => a.id === "approval-justin-profile",
    )!;

    expect(approval.contentKey).toBe("asset:justin-profile");
    expect(approval.approver).toBe("justin-del-rosario");
    expect(approval.status).toBe("approved");
    expect(approval.approvedSurfaces).toEqual(
      expect.arrayContaining(["page", "metadata", "social-preview"]),
    );
    expect(approval.valueDigest).toMatch(/^sha256:[a-f0-9]{64}$/);
    expect(approval.approvedAt).toBe("2024-01-01T00:00:00Z");
  });
});
