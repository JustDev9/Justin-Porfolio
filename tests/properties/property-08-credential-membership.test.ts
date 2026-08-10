// Feature: portfolio-website, Property 8: Credential and skill structures preserve membership

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type {
  PortfolioContent,
  EducationRecord,
  CertificationRecord,
  SkillGroup,
  ContentValue,
} from "@/lib/governance/models";
import {
  selectPublicCredentials,
  selectPublicSkillGroups,
} from "@/lib/governance/selectors";

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

/** Minimal verified ContentValue factory. */
function verifiedValue<T>(value: T): ContentValue<T> {
  return {
    value,
    verification: "verified",
    evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }],
    sensitive: false,
  };
}

/** Generates a non-empty alphabetic string for names/titles. */
const nameArb = fc
  .array(fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz ".split("")), {
    minLength: 2,
    maxLength: 30,
  })
  .map((chars) => chars.join(""));

/** Generates a period string like "2020 - 2024". */
const periodArb = fc.tuple(
  fc.integer({ min: 2010, max: 2025 }),
  fc.integer({ min: 2010, max: 2025 }),
).map(([a, b]) => `${Math.min(a, b)} - ${Math.max(a, b)}`);

/** Generates a valid EducationRecord with unique ID. */
function educationRecordArb(index: number): fc.Arbitrary<EducationRecord> {
  return fc.tuple(nameArb, nameArb, periodArb, fc.array(nameArb, { minLength: 0, maxLength: 3 }))
    .map(([institution, program, period, highlights]) => ({
      id: `edu-${index}`,
      institution: verifiedValue(institution),
      program: verifiedValue(program),
      period: verifiedValue(period),
      highlights: highlights.map((h) => verifiedValue(h)),
    }));
}

/** Generates a valid CertificationRecord with unique ID. */
function certificationRecordArb(index: number): fc.Arbitrary<CertificationRecord> {
  return fc.tuple(nameArb, nameArb, nameArb)
    .map(([title, provider, duration]) => ({
      id: `cert-${index}`,
      title: verifiedValue(title),
      provider: verifiedValue(provider),
      duration: verifiedValue(duration),
    }));
}

/** Generates a unique skill name based on category and index. */
function skillArb(category: string, index: number): fc.Arbitrary<ContentValue<string>> {
  return nameArb.map((s) => verifiedValue(`${category}-skill-${index}-${s}`));
}

/** Generates a SkillGroup for a specific category with 1-15 skills. */
function skillGroupArb(
  category: "languages" | "frameworks-libraries" | "tools-platforms",
): fc.Arbitrary<SkillGroup> {
  return fc.integer({ min: 1, max: 15 }).chain((count) => {
    const skillArbs = Array.from({ length: count }, (_, i) => skillArb(category, i));
    return fc.tuple(...skillArbs).map((skills) => ({
      category,
      label: verifiedValue(category),
      skills,
    }));
  });
}

