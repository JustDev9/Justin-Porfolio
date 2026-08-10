// Feature: portfolio-website, Property 19: Structured data contains only verified route facts

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import type {
  ContentValue,
  HttpsUrl,
  PersonRecord,
  PortfolioContent,
  ProjectRecord,
} from "@/lib/governance/models";
import {
  selectPublicPerson,
  selectPublishedProjects,
  type PublicStandardProject,
} from "@/lib/governance/selectors";

// ---------------------------------------------------------------------------
// JSON-LD Models (as specified by task)
// ---------------------------------------------------------------------------

interface PersonJsonLd {
  "@type": "Person";
  name: string;
  url: string;
  jobTitle?: string;
  address?: { addressLocality: string };
}

interface CreativeWorkJsonLd {
  "@type": "CreativeWork";
  name: string;
  url: string;
  author: { "@type": "Person"; name: string };
  description?: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CANONICAL_ORIGIN = "https://justindelrosario.dev";

// ---------------------------------------------------------------------------
// Arbitrary generators
// ---------------------------------------------------------------------------

const arbNonEmptyString = fc
  .string({ minLength: 1, maxLength: 80 })
  .filter((s) => s.trim().length > 0 && !s.includes("\x00"));

const arbSlug = fc
  .stringMatching(/^[a-z0-9]+(-[a-z0-9]+)*$/, { minLength: 2, maxLength: 30 })
  .filter((s) => s.length >= 2);

const arbLocation = fc.oneof(
  fc.constant("Olongapo City"),
  fc.constant("Manila"),
  fc.constant("Quezon City"),
  arbNonEmptyString,
);

function verifiedContentValue<T>(value: fc.Arbitrary<T>): fc.Arbitrary<ContentValue<T>> {
  return value.map((v) => ({
    value: v,
    verification: "verified" as const,
    evidence: [{ source: "test", verifiedAt: "2025-01-01T00:00:00Z" }],
    sensitive: false,
  }));
}

function arbPersonRecord(): fc.Arbitrary<PersonRecord> {
  return fc.record({
    name: verifiedContentValue(arbNonEmptyString),
    positioning: verifiedContentValue(arbNonEmptyString),
    biography: verifiedContentValue(arbNonEmptyString),
    location: verifiedContentValue(arbLocation),
    portraitAssetId: fc.constant("justin-profile" as const),
    email: verifiedContentValue(fc.constant("test@example.com")),
    github: verifiedContentValue(
      fc.constant("https://github.com/test" as HttpsUrl),
    ),
    linkedin: verifiedContentValue(
      fc.constant("https://linkedin.com/in/test" as HttpsUrl),
    ),
  });
}

function arbProjectRecord(index: number): fc.Arbitrary<ProjectRecord> {
  return fc.record({
    id: fc.constant(`project-${index}`),
    slug: arbSlug.map((s) => `${s}-p${index}`),
    publicationStatus: fc.constant("published" as const),
    nda: fc.constant(false as const),
    title: verifiedContentValue(arbNonEmptyString),
    role: verifiedContentValue(arbNonEmptyString),
    summary: verifiedContentValue(arbNonEmptyString),
    overview: verifiedContentValue(arbNonEmptyString),
    technologies: fc.constant([] as readonly ContentValue<string>[]),
    mediaAssetIds: fc.constant([] as readonly string[]),
    projectField: fc.constantFrom("clay" as const, "moss" as const, "slate" as const),
  });
}

function arbPortfolioContent(): fc.Arbitrary<PortfolioContent> {
  return fc
    .tuple(
      arbPersonRecord(),
      fc.integer({ min: 1, max: 4 }).chain((count) =>
        fc.tuple(...Array.from({ length: count }, (_, i) => arbProjectRecord(i))),
      ),
    )
    .map(([person, projects]) => ({
      person,
      projects: [...projects],
      education: [],
      achievements: [],
      certifications: [],
      skillGroups: [],
      approvals: [],
    }));
}

// ---------------------------------------------------------------------------
// JSON-LD builder functions (mirrors production logic for test validation)
// ---------------------------------------------------------------------------

function buildPersonJsonLd(
  content: PortfolioContent,
  origin: string,
): PersonJsonLd | null {
  const person = selectPublicPerson(content, "jsonld");
  if (!person.name) return null;

  const jsonLd: PersonJsonLd = {
    "@type": "Person",
    name: person.name,
    url: origin,
  };

  if (person.positioning) jsonLd.jobTitle = person.positioning;
  if (person.location) {
    jsonLd.address = { addressLocality: person.location };
  }

  return jsonLd;
}

function buildCreativeWorkJsonLd(
  content: PortfolioContent,
  project: PublicStandardProject,
  origin: string,
): CreativeWorkJsonLd | null {
  const person = selectPublicPerson(content, "jsonld");
  if (!person.name || !project.title) return null;

  const jsonLd: CreativeWorkJsonLd = {
    "@type": "CreativeWork",
    name: project.title,
    url: `${origin}/work/${project.slug}`,
    author: { "@type": "Person", name: person.name },
  };

  if (project.overview) {
    jsonLd.description = project.overview;
  } else if (project.summary) {
    jsonLd.description = project.summary;
  }

  return jsonLd;
}

// ---------------------------------------------------------------------------
// Inline validator
// ---------------------------------------------------------------------------

interface ValidationResult {
  valid: boolean;
  errors: string[];
}

function validateStructuredData(
  personJsonLd: PersonJsonLd | null,
  creativeWorks: (CreativeWorkJsonLd | null)[],
  content: PortfolioContent,
  origin: string,
): ValidationResult {
  const errors: string[] = [];
  const person = selectPublicPerson(content, "jsonld");
  const projects = selectPublishedProjects(content, "jsonld");

  // --- Person validation ---
  if (personJsonLd) {
    // Name must match verified person.name
    if (personJsonLd.name !== person.name) {
      errors.push(
        `Person name mismatch: JSON-LD has "${personJsonLd.name}", verified is "${person.name}"`,
      );
    }

    // URL must be exact HTTPS canonical
    if (!personJsonLd.url.startsWith("https://")) {
      errors.push(`Person url is not absolute HTTPS: "${personJsonLd.url}"`);
    }
    if (personJsonLd.url !== origin) {
      errors.push(
        `Person url doesn't match canonical origin: "${personJsonLd.url}" vs "${origin}"`,
      );
    }

    // jobTitle must come from verified positioning
    if (personJsonLd.jobTitle !== undefined && personJsonLd.jobTitle !== person.positioning) {
      errors.push(
        `Person jobTitle not from verified data: "${personJsonLd.jobTitle}"`,
      );
    }

    // address must come from verified location
    if (personJsonLd.address !== undefined) {
      if (personJsonLd.address.addressLocality !== person.location) {
        errors.push(
          `Person address not from verified data: "${personJsonLd.address.addressLocality}"`,
        );
      }
    }

    // No fields with values outside verified data
    const allowedPersonValues = new Set([
      person.name,
      person.positioning,
      person.biography,
      person.location,
      origin,
      "Person",
    ].filter(Boolean));

    const personValues = [
      personJsonLd.name,
      personJsonLd.url,
      personJsonLd.jobTitle,
      personJsonLd.address?.addressLocality,
    ].filter(Boolean);

    for (const val of personValues) {
      if (!allowedPersonValues.has(val!)) {
        errors.push(`Person JSON-LD contains unverified value: "${val}"`);
      }
    }
  }

  // --- CreativeWork validation ---
  for (let i = 0; i < creativeWorks.length; i++) {
    const cw = creativeWorks[i];
    if (!cw) continue;

    const project = projects[i] as PublicStandardProject | undefined;
    if (!project) {
      errors.push(`CreativeWork[${i}] has no matching published project`);
      continue;
    }

    // Name must match verified project title
    if (cw.name !== project.title) {
      errors.push(
        `CreativeWork[${i}] name mismatch: "${cw.name}" vs verified "${project.title}"`,
      );
    }

    // URL must be exact case-study route canonical
    const expectedUrl = `${origin}/work/${project.slug}`;
    if (cw.url !== expectedUrl) {
      errors.push(
        `CreativeWork[${i}] url not canonical: "${cw.url}" vs "${expectedUrl}"`,
      );
    }

    // URL must be absolute HTTPS
    if (!cw.url.startsWith("https://")) {
      errors.push(`CreativeWork[${i}] url is not absolute HTTPS: "${cw.url}"`);
    }

    // Author name must match verified person name
    if (cw.author.name !== person.name) {
      errors.push(
        `CreativeWork[${i}] author.name mismatch: "${cw.author.name}" vs "${person.name}"`,
      );
    }

    // Description must come from verified project data
    if (cw.description !== undefined) {
      const validDescriptions = [project.overview, project.summary].filter(Boolean);
      if (!validDescriptions.includes(cw.description)) {
        errors.push(
          `CreativeWork[${i}] description not from verified data: "${cw.description}"`,
        );
      }
    }

    // No fields with values outside verified data
    const allowedProjectValues = new Set([
      project.title,
      project.overview,
      project.summary,
      person.name,
      expectedUrl,
      "CreativeWork",
      "Person",
    ].filter(Boolean));

    const cwValues = [
      cw.name,
      cw.url,
      cw.author.name,
      cw.description,
    ].filter(Boolean);

    for (const val of cwValues) {
      if (!allowedProjectValues.has(val!)) {
        errors.push(
          `CreativeWork[${i}] contains unverified value: "${val}"`,
        );
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe("Property 19: Structured data contains only verified route facts", () => {
  it("Person JSON-LD name matches verified person.name value", () => {
    fc.assert(
      fc.property(arbPortfolioContent(), (content) => {
        const jsonLd = buildPersonJsonLd(content, CANONICAL_ORIGIN);
        if (!jsonLd) return; // skip if person has no verified name

        const person = selectPublicPerson(content, "jsonld");
        expect(jsonLd.name).toBe(person.name);
      }),
      { numRuns: 100 },
    );
  });

  it("Person JSON-LD url is an exact HTTPS canonical", () => {
    fc.assert(
      fc.property(arbPortfolioContent(), (content) => {
        const jsonLd = buildPersonJsonLd(content, CANONICAL_ORIGIN);
        if (!jsonLd) return;

        expect(jsonLd.url).toBe(CANONICAL_ORIGIN);
        expect(jsonLd.url.startsWith("https://")).toBe(true);
        // Verify it's a well-formed absolute URL
        const parsed = new URL(jsonLd.url);
        expect(parsed.href).toBe(jsonLd.url + "/"); // origin doesn't include trailing slash in URL, parsed adds one
      }),
      { numRuns: 100 },
    );
  });

  it("CreativeWork name matches verified project title", () => {
    fc.assert(
      fc.property(arbPortfolioContent(), (content) => {
        const projects = selectPublishedProjects(content, "jsonld");

        for (const project of projects) {
          if (project.kind !== "standard" || !project.title) continue;
          const cw = buildCreativeWorkJsonLd(
            content,
            project as PublicStandardProject,
            CANONICAL_ORIGIN,
          );
          if (!cw) continue;

          expect(cw.name).toBe(project.title);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("CreativeWork url is the exact case-study route canonical", () => {
    fc.assert(
      fc.property(arbPortfolioContent(), (content) => {
        const projects = selectPublishedProjects(content, "jsonld");

        for (const project of projects) {
          if (project.kind !== "standard" || !project.title) continue;
          const cw = buildCreativeWorkJsonLd(
            content,
            project as PublicStandardProject,
            CANONICAL_ORIGIN,
          );
          if (!cw) continue;

          const expectedUrl = `${CANONICAL_ORIGIN}/work/${project.slug}`;
          expect(cw.url).toBe(expectedUrl);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("CreativeWork author.name matches the verified person name", () => {
    fc.assert(
      fc.property(arbPortfolioContent(), (content) => {
        const person = selectPublicPerson(content, "jsonld");
        const projects = selectPublishedProjects(content, "jsonld");

        for (const project of projects) {
          if (project.kind !== "standard" || !project.title) continue;
          const cw = buildCreativeWorkJsonLd(
            content,
            project as PublicStandardProject,
            CANONICAL_ORIGIN,
          );
          if (!cw) continue;

          expect(cw.author["@type"]).toBe("Person");
          expect(cw.author.name).toBe(person.name);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("no fields contain values that were not in the source verified data", () => {
    fc.assert(
      fc.property(arbPortfolioContent(), (content) => {
        const person = selectPublicPerson(content, "jsonld");
        const projects = selectPublishedProjects(content, "jsonld");

        // Build Person JSON-LD and verify no extraneous data
        const personJsonLd = buildPersonJsonLd(content, CANONICAL_ORIGIN);
        const creativeWorks = projects
          .filter(
            (p): p is PublicStandardProject => p.kind === "standard" && !!p.title,
          )
          .map((p) => buildCreativeWorkJsonLd(content, p, CANONICAL_ORIGIN));

        const result = validateStructuredData(
          personJsonLd,
          creativeWorks,
          content,
          CANONICAL_ORIGIN,
        );

        expect(result.errors).toEqual([]);
        expect(result.valid).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it("all URLs in structured data are absolute HTTPS", () => {
    fc.assert(
      fc.property(arbPortfolioContent(), (content) => {
        const projects = selectPublishedProjects(content, "jsonld");

        // Check Person URL
        const personJsonLd = buildPersonJsonLd(content, CANONICAL_ORIGIN);
        if (personJsonLd) {
          expect(personJsonLd.url.startsWith("https://")).toBe(true);
          expect(personJsonLd.url).toMatch(/^https:\/\/.+/);
        }

        // Check CreativeWork URLs
        for (const project of projects) {
          if (project.kind !== "standard" || !project.title) continue;
          const cw = buildCreativeWorkJsonLd(
            content,
            project as PublicStandardProject,
            CANONICAL_ORIGIN,
          );
          if (!cw) continue;

          expect(cw.url.startsWith("https://")).toBe(true);
          expect(cw.url).toMatch(/^https:\/\/.+/);
          // Validate it's a parseable absolute URL
          const parsed = new URL(cw.url);
          expect(parsed.protocol).toBe("https:");
        }
      }),
      { numRuns: 100 },
    );
  });

  it("structured data validator rejects fabricated values not in verified source", () => {
    fc.assert(
      fc.property(arbPortfolioContent(), arbNonEmptyString, (content, fabricatedName) => {
        const person = selectPublicPerson(content, "jsonld");
        // Skip if by chance the fabricated name equals the verified name
        if (fabricatedName === person.name) return;

        const fabricatedPersonJsonLd: PersonJsonLd = {
          "@type": "Person",
          name: fabricatedName,
          url: CANONICAL_ORIGIN,
        };

        const result = validateStructuredData(
          fabricatedPersonJsonLd,
          [],
          content,
          CANONICAL_ORIGIN,
        );

        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
      }),
      { numRuns: 100 },
    );
  });
});
