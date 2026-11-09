import type { MetadataRoute } from "next";
import { locales } from "@/i18n/routing";
import { getEnvironment } from "@/lib/env";

export const dynamic = "force-dynamic";

const publicPaths = ["", "/doctors", "/specialties"];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getEnvironment().NEXT_PUBLIC_APP_URL;

  return publicPaths.flatMap((path) =>
    locales.map((locale) => ({
      url: `${baseUrl}/${locale}${path}`,
      alternates: {
        languages: Object.fromEntries(locales.map((code) => [code, `${baseUrl}/${code}${path}`])),
      },
    })),
  );
}
