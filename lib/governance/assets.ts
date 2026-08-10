import assetRecords from "@/data/manifests/asset-manifest.json";
import approvalRecords from "@/data/governance/publication-approvals.json";
import fallbackRecords from "@/data/manifests/project-media-fallbacks.json";
import type {
  AssetManifest,
  AssetManifestEntry,
  PublicationApproval,
  StaticMediaFallback,
} from "./models";

export const JUSTIN_PROFILE_ASSET_ID = "justin-profile" as const;
export const assetManifest = assetRecords as unknown as AssetManifest;
export const publicationApprovals =
  approvalRecords as unknown as readonly PublicationApproval[];
export const projectMediaFallbacks =
  fallbackRecords as unknown as readonly StaticMediaFallback[];

export interface ResolvedImageAsset {
  assetId: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  sources: readonly { src: string; width: number }[];
}

const publicUrl = (repositoryPath: string) => {
  if (!repositoryPath.startsWith("public/")) {
    throw new Error(`Asset path is not public: ${repositoryPath}`);
  }
  return `/${repositoryPath.slice("public/".length)}`;
};

export function getApprovedAsset(assetId: string): AssetManifestEntry {
  const asset = assetManifest.find((candidate) => candidate.assetId === assetId);
  if (!asset || asset.publicationStatus !== "approved") {
    throw new Error(`Asset is unavailable for production: ${assetId}`);
  }
  return asset;
}

export function resolveJustinIdentityAsset(): ResolvedImageAsset {
  const asset = getApprovedAsset(JUSTIN_PROFILE_ASSET_ID);
  if (asset.repositoryPath !== "public/images/profile.jpg" || asset.alt.classification !== "informative") {
    throw new Error("Justin identity asset violates the profile-only policy");
  }
  const sources = (asset.responsiveVariants ?? [])
    .map((variant) => ({ src: publicUrl(variant.path), width: variant.width }))
    .concat({ src: publicUrl(asset.repositoryPath), width: asset.width })
    .sort((left, right) => left.width - right.width);
  return { assetId: asset.assetId, src: publicUrl(asset.repositoryPath), alt: asset.alt.text, width: asset.width, height: asset.height, sources };
}

export function selectResponsiveSource(asset: ResolvedImageAsset, renderedWidth: number, devicePixelRatio = 2): string {
  const targetWidth = Math.max(1, renderedWidth) * Math.min(2, Math.max(1, devicePixelRatio));
  return asset.sources.find((source) => source.width >= targetWidth)?.src ?? asset.src;
}
