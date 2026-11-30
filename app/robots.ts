import type { MetadataRoute } from "next";

import { appUrl } from "@/lib/google";

export default function robots(): MetadataRoute.Robots {
  return {
    // Only the public pages are worth indexing; the app itself is behind login.
    rules: [{ userAgent: "*", allow: ["/", "/login", "/register", "/privacy", "/terms"], disallow: ["/api/", "/admin", "/dashboard", "/jobs", "/r/"] }],
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
