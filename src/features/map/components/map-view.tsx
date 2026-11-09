"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";

export type MapMarker = {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  href: string;
};

type MapViewProps = {
  styleUrl: string;
  markers: MapMarker[];
  label: string;
  unavailableLabel: string;
  className?: string;
};

export default function MapView({
  styleUrl,
  markers,
  label,
  unavailableLabel,
  className,
}: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = container.current;
    if (!element || markers.length === 0) {
      return;
    }
    let disposed = false;
    let dispose = () => {};

    import("maplibre-gl")
      .then((maplibre) => {
        if (disposed) {
          return;
        }
        const first = markers[0];
        if (!first) {
          return;
        }
        const map = new maplibre.Map({
          container: element,
          style: styleUrl,
          center: [first.longitude, first.latitude],
          zoom: 12,
          attributionControl: { compact: true },
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

        const placed = markers.map((marker) => {
          const anchor = document.createElement("a");
          anchor.href = marker.href;
          anchor.setAttribute("aria-label", marker.label);
          anchor.title = marker.label;
          anchor.className =
            "block size-7 rounded-full border-2 border-white bg-brand shadow-card focus-visible:outline-2 focus-visible:outline-offset-2";
          return new maplibre.Marker({ element: anchor })
            .setLngLat([marker.longitude, marker.latitude])
            .addTo(map);
        });

        if (markers.length > 1) {
          const bounds = new maplibre.LngLatBounds();
          for (const marker of markers) {
            bounds.extend([marker.longitude, marker.latitude]);
          }
          map.fitBounds(bounds, { padding: 48, maxZoom: 14, animate: false });
        }

        map.on("error", (event) => {
          if (event.error && !map.isStyleLoaded()) {
            setFailed(true);
          }
        });

        dispose = () => {
          for (const marker of placed) {
            marker.remove();
          }
          map.remove();
        };
      })
      .catch(() => {
        if (!disposed) {
          setFailed(true);
        }
      });

    return () => {
      disposed = true;
      dispose();
    };
  }, [markers, styleUrl]);

  if (failed) {
    return (
      <p role="status" className="rounded-control bg-amber-50 p-3 text-sm text-amber-900">
        {unavailableLabel}
      </p>
    );
  }

  return (
    <div
      ref={container}
      role="region"
      aria-label={label}
      data-testid="map"
      className={className ?? "h-80 w-full overflow-hidden rounded-card border border-line"}
    />
  );
}
