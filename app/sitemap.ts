import type { MetadataRoute } from "next";
import { portfolioContent } from "@/data/content/portfolio-content";
import { buildPublicRouteGraph } from "@/lib/governance/selectors";
import { getCanonicalOrigin } from "@/lib/metadata/site-config";

/**
 * Next.js sitemap route handler.
 *
 * Requirements traced: 12.9, 12.10, 12.11, 12.16
 *
 * Key constraints:
 * - Only published routes from the immutable route graph appear
 * - No templates, not-found paths, or unpublished projects
 * - All URLs use the canonical HTTPS origin
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getCanonicalOrigin();
  const graph = buildPublicRouteGraph(portfolioContent);

  return graph.paths.map((path) => ({
    url: `${origin}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1.0 : path === "/work" ? 0.9 : 0.7,
  }));
}
