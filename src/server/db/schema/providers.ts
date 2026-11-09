import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import type { CountryCode } from "@/lib/countries";
import { cities, countries, specialties, type LocalizedText } from "./reference";

export const verificationStatus = pgEnum("verification_status", [
  "pending",
  "verified",
  "rejected",
]);

export const consultationType = pgEnum("consultation_type", ["in_person", "video"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const doctors = pgTable(
  "doctor",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    displayName: text("display_name").notNull(),
    professionalTitle: text("professional_title").notNull(),
    biography: jsonb("biography").$type<Partial<LocalizedText>>().notNull().default({}),
    yearsOfExperience: integer("years_of_experience"),
    verificationStatus: verificationStatus("verification_status").notNull().default("pending"),
    verificationNote: text("verification_note"),
    profileImage: text("profile_image"),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (table) => [
    check(
      "doctor_experience_range",
      sql`${table.yearsOfExperience} is null or ${table.yearsOfExperience} between 0 and 70`,
    ),
    index("doctor_verification_idx").on(table.verificationStatus),
  ],
);

export const doctorLanguages = pgTable(
  "doctor_language",
  {
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    languageCode: varchar("language_code", { length: 2 }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.doctorId, table.languageCode] }),
    index("doctor_language_code_idx").on(table.languageCode),
    check(
      "doctor_language_supported",
      sql`${table.languageCode} in ('en', 'lv', 'lt', 'et', 'ru')`,
    ),
  ],
);

export const doctorSpecialties = pgTable(
  "doctor_specialty",
  {
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    specialtyId: uuid("specialty_id")
      .notNull()
      .references(() => specialties.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({ columns: [table.doctorId, table.specialtyId] }),
    index("doctor_specialty_specialty_idx").on(table.specialtyId),
  ],
);

export const clinics = pgTable(
  "clinic",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    legalName: text("legal_name").notNull(),
    displayName: text("display_name").notNull(),
    countryCode: varchar("country_code", { length: 2 })
      .$type<CountryCode>()
      .notNull()
      .references(() => countries.code, { onDelete: "restrict" }),
    cityId: uuid("city_id")
      .notNull()
      .references(() => cities.id, { onDelete: "restrict" }),
    address: text("address").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    verificationStatus: verificationStatus("verification_status").notNull().default("pending"),
    verificationNote: text("verification_note"),
    isDemo: boolean("is_demo").notNull().default(false),
    ...timestamps,
  },
  (table) => [
    index("clinic_city_idx").on(table.cityId),
    index("clinic_country_idx").on(table.countryCode),
    check("clinic_latitude_range", sql`${table.latitude} between -90 and 90`),
    check("clinic_longitude_range", sql`${table.longitude} between -180 and 180`),
  ],
);

export const doctorClinics = pgTable(
  "doctor_clinic",
  {
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    clinicId: uuid("clinic_id")
      .notNull()
      .references(() => clinics.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.doctorId, table.clinicId] }),
    index("doctor_clinic_clinic_idx").on(table.clinicId),
  ],
);

export const services = pgTable(
  "service",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clinicId: uuid("clinic_id")
      .notNull()
      .references(() => clinics.id, { onDelete: "cascade" }),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    specialtyId: uuid("specialty_id")
      .notNull()
      .references(() => specialties.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    priceCents: integer("price_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("EUR"),
    consultationType: consultationType("consultation_type").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    unique("service_offering_unique").on(
      table.clinicId,
      table.doctorId,
      table.specialtyId,
      table.consultationType,
    ),
    index("service_doctor_idx").on(table.doctorId, table.isActive),
    index("service_clinic_idx").on(table.clinicId),
    index("service_price_idx").on(table.priceCents),
    check("service_price_non_negative", sql`${table.priceCents} >= 0`),
    check("service_duration_positive", sql`${table.durationMinutes} > 0`),
    check("service_currency_eur", sql`${table.currency} = 'EUR'`),
  ],
);
