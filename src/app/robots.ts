import type { MetadataRoute } from "next";
import { getEnvironment } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${getEnvironment().NEXT_PUBLIC_APP_URL}/sitemap.xml`,
  };
}
