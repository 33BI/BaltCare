"use client";

import { ExternalLink, LocateFixed, MapPin, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { DoctorAvatar } from "@/features/doctors/components/doctor-avatar";
import { Link } from "@/i18n/navigation";
import { googleMapsDirectionsUrl } from "@/lib/calendar";
import {
  countryOutlines,
  orientationCities,
  type Outline,
  distanceKm,
  mapSize,
  outlinePath,
  projectToMap,
  type Coordinates,
} from "@/lib/geo";
import { cn } from "@/lib/utils";
import { GoogleClinicMap } from "./google-clinic-map";

export type NearYouDoctor = {
  slug: string;
  name: string;
  specialty: string;
  rating: string | null;
  priceLabel: string;
  nextAvailable: string | null;
};

export type NearYouClinic = {
  slug: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  minPriceLabel: string;
  doctors: NearYouDoctor[];
};

type LocationState =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "ready"; position: Coordinates; source: "device" | "city"; label?: string }
  | { status: "denied" }
  | { status: "unsupported" };

function formatDistance(km: number): string {
  return km >= 10 ? String(Math.round(km)) : km.toFixed(1);
}

export type GoogleMapsConfig = { apiKey: string; nonce: string; language: string };

export function NearYouMap({
  clinics,
  google,
}: {
  clinics: NearYouClinic[];
  google?: GoogleMapsConfig | undefined;
}) {
  const t = useTranslations("NearYou");
  const search = useTranslations("Search");
  const common = useTranslations("Common");
  const toast = useToast();
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationState>({ status: "idle" });
  const [googleFailed, setGoogleFailed] = useState(false);
  const useGoogle = Boolean(google) && !googleFailed;

  const position = location.status === "ready" ? location.position : null;

  const ranked = useMemo(() => {
    const withDistance = clinics.map((clinic) => ({
      clinic,
      distance: position ? distanceKm(position, clinic) : null,
    }));
    if (position) {
      withDistance.sort((left, right) => (left.distance ?? 0) - (right.distance ?? 0));
    }
    return withDistance;
  }, [clinics, position]);

  const cities = useMemo(() => {
    const seen = new Map<string, NearYouClinic>();
    for (const clinic of clinics) {
      if (!seen.has(clinic.city)) {
        seen.set(clinic.city, clinic);
      }
    }
    return [...seen.values()];
  }, [clinics]);

  const selected = ranked.find((entry) => entry.clinic.slug === selectedSlug) ?? null;

  function locate() {
    if (!("geolocation" in navigator)) {
      setLocation({ status: "unsupported" });
      return;
    }
    setLocation({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      (result) => {
        setLocation({
          status: "ready",
          source: "device",
          position: { latitude: result.coords.latitude, longitude: result.coords.longitude },
        });
        setSelectedSlug(null);
        toast.show(t("locatedDevice"), "success");
      },
      () => {
        setLocation({ status: "denied" });
        toast.show(t("denied"), "error");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }

  function chooseCity(clinic: NearYouClinic) {
    setLocation({
      status: "ready",
      source: "city",
      label: clinic.city,
      position: { latitude: clinic.latitude, longitude: clinic.longitude },
    });
    setSelectedSlug(null);
  }

  const user = position ? projectToMap(position) : null;
  const nearestSlug = position ? ranked[0]?.clinic.slug : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem] lg:items-start">
      <div className="space-y-3 lg:order-2">
        <section
          aria-labelledby="location-heading"
          className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-card"
        >
          <h2 id="location-heading" className="text-lg font-semibold text-navy">
            {t("locationHeading")}
          </h2>
          <Button
            type="button"
            className="w-full"
            onClick={locate}
            disabled={location.status === "locating"}
          >
            <LocateFixed aria-hidden="true" className="size-5" />
            {location.status === "locating" ? t("locating") : t("useLocation")}
          </Button>
          <div role="status" className="min-h-5 text-sm">
            {location.status === "denied" ? (
              <p className="font-semibold text-danger-text">{t("denied")}</p>
            ) : null}
            {location.status === "unsupported" ? (
              <p className="font-semibold text-danger-text">{t("unsupported")}</p>
            ) : null}
            {location.status === "ready" ? (
              <p className="font-semibold text-success">
                {location.source === "device"
                  ? t("locatedDevice")
                  : t("locatedCity", { city: location.label ?? "" })}
              </p>
            ) : null}
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold text-ink">{t("orChoose")}</h3>
            <ul className="flex flex-wrap gap-2">
              {cities.map((clinic) => {
                const active =
                  location.status === "ready" &&
                  location.source === "city" &&
                  location.label === clinic.city;
                return (
                  <li key={clinic.city}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => chooseCity(clinic)}
                      className={cn(
                        "press inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition-colors",
                        active
                          ? "border-navy bg-brand text-white"
                          : "border-line bg-surface text-navy hover:bg-sky",
                      )}
                    >
                      {clinic.city}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="text-xs text-ink-muted">{t("privacy")}</p>
        </section>

        <section
          aria-labelledby="nearest-heading"
          className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card"
        >
          <h2 id="nearest-heading" className="text-lg font-semibold text-navy">
            {position ? t("nearest") : t("allClinics")}
          </h2>
          <ol className="space-y-2">
            {ranked.map(({ clinic, distance }) => (
              <li key={clinic.slug}>
                <button
                  type="button"
                  onClick={() => setSelectedSlug(clinic.slug)}
                  aria-pressed={selectedSlug === clinic.slug}
                  className={cn(
                    "press flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors",
                    selectedSlug === clinic.slug
                      ? "border-navy bg-sky"
                      : "border-line bg-surface hover:bg-sky",
                  )}
                >
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-strong">
                    <MapPin aria-hidden="true" className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-navy">{clinic.name}</span>
                    <span className="block text-sm text-ink-muted">
                      {clinic.city} · {t("doctorsCount", { count: clinic.doctors.length })}
                    </span>
                  </span>
                  <span className="text-right text-sm">
                    <span className="block font-semibold text-navy">
                      {common("from", { price: clinic.minPriceLabel })}
                    </span>
                    {distance === null ? null : (
                      <span className="block text-ink-muted">
                        {t("away", { km: formatDistance(distance) })}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="space-y-3 lg:order-1">
        <div
          role="group"
          aria-label={t("mapLabel")}
          className="relative mx-auto w-full max-w-xl overflow-hidden rounded-3xl border border-line bg-[#eaf3f6] shadow-card"
          style={
            useGoogle
              ? { aspectRatio: "4 / 5", width: "100%", maxHeight: "78vh" }
              : {
                  aspectRatio: `${mapSize.width} / ${mapSize.height}`,
                  width: `min(100%, ${((mapSize.width / mapSize.height) * 80).toFixed(1)}vh)`,
                }
          }
        >
          {useGoogle && google ? (
            <GoogleClinicMap
              apiKey={google.apiKey}
              nonce={google.nonce}
              language={google.language}
              clinics={clinics.map((clinic) => ({
                slug: clinic.slug,
                name: clinic.name,
                city: clinic.city,
                latitude: clinic.latitude,
                longitude: clinic.longitude,
                priceLabel: clinic.minPriceLabel,
              }))}
              selectedSlug={selectedSlug}
              nearestSlug={nearestSlug ?? null}
              position={position}
              label={t("mapLabel")}
              onSelect={setSelectedSlug}
              onFailure={() => setGoogleFailed(true)}
            />
          ) : (
            <>
              <svg
                viewBox={`0 0 ${mapSize.width} ${mapSize.height}`}
                aria-hidden="true"
                focusable="false"
                className="absolute inset-0 size-full"
                preserveAspectRatio="xMidYMid meet"
              >
                <rect width={mapSize.width} height={mapSize.height} className="fill-[#e6f1f5]" />
                <g strokeWidth="2" strokeLinejoin="round" className="stroke-white">
                  {(
                    Object.entries(countryOutlines) as unknown as Array<
                      [keyof typeof countryOutlines, Outline[]]
                    >
                  ).flatMap(([code, rings]) =>
                    rings.map((ring, index) => (
                      <path
                        key={`${code}-${index}`}
                        d={outlinePath(ring)}
                        className={
                          code === "EE"
                            ? "fill-[#e6f3ef]"
                            : code === "LV"
                              ? "fill-[#eef6ee]"
                              : "fill-[#f5f1e8]"
                        }
                      />
                    )),
                  )}
                </g>
                <g className="fill-[#7c93a0]" fontSize="11" fontWeight="600">
                  {orientationCities.map((city) => {
                    const point = projectToMap(city);
                    return (
                      <g key={city.name}>
                        <circle cx={point.x} cy={point.y} r="2.5" />
                        <text x={point.x + 6} y={point.y + 4}>
                          {city.name}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>

              {user ? (
                <span
                  aria-hidden="true"
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${(user.x / mapSize.width) * 100}%`,
                    top: `${(user.y / mapSize.height) * 100}%`,
                  }}
                >
                  <span className="anim-pulse-ring absolute inset-0 rounded-full bg-[#1a73e8]/40" />
                  <span className="relative block size-4 rounded-full border-2 border-white bg-[#1a73e8] shadow" />
                </span>
              ) : null}

              {clinics.map((clinic) => {
                const point = projectToMap(clinic);
                const isSelected = clinic.slug === selectedSlug;
                const isNearest = clinic.slug === nearestSlug;
                return (
                  <button
                    key={clinic.slug}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`${clinic.name}, ${clinic.city}, ${common("from", { price: clinic.minPriceLabel })}`}
                    onClick={() => setSelectedSlug(clinic.slug)}
                    className={cn(
                      "press absolute z-20 -translate-x-1/2 -translate-y-full focus-visible:outline-offset-4",
                      isSelected ? "z-30" : "",
                    )}
                    style={{
                      left: `${(point.x / mapSize.width) * 100}%`,
                      top: `${(point.y / mapSize.height) * 100}%`,
                    }}
                  >
                    <span
                      className={cn(
                        "relative block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap shadow-[0_4px_12px_rgb(7_59_86/0.25)] transition-transform sm:text-sm",
                        isSelected
                          ? "scale-110 bg-surface text-navy ring-2 ring-navy"
                          : isNearest
                            ? "bg-accent text-white"
                            : "bg-brand text-white",
                      )}
                    >
                      {clinic.minPriceLabel}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mx-auto -mt-px block size-2.5 rotate-45",
                        isSelected
                          ? "bg-surface ring-2 ring-navy"
                          : isNearest
                            ? "bg-accent"
                            : "bg-brand",
                      )}
                      style={{ marginTop: "-6px" }}
                    />
                  </button>
                );
              })}
            </>
          )}
        </div>

        {selected ? (
          <div
            role="region"
            aria-label={selected.clinic.name}
            className="toast-in rounded-2xl border border-line bg-surface p-4 shadow-pop"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate font-semibold text-navy">
                  <Link href={`/clinics/${selected.clinic.slug}`} className="hover:underline">
                    {selected.clinic.name}
                  </Link>
                </h3>
                <p className="text-sm text-ink-muted">
                  {selected.clinic.city}
                  {selected.distance === null
                    ? ""
                    : ` · ${t("away", { km: formatDistance(selected.distance) })}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSlug(null)}
                className="press inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-ink-muted hover:bg-sky"
              >
                {t("close")}
              </button>
            </div>
            <ul className="mt-2 divide-y divide-line">
              {selected.clinic.doctors.slice(0, 3).map((doctor) => (
                <li key={doctor.slug} className="flex items-center gap-3 py-2">
                  <DoctorAvatar name={doctor.name} className="size-11 rounded-xl text-sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-navy">{doctor.name}</p>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                      <span>{doctor.specialty}</span>
                      {doctor.rating ? (
                        <span className="inline-flex items-center gap-0.5">
                          <Star
                            aria-hidden="true"
                            className="size-3 fill-amber-400 text-amber-500"
                          />
                          {doctor.rating}
                        </span>
                      ) : null}
                    </p>
                    {doctor.nextAvailable ? (
                      <p className="text-xs font-semibold text-success">
                        {search("nextAvailable", { when: doctor.nextAvailable })}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-navy">{doctor.priceLabel}</p>
                    <Link
                      href={`/doctors/${doctor.slug}`}
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-teal-strong hover:underline"
                    >
                      {search("viewProfile")}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1">
              <a
                href={googleMapsDirectionsUrl(
                  `${selected.clinic.latitude},${selected.clinic.longitude}`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-teal-strong hover:underline"
              >
                {t("directions")}
                <ExternalLink aria-hidden="true" className="size-4" />
              </a>
              {selected.clinic.doctors.length > 3 ? (
                <Link
                  href={`/clinics/${selected.clinic.slug}`}
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-teal-strong hover:underline"
                >
                  {t("moreDoctors", { count: selected.clinic.doctors.length - 3 })}
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
        {googleFailed ? (
          <p role="status" className="text-center text-sm font-semibold text-danger-text">
            {t("googleFailed")}
          </p>
        ) : null}
        <p className="text-center text-xs text-ink-muted">
          {useGoogle ? t("googleNote") : t("schematic")}
        </p>
        {selected ? null : <p className="text-center text-sm text-ink-muted">{t("selectHint")}</p>}
      </div>
    </div>
  );
}
