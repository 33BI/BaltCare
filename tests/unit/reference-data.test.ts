import { describe, expect, it } from "vitest";
import { countryCodes, countryTimeZones } from "@/lib/countries";
import { isLocale, locales } from "@/i18n/routing";
import { citySeeds, countrySeeds, specialtySeeds } from "@/server/db/seeds/reference-data";

describe("reference seed data", () => {
  it("covers every supported country with its IANA time zone", () => {
    expect(countrySeeds.map((country) => country.code).sort()).toEqual([...countryCodes].sort());
    for (const country of countrySeeds) {
      expect(country.timeZone).toBe(countryTimeZones[country.code]);
    }
  });

  it("assigns every city to a seeded country with valid coordinates", () => {
    const seededCodes = new Set(countrySeeds.map((country) => country.code));
    for (const city of citySeeds) {
      expect(seededCodes.has(city.countryCode)).toBe(true);
      expect(Math.abs(city.latitude)).toBeLessThanOrEqual(90);
      expect(Math.abs(city.longitude)).toBeLessThanOrEqual(180);
    }
  });

  it("has unique city slugs per country", () => {
    const keys = citySeeds.map((city) => `${city.countryCode}:${city.slug}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("provides every specialty name in every locale with unique slugs", () => {
    const slugs = specialtySeeds.map((specialty) => specialty.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const specialty of specialtySeeds) {
      for (const locale of locales) {
        expect(specialty.localizedName[locale].trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe("isLocale", () => {
  it("accepts supported locales only", () => {
    expect(locales.every((locale) => isLocale(locale))).toBe(true);
    expect(isLocale("ru")).toBe(false);
    expect(isLocale("")).toBe(false);
  });
});
