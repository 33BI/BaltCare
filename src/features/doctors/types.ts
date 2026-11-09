import type { CountryCode } from "@/lib/countries";
import type { NextAvailability } from "@/features/booking/types";
import type { RatingSummary } from "@/features/reviews/review-repository";
import type { ConsultationTypeValue, DoctorLanguageCode } from "@/features/search/search-criteria";

export type ClinicReference = {
  slug: string;
  displayName: string;
  cityName: string;
  countryCode: CountryCode;
};

export type DoctorSummary = {
  slug: string;
  displayName: string;
  professionalTitle: string;
  specialtyNames: string[];
  languages: DoctorLanguageCode[];
  clinic: (ClinicReference & { latitude: number; longitude: number }) | null;
  consultationTypes: ConsultationTypeValue[];
  fromPriceCents: number;
  isVerified: boolean;
  isDemo: boolean;
  nextAvailable: NextAvailability | null;
  rating: RatingSummary | null;
};

export type DoctorSearchResult = {
  items: DoctorSummary[];
  total: number;
};

export type ServiceOffering = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
  consultationType: ConsultationTypeValue;
};

export type DoctorClinicProfile = ClinicReference & {
  address: string;
  insurers: string[];
  services: ServiceOffering[];
};

export type DoctorProfile = {
  id: string;
  slug: string;
  displayName: string;
  professionalTitle: string;
  biography: string;
  yearsOfExperience: number | null;
  specialties: { slug: string; name: string }[];
  languages: DoctorLanguageCode[];
  clinics: DoctorClinicProfile[];
  isVerified: boolean;
  isDemo: boolean;
};

export type ClinicProfile = ClinicReference & {
  address: string;
  insurers: string[];
  latitude: number;
  longitude: number;
  contactEmail: string | null;
  contactPhone: string | null;
  isVerified: boolean;
  isDemo: boolean;
  doctors: {
    slug: string;
    displayName: string;
    professionalTitle: string;
    services: ServiceOffering[];
  }[];
};

export type SpecialtySummary = {
  id: string;
  slug: string;
  name: string;
};
