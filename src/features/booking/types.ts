import type { CountryCode } from "@/lib/countries";
import type { ConsultationTypeValue } from "@/features/search/search-criteria";
import type { AppointmentStatus } from "./status";

export type ServiceContext = {
  serviceId: string;
  doctorId: string;
  clinicId: string;
  durationMinutes: number;
  priceCents: number;
  consultationType: ConsultationTypeValue;
  serviceName: string;
  timeZone: string;
  doctor: { slug: string; displayName: string; professionalTitle: string };
  clinic: {
    slug: string;
    displayName: string;
    address: string;
    cityName: string;
    countryCode: CountryCode;
  };
};

export type AppointmentView = {
  id: string;
  status: AppointmentStatus;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  consultationType: ConsultationTypeValue;
  priceCents: number;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  doctor: { slug: string; displayName: string; professionalTitle: string };
  clinic: { slug: string; displayName: string; address: string; cityName: string };
  canCancel: boolean;
  canReschedule: boolean;
};

export type NextAvailability = { startsAt: Date; timeZone: string };
