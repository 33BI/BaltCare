export type Coordinates = { latitude: number; longitude: number };

const earthRadiusKm = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function distanceKm(from: Coordinates, to: Coordinates): number {
  const latitudeDelta = toRadians(to.latitude - from.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(a)));
}

export const balticBounds = {
  north: 59.8,
  south: 53.8,
  west: 20.2,
  east: 28.8,
} as const;

const referenceLatitude = 56.8;

export const mapSize = (() => {
  const width = 520;
  const widthDegrees =
    (balticBounds.east - balticBounds.west) * Math.cos(toRadians(referenceLatitude));
  const heightDegrees = balticBounds.north - balticBounds.south;
  return { width, height: Math.round((width * heightDegrees) / widthDegrees) };
})();

export function projectToMap(point: Coordinates): { x: number; y: number } {
  const x =
    ((point.longitude - balticBounds.west) / (balticBounds.east - balticBounds.west)) *
    mapSize.width;
  const y =
    ((balticBounds.north - point.latitude) / (balticBounds.north - balticBounds.south)) *
    mapSize.height;
  return { x, y };
}

export function isInsideBalticBounds(point: Coordinates): boolean {
  return (
    point.latitude <= balticBounds.north &&
    point.latitude >= balticBounds.south &&
    point.longitude >= balticBounds.west &&
    point.longitude <= balticBounds.east
  );
}

export type Outline = Array<[number, number]>;

export const countryOutlines: Record<"EE" | "LV" | "LT", Outline[]> = {
  EE: [
    [
      [59.38, 28.2],
      [59.45, 27.4],
      [59.58, 26.4],
      [59.6, 25.4],
      [59.5, 24.8],
      [59.57, 24.0],
      [59.45, 23.6],
      [59.2, 23.5],
      [58.95, 23.45],
      [58.7, 23.5],
      [58.55, 23.7],
      [58.3, 24.0],
      [58.38, 24.5],
      [58.1, 24.4],
      [57.9, 24.35],
      [57.8, 25.0],
      [57.75, 26.05],
      [57.6, 26.9],
      [57.55, 27.35],
      [57.9, 27.6],
      [58.4, 27.45],
      [58.9, 27.55],
      [59.2, 28.0],
    ],
    [
      [58.6, 22.0],
      [58.4, 21.8],
      [58.2, 22.1],
      [58.3, 22.9],
      [58.5, 23.2],
      [58.6, 22.6],
    ],
    [
      [59.0, 22.6],
      [58.9, 22.0],
      [58.8, 22.7],
      [58.95, 23.0],
    ],
  ],
  LV: [
    [
      [57.9, 24.35],
      [57.55, 24.35],
      [57.0, 24.05],
      [56.97, 23.5],
      [57.2, 22.7],
      [57.75, 22.6],
      [57.55, 21.7],
      [57.1, 21.45],
      [56.5, 21.0],
      [56.07, 21.07],
      [56.35, 21.8],
      [56.1, 22.8],
      [56.35, 23.95],
      [56.0, 24.8],
      [56.1, 25.6],
      [55.7, 26.0],
      [55.75, 26.65],
      [56.1, 28.15],
      [56.6, 28.15],
      [57.0, 27.6],
      [57.55, 27.35],
      [57.6, 26.9],
      [57.75, 26.05],
      [57.8, 25.0],
    ],
  ],
  LT: [
    [
      [56.07, 21.07],
      [55.7, 21.1],
      [55.3, 21.0],
      [55.07, 21.2],
      [55.05, 22.1],
      [54.95, 22.8],
      [54.4, 23.3],
      [54.0, 23.5],
      [53.9, 24.0],
      [54.15, 24.6],
      [54.3, 25.6],
      [54.7, 25.7],
      [55.0, 26.5],
      [55.4, 26.6],
      [55.7, 26.5],
      [55.7, 26.0],
      [56.1, 25.6],
      [56.0, 24.8],
      [56.35, 23.95],
      [56.1, 22.8],
      [56.35, 21.8],
    ],
  ],
};

export const orientationCities: Array<{ name: string; latitude: number; longitude: number }> = [
  { name: "Tallinn", latitude: 59.437, longitude: 24.754 },
  { name: "Riga", latitude: 56.95, longitude: 24.105 },
  { name: "Vilnius", latitude: 54.687, longitude: 25.28 },
];

export function outlinePath(points: Outline): string {
  return (
    points
      .map(([latitude, longitude], index) => {
        const { x, y } = projectToMap({ latitude, longitude });
        return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ") + " Z"
  );
}
