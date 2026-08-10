import type { Metadata } from "next";
import { portfolioContent } from "@/data/content/portfolio-content";
import {
  selectPublishedProjectBySlug,
} from "@/lib/governance/selectors";
import { getSocialPreviewImage } from "@/lib/media/social-preview-fallback";
import assetManifest from "@/data/manifests/asset-manifest.json";
import type { AssetManifest } from "@/lib/governance/models";
import { getCanonicalOrigin } from "@/lib/metadata/site-config";

/**
 * Route metadata generation for SEO, canonical URLs, and social previews.
 *
 * Requirements traced: 4.9, 8.12, 12.4, 12.5, 12.6, 12.7, 12.8, 12.16
 *
 * Key constraints:
 * - Canonical origin must be HTTPS
 * - Title and description are unique per route (nonempty)
 * - OG fields match page metadata exactly
 * - Social preview image comes from a provenance-complete approved asset
 * - No sensitive values (phone, DOB) appear in any metadata field
 * - Uses "metadata" surface for content selectors (same public projection as social fallback)
 */

// Re-export getCanonicalOrigin for backward compatibility
export { getCanonicalOrigin } from "@/lib/metadata/site-config";

// ---------------------------------------------------------------------------
// Route descriptions (unique per route)
// ---------------------------------------------------------------------------

/** Unique route descriptions derived from verified content. */
function getRouteDescription(route: string, projectTitle?: string): string {
  switch (route) {
    case "/":
      return "Full Stack Developer portfolio showcasing projects, skills, and achievements. Building software that entertains and helps people.";
    case "/work":
      return "Projects and case studies by Justin O. Del Rosario, Full Stack Developer.";
    case "/about":
      return "Background, education, achievements, certifications, and skills of Justin O. Del Rosario.";
    case "/contact":
      return "Get in touch with Justin O. Del Rosario via email, GitHub, or LinkedIn.";
    default:
      // Case study routes: /work/[slug]
      if (route.startsWith("/work/") && projectTitle) {
        return `${projectTitle} — case study by Justin O. Del Rosario.`;
      }
      return "Portfolio page by Justin O. Del Rosario.";
  }
}

/** Unique route titles derived from verified content. */
function getRouteTitle(route: string, projectTitle?: string): string {
  switch (route) {
    case "/":
      return "Justin O. Del Rosario | Full Stack Developer";
    case "/work":
      return "Work | Justin O. Del Rosario";
    case "/about":
      return "About | Justin O. Del Rosario";
    case "/contact":
      return "Contact | Justin O. Del Rosario";
    default:
      // Case study routes: /work/[slug]
      if (route.startsWith("/work/") && projectTitle) {
        return `${projectTitle} | Justin O. Del Rosario`;
      }
      return "Justin O. Del Rosario";
  }
}

// ---------------------------------------------------------------------------
// Social preview image
// ---------------------------------------------------------------------------

function getOgImage(origin: string): string {
  const imagePath = getSocialPreviewImage(assetManifest as AssetManifest);
  return `${origin}${imagePath}`;
}

// ---------------------------------------------------------------------------
// Main metadata generator
// ---------------------------------------------------------------------------

/**
 * Generates complete route metadata with unique title/description, a self-canonical,
 * and matching social (Open Graph) fields for any top-level or case-study route.
 *
 * Uses the "metadata" surface for content selectors to ensure the same public
 * projection is used for social fallback and sensitive-surface approvals.
 */
export function generateRouteMetadata(
  route: string,
  projectTitle?: string,
): Metadata {
  const origin = getCanonicalOrigin();
  const title = getRouteTitle(route, projectTitle);
  const description = getRouteDescription(route, projectTitle);
  const canonicalUrl = `${origin}${route}`;
  const ogImage = getOgImage(origin);

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: ogImage,
          width: 1280,
          height: 853,
          alt: "Justin O. Del Rosario, full-stack developer",
        },
      ],
      type: "website",
      locale: "en_US",
      siteName: "Justin O. Del Rosario",
    },
  };
}

/**
 * Generates metadata for a case study page given its slug.
 * Returns metadata with project-specific title/description from verified content,
 * or undefined if the project is not found (caller should handle 404).
 */
export function generateCaseStudyMetadata(slug: string): Metadata | undefined {
  const project = selectPublishedProjectBySlug(
    portfolioContent,
    slug,
    "metadata",
  );
  if (!project) return undefined;

  const projectTitle =
    project.kind === "standard"
      ? (project.title ?? "Project case study")
      : "Confidential Project";

  const route = `/work/${slug}`;
  return generateRouteMetadata(route, projectTitle);
}
