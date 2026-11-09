"use client";

import { useEffect, useRef } from "react";
import type { Coordinates } from "@/lib/geo";
import { loadGoogleMaps } from "../google-maps-loader";

export type GoogleMapClinic = {
  slug: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  priceLabel: string;
};

type GoogleClinicMapProps = {
  apiKey: string;
  nonce: string;
  language: string;
  clinics: GoogleMapClinic[];
  selectedSlug: string | null;
  nearestSlug: string | null;
  position: Coordinates | null;
  label: string;
  onSelect: (slug: string) => void;
  onFailure: () => void;
};

function pillIcon(text: string, state: "default" | "selected" | "nearest"): google.maps.Icon {
  const width = Math.max(52, text.length * 9 + 22);
  const height = 34;
  const fill = state === "selected" ? "#ffffff" : state === "nearest" ? "#007a72" : "#073b56";
  const color = state === "selected" ? "#073b56" : "#ffffff";
  const stroke = state === "selected" ? "#073b56" : "none";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height + 8}" viewBox="0 0 ${width} ${height + 8}">` +
    `<rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" rx="${(height - 3) / 2}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>` +
    `<path d="M${width / 2 - 6} ${height - 3}l6 9 6-9z" fill="${fill}"/>` +
    `<text x="${width / 2}" y="${height / 2 + 5}" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="${color}">${text}</text>` +
    `</svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new google.maps.Size(width, height + 8),
    anchor: new google.maps.Point(width / 2, height + 8),
  };
}

export function GoogleClinicMap({
  apiKey,
  nonce,
  language,
  clinics,
  selectedSlug,
  nearestSlug,
  position,
  label,
  onSelect,
  onFailure,
}: GoogleClinicMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markers = useRef<Map<string, google.maps.Marker>>(new Map());
  const userMarker = useRef<google.maps.Marker | null>(null);
  const selectRef = useRef(onSelect);
  const failureRef = useRef(onFailure);

  useEffect(() => {
    selectRef.current = onSelect;
    failureRef.current = onFailure;
  });

  useEffect(() => {
    let disposed = false;
    const element = container.current;
    if (!element) {
      return;
    }
    loadGoogleMaps({ apiKey, nonce, language })
      .then((maps) => {
        if (disposed) {
          return;
        }
        const map = new maps.Map(element, {
          center: { lat: 57.2, lng: 24.6 },
          zoom: 6,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          clickableIcons: false,
          gestureHandling: "cooperative",
        });
        mapRef.current = map;
        const bounds = new maps.LatLngBounds();
        for (const clinic of clinics) {
          const marker = new maps.Marker({
            map,
            position: { lat: clinic.latitude, lng: clinic.longitude },
            title: `${clinic.name}, ${clinic.city}`,
            icon: pillIcon(clinic.priceLabel, "default"),
            optimized: false,
          });
          marker.addListener("click", () => selectRef.current(clinic.slug));
          markers.current.set(clinic.slug, marker);
          bounds.extend(marker.getPosition() as google.maps.LatLng);
        }
        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, 48);
        }
      })
      .catch(() => {
        if (!disposed) {
          failureRef.current();
        }
      });

    const registry = markers.current;
    return () => {
      disposed = true;
      for (const marker of registry.values()) {
        marker.setMap(null);
      }
      registry.clear();
      userMarker.current?.setMap(null);
      userMarker.current = null;
      mapRef.current = null;
    };
  }, [apiKey, nonce, language, clinics]);

  useEffect(() => {
    for (const clinic of clinics) {
      const marker = markers.current.get(clinic.slug);
      if (!marker) {
        continue;
      }
      const state =
        clinic.slug === selectedSlug
          ? "selected"
          : clinic.slug === nearestSlug
            ? "nearest"
            : "default";
      marker.setIcon(pillIcon(clinic.priceLabel, state));
      marker.setZIndex(state === "selected" ? 1000 : state === "nearest" ? 500 : 1);
    }
    if (selectedSlug) {
      const target = clinics.find((clinic) => clinic.slug === selectedSlug);
      if (target && mapRef.current) {
        mapRef.current.panTo({ lat: target.latitude, lng: target.longitude });
      }
    }
  }, [clinics, selectedSlug, nearestSlug]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }
    userMarker.current?.setMap(null);
    userMarker.current = null;
    if (!position) {
      return;
    }
    userMarker.current = new google.maps.Marker({
      map,
      position: { lat: position.latitude, lng: position.longitude },
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 8,
        fillColor: "#1a73e8",
        fillOpacity: 1,
        strokeColor: "#ffffff",
        strokeWeight: 3,
      },
      zIndex: 2000,
      clickable: false,
    });
    map.panTo({ lat: position.latitude, lng: position.longitude });
  }, [position]);

  return (
    <div
      ref={container}
      role="application"
      aria-label={label}
      data-testid="google-map"
      className="absolute inset-0 size-full"
    />
  );
}
