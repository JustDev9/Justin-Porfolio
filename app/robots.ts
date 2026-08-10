import type { MetadataRoute } from "next";
import { getCanonicalOrigin } from "@/lib/metadata/site-config";

/**
 * Next.js robots.txt route handler.
 *
 * Requirements traced: 12.9, 12.10, 12.11, 12.16
 *
 * Key constraints:
 * - Permits indexing of all public routes
 * - Disallows API and internal Next.js paths
 * - Sitemap URL is absolute HTTPS
 * - No sensitive content paths exposed
 */
export default function robots(): MetadataRoute.Robots {
  const origin = getCanonicalOrigin();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/_next/"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
