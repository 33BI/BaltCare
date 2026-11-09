import { getLocale, getTranslations } from "next-intl/server";
import type { DoctorSummary } from "@/features/doctors/types";
import { getEnvironment } from "@/lib/env";
import { MapToggle } from "./map-toggle";
import type { MapMarker } from "./map-view";

export async function ResultsMap({ doctors }: { doctors: DoctorSummary[] }) {
  const styleUrl = getEnvironment().MAP_STYLE_URL;
  if (!styleUrl) {
    return null;
  }

  const [locale, t] = await Promise.all([getLocale(), getTranslations("Map")]);
  const markers = new Map<string, MapMarker>();
  for (const doctor of doctors) {
    if (doctor.clinic && !markers.has(doctor.clinic.slug)) {
      markers.set(doctor.clinic.slug, {
        id: doctor.clinic.slug,
        latitude: doctor.clinic.latitude,
        longitude: doctor.clinic.longitude,
        label: `${doctor.clinic.displayName}, ${doctor.clinic.cityName}`,
        href: `/${locale}/clinics/${doctor.clinic.slug}`,
      });
    }
  }
  if (markers.size === 0) {
    return null;
  }

  return (
    <MapToggle
      styleUrl={styleUrl}
      markers={[...markers.values()]}
      showLabel={t("show")}
      hideLabel={t("hide")}
      mapLabel={t("label")}
      unavailableLabel={t("unavailable")}
    />
  );
}
