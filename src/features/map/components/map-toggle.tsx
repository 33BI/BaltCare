"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { MapMarker } from "./map-view";

const MapView = dynamic(() => import("./map-view"), { ssr: false });

type MapToggleProps = {
  styleUrl: string;
  markers: MapMarker[];
  showLabel: string;
  hideLabel: string;
  mapLabel: string;
  unavailableLabel: string;
};

export function MapToggle({
  styleUrl,
  markers,
  showLabel,
  hideLabel,
  mapLabel,
  unavailableLabel,
}: MapToggleProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="secondary"
        aria-expanded={open}
        aria-controls="results-map"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? hideLabel : showLabel}
      </Button>
      <div id="results-map">
        {open ? (
          <MapView
            styleUrl={styleUrl}
            markers={markers}
            label={mapLabel}
            unavailableLabel={unavailableLabel}
          />
        ) : null}
      </div>
    </div>
  );
}