/** Generates a full PortfolioContent with education, certifications, and skill groups. */
const credentialPortfolioArb: fc.Arbitrary<PortfolioContent> = fc.tuple(
  fc.integer({ min: 1, max: 5 }),
  fc.integer({ min: 1, max: 8 }),
).chain(([eduCount, certCount]) => {
  const educationArbs = Array.from({ length: eduCount }, (_, i) => educationRecordArb(i));
  const certArbs = Array.from({ length: certCount }, (_, i) => certificationRecordArb(i));

  return fc.tuple(
    fc.tuple(...educationArbs),
    fc.tuple(...certArbs),
    skillGroupArb("languages"),
    skillGroupArb("frameworks-libraries"),
    skillGroupArb("tools-platforms"),
  ).map(([education, certifications, langGroup, fwGroup, toolsGroup]) => ({
    person: {
      name: verifiedValue("Test Person"),
      positioning: verifiedValue("Developer"),
      biography: verifiedValue("Bio."),
      location: verifiedValue("Location"),
      portraitAssetId: "justin-profile" as const,
      email: verifiedValue("test@example.com"),
      github: verifiedValue("https://github.com/test" as const),
      linkedin: verifiedValue("https://linkedin.com/in/test" as const),
    },
    projects: [],
    education: education as unknown as readonly EducationRecord[],
    achievements: [],
    certifications: certifications as unknown as readonly CertificationRecord[],
    skillGroups: [langGroup, fwGroup, toolsGroup] as readonly SkillGroup[],
    approvals: [],
  }));
});

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 8: Credential and skill structures preserve membership", () => {
  it("every source education record appears in the output (no loss)", () => {
    fc.assert(
      fc.property(credentialPortfolioArb, (content) => {
        const credentials = selectPublicCredentials(content);
        const outputIds = credentials.education.map((e) => e.id);
        const sourceIds = content.education.map((e) => e.id);

        expect(outputIds).toEqual(sourceIds);
        expect(credentials.education.length).toBe(content.education.length);
      }),
      { numRuns: 100 },
    );
  });

  it("every source certification appears in the output (no loss)", () => {
    fc.assert(
      fc.property(credentialPortfolioArb, (content) => {
        const credentials = selectPublicCredentials(content);
        const outputIds = credentials.certifications.map((c) => c.id);
        const sourceIds = content.certifications.map((c) => c.id);

        expect(outputIds).toEqual(sourceIds);
        expect(credentials.certifications.length).toBe(content.certifications.length);
      }),
      { numRuns: 100 },
    );
  });

  it("no duplicate education IDs in the output", () => {
    fc.assert(
      fc.property(credentialPortfolioArb, (content) => {
        const credentials = selectPublicCredentials(content);
        const eduIds = credentials.education.map((e) => e.id);
        expect(new Set(eduIds).size).toBe(eduIds.length);
      }),
      { numRuns: 100 },
    );
  });

  it("no duplicate certification IDs in the output", () => {
    fc.assert(
      fc.property(credentialPortfolioArb, (content) => {
        const credentials = selectPublicCredentials(content);
        const certIds = credentials.certifications.map((c) => c.id);
        expect(new Set(certIds).size).toBe(certIds.length);
      }),
      { numRuns: 100 },
    );
  });

  it("each skill appears in exactly one category (no duplication across groups)", () => {
    fc.assert(
      fc.property(credentialPortfolioArb, (content) => {
        const groups = selectPublicSkillGroups(content);
        const allSkills = groups.flatMap((g) => g.skills);
        const uniqueSkills = new Set(allSkills);

        // No skill is duplicated across groups
        expect(allSkills.length).toBe(uniqueSkills.size);
      }),
      { numRuns: 100 },
    );
  });

  it("all source skills are present in the output (no loss)", () => {
    fc.assert(
      fc.property(credentialPortfolioArb, (content) => {
        const groups = selectPublicSkillGroups(content);
        const outputSkills = groups.flatMap((g) => g.skills);

        // Each source skill value should appear in the output
        for (const sourceGroup of content.skillGroups) {
          for (const skill of sourceGroup.skills) {
            expect(outputSkills).toContain(skill.value);
          }
        }

        // Total count should match
        const sourceSkillCount = content.skillGroups.reduce(
          (sum, g) => sum + g.skills.length,
          0,
        );
        expect(outputSkills.length).toBe(sourceSkillCount);
      }),
      { numRuns: 100 },
    );
  });

  it("skill group categories are exactly ['languages', 'frameworks-libraries', 'tools-platforms']", () => {
    fc.assert(
      fc.property(credentialPortfolioArb, (content) => {
        const groups = selectPublicSkillGroups(content);
        const categories = groups.map((g) => g.category);
        expect(categories).toEqual(["languages", "frameworks-libraries", "tools-platforms"]);
      }),
      { numRuns: 100 },
    );
  });

  it("required fields (institution, program for education; title, provider for cert) are present", () => {
    fc.assert(
      fc.property(credentialPortfolioArb, (content) => {
        const credentials = selectPublicCredentials(content);

        // Every education record has institution and program
        for (const edu of credentials.education) {
          expect(edu.institution).toBeDefined();
          expect(edu.institution).not.toBe(undefined);
          expect(edu.program).toBeDefined();
          expect(edu.program).not.toBe(undefined);
        }

        // Every certification record has title and provider
        for (const cert of credentials.certifications) {
          expect(cert.title).toBeDefined();
          expect(cert.title).not.toBe(undefined);
          expect(cert.provider).toBeDefined();
          expect(cert.provider).not.toBe(undefined);
        }
      }),
      { numRuns: 100 },
    );
  });
});
