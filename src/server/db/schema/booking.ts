import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { patientProfiles, user } from "./auth";
import { clinics, consultationType, doctors, services } from "./providers";

export const appointmentStatus = pgEnum("appointment_status", [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
  "no_show",
]);

export const exceptionType = pgEnum("availability_exception_type", [
  "time_off",
  "holiday",
  "blocked",
]);

export const availabilityRules = pgTable(
  "availability_rule",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    clinicId: uuid("clinic_id")
      .notNull()
      .references(() => clinics.id, { onDelete: "cascade" }),
    weekday: smallint("weekday").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    effectiveFrom: date("effective_from", { mode: "string" }).notNull(),
    effectiveTo: date("effective_to", { mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("availability_rule_unique").on(
      table.doctorId,
      table.clinicId,
      table.weekday,
      table.startTime,
      table.endTime,
      table.effectiveFrom,
    ),
    index("availability_rule_doctor_idx").on(table.doctorId, table.clinicId),
    check("availability_rule_weekday_range", sql`${table.weekday} between 1 and 7`),
    check("availability_rule_time_order", sql`${table.endTime} > ${table.startTime}`),
    check(
      "availability_rule_dates_order",
      sql`${table.effectiveTo} is null or ${table.effectiveTo} >= ${table.effectiveFrom}`,
    ),
  ],
);

export const availabilityExceptions = pgTable(
  "availability_exception",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    clinicId: uuid("clinic_id")
      .notNull()
      .references(() => clinics.id, { onDelete: "cascade" }),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    exceptionType: exceptionType("exception_type").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("availability_exception_doctor_idx").on(table.doctorId, table.startAt),
    check("availability_exception_order", sql`${table.endAt} > ${table.startAt}`),
  ],
);

export const appointments = pgTable(
  "appointment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patientProfiles.id, { onDelete: "cascade" }),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "restrict" }),
    clinicId: uuid("clinic_id")
      .notNull()
      .references(() => clinics.id, { onDelete: "restrict" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: appointmentStatus("status").notNull().default("confirmed"),
    consultationType: consultationType("consultation_type").notNull(),
    priceCents: integer("price_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("EUR"),
    idempotencyKey: uuid("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("appointment_idempotency_unique").on(table.patientId, table.idempotencyKey),
    index("appointment_doctor_time_idx").on(table.doctorId, table.startsAt),
    index("appointment_patient_time_idx").on(table.patientId, table.startsAt),
    index("appointment_clinic_time_idx").on(table.clinicId, table.startsAt),
    check("appointment_time_order", sql`${table.endsAt} > ${table.startsAt}`),
    check("appointment_price_non_negative", sql`${table.priceCents} >= 0`),
  ],
);

export const appointmentStatusHistory = pgTable(
  "appointment_status_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    appointmentId: uuid("appointment_id")
      .notNull()
      .references(() => appointments.id, { onDelete: "cascade" }),
    previousStatus: appointmentStatus("previous_status"),
    newStatus: appointmentStatus("new_status").notNull(),
    note: text("note").notNull(),
    changedBy: text("changed_by").references(() => user.id, { onDelete: "set null" }),
    changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("appointment_history_appointment_idx").on(table.appointmentId)],
);
