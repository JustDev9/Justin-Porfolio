// Feature: portfolio-website, Property 7: External links are truthful and isolated

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type {
  PortfolioContent,
  ProjectRecord,
  ContentValue,
  HttpsUrl,
} from "@/lib/governance/models";
import {
  selectPublishedProjects,
  selectPublicContacts,
  type PublicStandardProject,
  type PublicContactChannel,
} from "@/lib/governance/selectors";

// ---------------------------------------------------------------------------
// Arbitrary helpers
// ---------------------------------------------------------------------------

function verifiedContentValue<T>(value: fc.Arbitrary<T>): fc.Arbitrary<ContentValue<T>> {
  return value.map((v) => ({
    value: v,
    verification: "verified" as const,
    evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }],
    sensitive: false,
  }));
}

const arbNonEmptyString = fc
  .string({ minLength: 1, maxLength: 80 })
  .filter((s) => s.trim().length > 0);

/**
 * Generates a valid HTTPS URL that round-trips through `new URL().href`.
 * The selector's `isHttpsUrl` requires `parsed.href === value`.
 */
const arbValidHttpsUrl: fc.Arbitrary<HttpsUrl> = fc
  .webUrl({ validSchemes: ["https"], withFragments: false, withQueryParameters: false })
  .map((url) => {
    try {
      const parsed = new URL(url);
      return parsed.href as HttpsUrl;
    } catch {
      return "https://example.com/" as HttpsUrl;
    }
  });

/**
 * Generates an invalid URL string (non-HTTPS) cast as HttpsUrl to test
 * the selector's validation behavior.
 */
const arbInvalidUrl: fc.Arbitrary<HttpsUrl> = fc.constantFrom(
  "http://insecure.example.com/" as HttpsUrl,
  "ftp://files.example.com/path" as HttpsUrl,
  "not-a-url" as HttpsUrl,
  "" as HttpsUrl,
  "javascript:alert(1)" as HttpsUrl,
);

const arbSlug = fc
  .stringMatching(/^[a-z0-9]+(-[a-z0-9]+)*$/, { minLength: 2, maxLength: 30 })
  .filter((s) => s.length >= 2);

const arbProjectField = fc.constantFrom("clay" as const, "moss" as const, "slate" as const);

// ---------------------------------------------------------------------------
// URL variation: present valid HTTPS, present non-HTTPS, or absent
// ---------------------------------------------------------------------------

type UrlVariation = ContentValue<HttpsUrl> | undefined;

const arbUrlPresent: fc.Arbitrary<UrlVariation> = fc.oneof(
  verifiedContentValue(arbValidHttpsUrl),
  verifiedContentValue(arbInvalidUrl),
);

const arbUrlVariation: fc.Arbitrary<UrlVariation> = fc.oneof(
  { weight: 3, arbitrary: verifiedContentValue(arbValidHttpsUrl) },
  { weight: 2, arbitrary: verifiedContentValue(arbInvalidUrl) },
  { weight: 2, arbitrary: fc.constant(undefined) },
);

// ---------------------------------------------------------------------------
// Project record with random URL variations
// ---------------------------------------------------------------------------

function arbProjectWithLinkVariations(index: number): fc.Arbitrary<ProjectRecord> {
  return fc.record({
    id: fc.constant(`link-project-${index}`),
    slug: arbSlug.map((s) => `${s}-lnk-${index}`),
    publicationStatus: fc.constant("published" as const),
    nda: fc.constant(false as const),
    title: verifiedContentValue(arbNonEmptyString).map((cv) => cv as ContentValue<string>),
    role: verifiedContentValue(arbNonEmptyString),
    summary: verifiedContentValue(arbNonEmptyString),
    overview: verifiedContentValue(arbNonEmptyString),
    technologies: fc.constant([] as readonly ContentValue<string>[]),
    sourceUrl: arbUrlVariation,
    liveUrl: arbUrlVariation,
    mediaAssetIds: fc.constant([] as readonly string[]),
    projectField: arbProjectField,
  });
}

// ---------------------------------------------------------------------------
// Contact channel variations
// ---------------------------------------------------------------------------

