import { describe, expect, it } from "vitest";
import {
  balticBounds,
  distanceKm,
  isInsideBalticBounds,
  mapSize,
  outlinePath,
  countryOutlines,
  projectToMap,
} from "@/lib/geo";

const riga = { latitude: 56.9496, longitude: 24.1052 };
const vilnius = { latitude: 54.6872, longitude: 25.2797 };
const tallinn = { latitude: 59.437, longitude: 24.7536 };

describe("distance", () => {
  it("is zero for the same point", () => {
    expect(distanceKm(riga, riga)).toBeCloseTo(0, 5);
  });

  it("matches known city distances within a few kilometres", () => {
    expect(distanceKm(riga, vilnius)).toBeGreaterThan(255);
    expect(distanceKm(riga, vilnius)).toBeLessThan(265);
    expect(distanceKm(riga, tallinn)).toBeGreaterThan(274);
    expect(distanceKm(riga, tallinn)).toBeLessThan(284);
  });

  it("is symmetric", () => {
    expect(distanceKm(riga, tallinn)).toBeCloseTo(distanceKm(tallinn, riga), 6);
  });
});

describe("map projection", () => {
  it("places the north-west corner at the origin and the south-east at the size", () => {
    const northWest = projectToMap({ latitude: balticBounds.north, longitude: balticBounds.west });
    const southEast = projectToMap({ latitude: balticBounds.south, longitude: balticBounds.east });
    expect(northWest).toEqual({ x: 0, y: 0 });
    expect(southEast.x).toBeCloseTo(mapSize.width, 6);
    expect(southEast.y).toBeCloseTo(mapSize.height, 6);
  });

  it("puts Tallinn above Riga above Vilnius", () => {
    expect(projectToMap(tallinn).y).toBeLessThan(projectToMap(riga).y);
    expect(projectToMap(riga).y).toBeLessThan(projectToMap(vilnius).y);
  });

  it("detects points inside and outside the mapped region", () => {
    expect(isInsideBalticBounds(riga)).toBe(true);
    expect(isInsideBalticBounds({ latitude: 48.85, longitude: 2.35 })).toBe(false);
  });

  it("builds closed outline paths for every country", () => {
    for (const rings of Object.values(countryOutlines)) {
      for (const ring of rings) {
        const path = outlinePath(ring);
        expect(path.startsWith("M")).toBe(true);
        expect(path.endsWith("Z")).toBe(true);
      }
    }
  });
});
