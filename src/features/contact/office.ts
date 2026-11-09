import type { CountryCode } from "@/lib/countries";

export type Office = {
  countryCode: CountryCode;
  city: string;
  street: string;
  postalCode: string;
  email: string;
  phone: string;
  hours: string;
  latitude: number;
  longitude: number;
};

export const offices: Office[] = [
  {
    countryCode: "LV",
    city: "Rīga",
    street: "Kaļķu iela 1",
    postalCode: "LV-1050",
    email: "riga@baltcare.example",
    phone: "+371 6000 0001",
    hours: "09:00–17:00",
    latitude: 56.9496,
    longitude: 24.1052,
  },
  {
    countryCode: "LT",
    city: "Vilnius",
    street: "Gedimino pr. 9",
    postalCode: "LT-01103",
    email: "vilnius@baltcare.example",
    phone: "+370 5 000 0002",
    hours: "09:00–17:00",
    latitude: 54.6872,
    longitude: 25.2797,
  },
  {
    countryCode: "EE",
    city: "Tallinn",
    street: "Viru väljak 4",
    postalCode: "10111",
    email: "tallinn@baltcare.example",
    phone: "+372 600 0003",
    hours: "09:00–17:00",
    latitude: 59.437,
    longitude: 24.7536,
  },
];

export function officeAddress(office: Office): string {
  return `${office.street}, ${office.city}, ${office.postalCode}`;
}

export const supportContact = {
  email: "support@baltcare.example",
  phone: "+371 6000 0000",
} as const;
