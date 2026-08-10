import { portfolioContent } from "@/data/content/portfolio-content";
import {
  selectPublicPerson,
  selectPublicContacts,
  selectPublishedProjectBySlug,
  type PublicStandardProject,
  type PublicNdaProject,
} from "@/lib/governance/selectors";
import { getCanonicalOrigin } from "./route-metadata";

/**
 * JSON-LD structured data generators for Person and CreativeWork schemas.
 *
 * Requirements traced: 4.9, 12.12, 12.13, 12.14, 12.16
 *
 * Key constraints:
 * - Only verified public values via "jsonld" surface
 * - Every internal URL uses the exact route canonical (absolute HTTPS)
 * - No sensitive values (phone, DOB)
 * - No fabricated claims — omit fields that lack verified values
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface PersonJsonLd {
  "@context": "https://schema.org";
  "@type": "Person";
  name?: string;
  url: string;
  jobTitle?: string;
  description?: string;
  address?: { "@type": "PostalAddress"; addressLocality?: string };
  sameAs?: string[];
  email?: string;
  image?: string;
}

export interface CreativeWorkJsonLd {
  "@context": "https://schema.org";
  "@type": "CreativeWork";
  name?: string;
  url: string;
  description?: string;
  author?: { "@type": "Person"; name?: string; url?: string };
}

// ---------------------------------------------------------------------------
// Person JSON-LD (schema.org/Person)
// ---------------------------------------------------------------------------

/**
 * Generates a schema.org Person JSON-LD object using only verified public values
 * from the "jsonld" governance surface.
 *
 * @param canonicalOrigin - Optional override for the canonical origin URL.
 *   Defaults to the value from `getCanonicalOrigin()`.
 */
export function generatePersonJsonLd(canonicalOrigin?: string): PersonJsonLd {
  const person = selectPublicPerson(portfolioContent, "jsonld");
  const contacts = selectPublicContacts(portfolioContent, "jsonld");
  const origin = canonicalOrigin ?? getCanonicalOrigin();

  const sameAs: string[] = [];
  let emailValue: string | undefined;

  for (const channel of contacts) {
    if (channel.link.availability === "available" && channel.link.href) {
      if (channel.kind === "github" || channel.kind === "linkedin") {
        sameAs.push(channel.link.href);
      }
      if (channel.kind === "email" && channel.value) {
        emailValue = channel.value;
      }
    }
  }

  const jsonLd: PersonJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    url: origin,
  };

  if (person.name) jsonLd.name = person.name;
  if (person.positioning) jsonLd.jobTitle = person.positioning;
  if (person.biography) jsonLd.description = person.biography;
  if (person.location) {
    jsonLd.address = {
      "@type": "PostalAddress",
      addressLocality: person.location,
    };
  }
  if (sameAs.length > 0) jsonLd.sameAs = sameAs;
  if (emailValue) jsonLd.email = emailValue;
  jsonLd.image = `${origin}/images/profile.jpg`;

  return jsonLd;
}

// ---------------------------------------------------------------------------
// CreativeWork JSON-LD (schema.org/CreativeWork)
// ---------------------------------------------------------------------------

/**
 * Generates a schema.org CreativeWork JSON-LD object for a published project.
 *
 * - Standard projects include title, summary/overview, and author reference.
 * - NDA projects include only role and general capability (no detailed content).
 * - Returns null for unknown slugs.
 *
 * @param slug - The project slug (URL-safe identifier).
 * @param canonicalOrigin - Optional override for the canonical origin URL.
 *   Defaults to the value from `getCanonicalOrigin()`.
 */
export function generateProjectJsonLd(
  slug: string,
  canonicalOrigin?: string,
): CreativeWorkJsonLd | null {
  const project = selectPublishedProjectBySlug(
    portfolioContent,
    slug,
    "jsonld",
  );
  if (!project) return null;

  const origin = canonicalOrigin ?? getCanonicalOrigin();
  const canonicalUrl = `${origin}/work/${slug}`;
  const person = selectPublicPerson(portfolioContent, "jsonld");

  const jsonLd: CreativeWorkJsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    url: canonicalUrl,
  };

  if (project.kind === "standard") {
    const standardProject = project as PublicStandardProject;
    if (standardProject.title) jsonLd.name = standardProject.title;
    if (standardProject.overview) {
      jsonLd.description = standardProject.overview;
    } else if (standardProject.summary) {
      jsonLd.description = standardProject.summary;
    }
  } else {
    // NDA project: include only role and general capability
    const ndaProject = project as PublicNdaProject;
    if (ndaProject.role) jsonLd.name = ndaProject.role;
    if (ndaProject.generalCapability) {
      jsonLd.description = ndaProject.generalCapability;
    }
  }

  // Author reference
  if (person.name) {
    jsonLd.author = {
      "@type": "Person",
      name: person.name,
      url: origin,
    };
  }

  return jsonLd;
}

// ---------------------------------------------------------------------------
// Legacy alias — keeps backward compatibility with existing page imports
// ---------------------------------------------------------------------------

/**
 * @deprecated Use `generateProjectJsonLd` instead. Kept for backward compat.
 */
export function generateCreativeWorkJsonLd(
  slug: string,
): Record<string, unknown> | undefined {
  const result = generateProjectJsonLd(slug);
  return result ? (result as unknown as Record<string, unknown>) : undefined;
}