const arbValidEmail = fc
  .tuple(
    fc.string({ minLength: 1, maxLength: 20 }).filter((s) => /^[a-z0-9]+$/i.test(s)),
    fc.string({ minLength: 1, maxLength: 15 }).filter((s) => /^[a-z0-9]+$/i.test(s)),
    fc.constantFrom("com", "org", "net", "io"),
  )
  .map(([local, domain, tld]) => `${local}@${domain}.${tld}`);

const arbInvalidEmail = fc.constantFrom(
  "not-an-email",
  "@missing-local.com",
  "missing-domain@",
  "spaces in@email.com",
  "",
);

const arbEmailVariation = fc.oneof(
  { weight: 3, arbitrary: arbValidEmail },
  { weight: 2, arbitrary: arbInvalidEmail },
);

const arbGithubVariation: fc.Arbitrary<HttpsUrl> = fc.oneof(
  { weight: 3, arbitrary: arbValidHttpsUrl },
  { weight: 2, arbitrary: arbInvalidUrl },
);

const arbLinkedinVariation: fc.Arbitrary<HttpsUrl> = fc.oneof(
  { weight: 3, arbitrary: arbValidHttpsUrl },
  { weight: 2, arbitrary: arbInvalidUrl },
);

// ---------------------------------------------------------------------------
// Portfolio content builders
// ---------------------------------------------------------------------------

