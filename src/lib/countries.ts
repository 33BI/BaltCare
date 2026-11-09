export const countryCodes = ["LV", "LT", "EE"] as const;

export type CountryCode = (typeof countryCodes)[number];

export const countryTimeZones: Record<CountryCode, string> = {
  LV: "Europe/Riga",
  LT: "Europe/Vilnius",
  EE: "Europe/Tallinn",
};
