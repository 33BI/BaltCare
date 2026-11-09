import type { CountryCode } from "@/lib/countries";
import { countryTimeZones } from "@/lib/countries";
import type { LocalizedText } from "../schema/reference";

export const countrySeeds: ReadonlyArray<{ code: CountryCode; name: string; timeZone: string }> = [
  { code: "LV", name: "Latvia", timeZone: countryTimeZones.LV },
  { code: "LT", name: "Lithuania", timeZone: countryTimeZones.LT },
  { code: "EE", name: "Estonia", timeZone: countryTimeZones.EE },
];

export const citySeeds: ReadonlyArray<{
  countryCode: CountryCode;
  slug: string;
  name: string;
  latitude: number;
  longitude: number;
}> = [
  { countryCode: "LV", slug: "riga", name: "Rīga", latitude: 56.9496, longitude: 24.1052 },
  {
    countryCode: "LV",
    slug: "daugavpils",
    name: "Daugavpils",
    latitude: 55.8747,
    longitude: 26.5362,
  },
  { countryCode: "LV", slug: "liepaja", name: "Liepāja", latitude: 56.5047, longitude: 21.0108 },
  { countryCode: "LT", slug: "vilnius", name: "Vilnius", latitude: 54.6872, longitude: 25.2797 },
  { countryCode: "LT", slug: "kaunas", name: "Kaunas", latitude: 54.8985, longitude: 23.9036 },
  { countryCode: "LT", slug: "klaipeda", name: "Klaipėda", latitude: 55.7033, longitude: 21.1443 },
  { countryCode: "EE", slug: "tallinn", name: "Tallinn", latitude: 59.437, longitude: 24.7536 },
  { countryCode: "EE", slug: "tartu", name: "Tartu", latitude: 58.378, longitude: 26.729 },
  { countryCode: "EE", slug: "parnu", name: "Pärnu", latitude: 58.3859, longitude: 24.4971 },
];

export const specialtySeeds: ReadonlyArray<{ slug: string; localizedName: LocalizedText }> = [
  {
    slug: "primary-care",
    localizedName: {
      en: "Primary care",
      lv: "Ģimenes ārsts",
      lt: "Šeimos gydytojas",
      et: "Perearst",
    },
  },
  {
    slug: "dentist",
    localizedName: { en: "Dentist", lv: "Zobārsts", lt: "Odontologas", et: "Hambaarst" },
  },
  {
    slug: "dermatologist",
    localizedName: {
      en: "Dermatologist",
      lv: "Dermatologs",
      lt: "Dermatologas",
      et: "Dermatoloog",
    },
  },
  {
    slug: "gynecologist",
    localizedName: { en: "Gynecologist", lv: "Ginekologs", lt: "Ginekologas", et: "Günekoloog" },
  },
  {
    slug: "cardiologist",
    localizedName: { en: "Cardiologist", lv: "Kardiologs", lt: "Kardiologas", et: "Kardioloog" },
  },
  {
    slug: "ophthalmologist",
    localizedName: {
      en: "Ophthalmologist",
      lv: "Oftalmologs",
      lt: "Oftalmologas",
      et: "Silmaarst",
    },
  },
  {
    slug: "psychiatrist",
    localizedName: { en: "Psychiatrist", lv: "Psihiatrs", lt: "Psichiatras", et: "Psühhiaater" },
  },
  {
    slug: "pediatrician",
    localizedName: { en: "Pediatrician", lv: "Pediatrs", lt: "Pediatras", et: "Lastearst" },
  },
  {
    slug: "orthopedist",
    localizedName: { en: "Orthopedist", lv: "Ortopēds", lt: "Ortopedas", et: "Ortopeed" },
  },
  {
    slug: "neurologist",
    localizedName: { en: "Neurologist", lv: "Neirologs", lt: "Neurologas", et: "Neuroloog" },
  },
  {
    slug: "physiotherapist",
    localizedName: {
      en: "Physiotherapist",
      lv: "Fizioterapeits",
      lt: "Kineziterapeutas",
      et: "Füsioterapeut",
    },
  },
  {
    slug: "ent-specialist",
    localizedName: {
      en: "ENT specialist",
      lv: "Otolaringologs",
      lt: "Otorinolaringologas",
      et: "Otorinolaroloog",
    },
  },
];
