/**
 * Centralized site configuration for metadata, sitemap, robots, and JSON-LD.
 *
 * All modules that need the canonical origin should import from here to ensure
 * a single source of truth for the site URL.
 */

/** Canonical site URL — required for absolute URLs in metadata, sitemap, and JSON-LD. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://justindelrosario.dev";

/**
 * Returns the validated HTTPS canonical origin for the site.
 * Strips trailing slash and validates HTTPS protocol.
 * @throws if the configured origin is not HTTPS.
 */
export function getCanonicalOrigin(): string {
  const origin = SITE_URL;
  if (!origin.startsWith("https://")) {
    throw new Error(
      `Canonical origin must be HTTPS. Got: "${origin.slice(0, 30)}..."`,
    );
  }
  return origin.replace(/\/$/, ""); // strip trailing slash
}
