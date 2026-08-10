import type { AssetManifest } from "@/lib/governance/models";

/**
 * Social preview fallback logic.
 *
 * If OG image generation fails or no dynamic generation is available,
 * falls back to a provenance-complete static image.
 *
 * Title and description remain unchanged — only the image source changes.
 *
 * Requirements traced: 8.7, 8.8, 11.8
 */

/**
 * Returns the public URL path for a social-preview image.
 *
 * Selects the first approved asset whose `intendedSurfaces` includes
 * "social-preview". If no matching asset exists, falls back to the
 * default profile image which has full provenance documentation.
 */
export function getSocialPreviewImage(manifest: AssetManifest): string {
  const socialAsset = manifest.find(
    (a) =>
      a.intendedSurfaces.includes("social-preview") &&
      a.publicationStatus === "approved",
  );

  return socialAsset
    ? toPublicPath(socialAsset.repositoryPath)
    : "/images/profile.jpg";
}

/**
 * Returns social preview metadata with the fallback image.
 * Title and description are pass-through — never altered by the fallback.
 */
export function getSocialPreviewMeta(
  manifest: AssetManifest,
  title: string,
  description: string,
): { image: string; title: string; description: string } {
  return {
    image: getSocialPreviewImage(manifest),
    title,
    description,
  };
}

/** Strips "public/" prefix to produce a root-relative URL path. */
function toPublicPath(repositoryPath: string): string {
  if (repositoryPath.startsWith("public/")) {
    return `/${repositoryPath.slice("public/".length)}`;
  }
  if (repositoryPath.startsWith("/")) {
    return repositoryPath;
  }
  return `/${repositoryPath}`;
}