function arbPortfolioWithLinkProjects(
  projects: fc.Arbitrary<ProjectRecord[]>,
): fc.Arbitrary<PortfolioContent> {
  return projects.map((projs) => ({
    person: {
      name: { value: "Test", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      positioning: { value: "Dev", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      biography: { value: "Bio", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      location: { value: "Earth", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      portraitAssetId: "justin-profile" as const,
      email: { value: "test@example.com", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      github: { value: "https://github.com/test" as HttpsUrl, verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      linkedin: { value: "https://linkedin.com/in/test" as HttpsUrl, verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
    },
    projects: projs,
    education: [],
    achievements: [],
    certifications: [],
    skillGroups: [],
    approvals: [],
  }));
}

function arbPortfolioWithContactVariations(): fc.Arbitrary<PortfolioContent> {
  return fc
    .tuple(arbEmailVariation, arbGithubVariation, arbLinkedinVariation)
    .map(([email, github, linkedin]) => ({
      person: {
        name: { value: "Test", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
        positioning: { value: "Dev", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
        biography: { value: "Bio", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
        location: { value: "Earth", verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
        portraitAssetId: "justin-profile" as const,
        email: { value: email, verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
        github: { value: github, verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
        linkedin: { value: linkedin, verification: "verified" as const, evidence: [{ source: "test", verifiedAt: "2024-01-01T00:00:00Z" }], sensitive: false },
      },
      projects: [],
      education: [],
      achievements: [],
      certifications: [],
      skillGroups: [],
      approvals: [],
    }));
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

function isValidHttpsUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.href === value;
  } catch {
    return false;
  }
}

function isValidEmail(value: string | undefined): boolean {
  if (!value) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 7: External links are truthful and isolated", () => {
  it("project links: available links are HTTPS, absent/invalid produce unavailable, no fabrication", () => {
    const arbProjects = fc
      .integer({ min: 1, max: 5 })
      .chain((count) =>
        fc.tuple(...Array.from({ length: count }, (_, i) => arbProjectWithLinkVariations(i))),
      )
      .map((tuple) => [...tuple]);

    const arbContent = arbPortfolioWithLinkProjects(arbProjects);

    fc.assert(
      fc.property(arbContent, (content) => {
        const projections = selectPublishedProjects(content, "page");

        for (let i = 0; i < projections.length; i++) {
          const projection = projections[i] as PublicStandardProject;
          const source = content.projects[i];

          // --- Source URL checks ---
          if (source.sourceUrl === undefined) {
            // Absent source → unavailable, no href
            expect(projection.source.availability).toBe("unavailable");
            expect(projection.source.href).toBeUndefined();
          } else if (isValidHttpsUrl(source.sourceUrl.value)) {
            // Valid HTTPS → available with exact match
            expect(projection.source.availability).toBe("available");
            expect(projection.source.href).toBe(source.sourceUrl.value);
          } else {
            // Invalid URL → unavailable, no href
            expect(projection.source.availability).toBe("unavailable");
            expect(projection.source.href).toBeUndefined();
          }

          // --- Live URL checks ---
          if (source.liveUrl === undefined) {
            // Absent source → unavailable, no href
            expect(projection.live.availability).toBe("unavailable");
            expect(projection.live.href).toBeUndefined();
          } else if (isValidHttpsUrl(source.liveUrl.value)) {
            // Valid HTTPS → available with exact match
            expect(projection.live.availability).toBe("available");
            expect(projection.live.href).toBe(source.liveUrl.value);
          } else {
            // Invalid URL → unavailable, no href
            expect(projection.live.availability).toBe("unavailable");
            expect(projection.live.href).toBeUndefined();
          }

          // --- No fabrication ---
          // If source href is available, it must be an absolute HTTPS URL
          if (projection.source.availability === "available") {
            expect(projection.source.href).toBeDefined();
            expect(projection.source.href!.startsWith("https://")).toBe(true);
            // Must match source exactly — not modified
            expect(projection.source.href).toBe(source.sourceUrl!.value);
          }
          if (projection.live.availability === "available") {
            expect(projection.live.href).toBeDefined();
            expect(projection.live.href!.startsWith("https://")).toBe(true);
            // Must match source exactly — not modified
            expect(projection.live.href).toBe(source.liveUrl!.value);
          }

          // If sourceUrl is undefined/invalid, projection must not fabricate an href
          if (source.sourceUrl === undefined || !isValidHttpsUrl(source.sourceUrl.value)) {
            expect(projection.source.href).toBeUndefined();
          }
          if (source.liveUrl === undefined || !isValidHttpsUrl(source.liveUrl.value)) {
            expect(projection.live.href).toBeUndefined();
          }
        }
      }),
      { numRuns: 100 },
    );
  });

  it("contact links: email produces mailto:, HTTPS links are exact, invalid produces unavailable", () => {
    const arbContent = arbPortfolioWithContactVariations();

    fc.assert(
      fc.property(arbContent, (content) => {
        const contacts = selectPublicContacts(content, "page");

        expect(contacts.length).toBe(3);

        for (const channel of contacts) {
          if (channel.link.availability === "available") {
            // Every available link must be either HTTPS or mailto:
            expect(channel.link.href).toBeDefined();
            const href = channel.link.href!;
            const isHttps = href.startsWith("https://");
            const isMailto = href.startsWith("mailto:");
            expect(isHttps || isMailto).toBe(true);
          }
        }

        // --- Email channel ---
        const emailChannel = contacts.find((c) => c.kind === "email")!;
        const emailSource = content.person.email.value;

        if (isValidEmail(emailSource)) {
          // Valid email → available with mailto: + exact email
          expect(emailChannel.link.availability).toBe("available");
          expect(emailChannel.link.href).toBe(`mailto:${emailSource}`);
        } else {
          // Invalid email → unavailable, no href
          expect(emailChannel.link.availability).toBe("unavailable");
          expect(emailChannel.link.href).toBeUndefined();
        }

        // --- GitHub channel ---
        const githubChannel = contacts.find((c) => c.kind === "github")!;
        const githubSource = content.person.github.value;

        if (isValidHttpsUrl(githubSource)) {
          // Valid HTTPS → available with exact match
          expect(githubChannel.link.availability).toBe("available");
          expect(githubChannel.link.href).toBe(githubSource);
        } else {
          // Invalid → unavailable, no href
          expect(githubChannel.link.availability).toBe("unavailable");
          expect(githubChannel.link.href).toBeUndefined();
        }

        // --- LinkedIn channel ---
        const linkedinChannel = contacts.find((c) => c.kind === "linkedin")!;
        const linkedinSource = content.person.linkedin.value;

        if (isValidHttpsUrl(linkedinSource)) {
          // Valid HTTPS → available with exact match
          expect(linkedinChannel.link.availability).toBe("available");
          expect(linkedinChannel.link.href).toBe(linkedinSource);
        } else {
          // Invalid → unavailable, no href
          expect(linkedinChannel.link.availability).toBe("unavailable");
          expect(linkedinChannel.link.href).toBeUndefined();
        }

        // --- No fabrication across all channels ---
        for (const channel of contacts) {
          if (channel.link.availability === "unavailable") {
            // Unavailable channels must never have an href
            expect(channel.link.href).toBeUndefined();
          }
        }
      }),
      { numRuns: 100 },
    );
  });
});
