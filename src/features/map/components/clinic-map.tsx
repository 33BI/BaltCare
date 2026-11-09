import { getLocale, getTranslations } from "next-intl/server";
import { getEnvironment } from "@/lib/env";
import { MapToggle } from "./map-toggle";

type ClinicMapProps = {
  slug: string;
  name: string;
  latitude: number;
  longitude: number;
};

export async function ClinicMap({ slug, name, latitude, longitude }: ClinicMapProps) {
  const styleUrl = getEnvironment().MAP_STYLE_URL;
  if (!styleUrl) {
    return null;
  }
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Map")]);

  return (
    <MapToggle
      styleUrl={styleUrl}
      markers={[{ id: slug, latitude, longitude, label: name, href: `/${locale}/clinics/${slug}` }]}
      showLabel={t("show")}
      hideLabel={t("hide")}
      mapLabel={t("label")}
      unavailableLabel={t("unavailable")}
    />
  );
}
