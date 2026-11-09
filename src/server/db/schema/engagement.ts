import { sql } from "drizzle-orm";
import {
  boolean,
  check,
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
import { user } from "./auth";
import { appointments } from "./booking";
import { clinics } from "./providers";

export const notificationChannel = pgEnum("notification_channel", ["in_app", "email"]);

export const notificationStatus = pgEnum("notification_status", ["pending", "sent", "failed"]);

export const notifications = pgTable(
  "notification",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    channel: notificationChannel("channel").notNull(),
    status: notificationStatus("status").notNull().default("pending"),
    payload: jsonb("payload")
      .$type<Record<string, string | number | boolean | null>>()
      .notNull()
      .default({}),
    dedupeKey: text("dedupe_key"),
    failureReason: text("failure_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    readAt: timestamp("read_at", { withTimezone: true }),
  },
  (table) => [
    unique("notification_dedupe_unique").on(table.dedupeKey, table.channel),
    index("notification_user_idx").on(table.userId, table.channel, table.createdAt),
    index("notification_status_idx").on(table.status, table.createdAt),
  ],
);

export const notificationPreferences = pgTable("notification_preference", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  emailBookingUpdates: boolean("email_booking_updates").notNull().default(true),
  emailReminders: boolean("email_reminders").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insurers = pgTable(
  "insurer",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    countryCode: varchar("country_code", { length: 2 }).$type<CountryCode>(),
    isActive: boolean("is_active").notNull().default(true),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "insurer_country_supported",
      sql`${table.countryCode} is null or ${table.countryCode} in ('LV', 'LT', 'EE')`,
    ),
  ],
);

export const clinicInsurers = pgTable(
  "clinic_insurer",
  {
    clinicId: uuid("clinic_id")
      .notNull()
      .references(() => clinics.id, { onDelete: "cascade" }),
    insurerId: uuid("insurer_id")
      .notNull()
      .references(() => insurers.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.clinicId, table.insurerId] }),
    index("clinic_insurer_insurer_idx").on(table.insurerId),
  ],
);

export const paymentStatus = pgEnum("payment_status", [
  "requires_payment",
  "processing",
  "paid",
  "failed",
  "cancelled",
  "refunded",
]);

export const payments = pgTable(
  "payment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    appointmentId: uuid("appointment_id")
      .notNull()
      .references(() => appointments.id, { onDelete: "restrict" }),
    amountCents: integer("amount_cents").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("EUR"),
    status: paymentStatus("status").notNull().default("requires_payment"),
    provider: text("provider").notNull(),
    providerReference: text("provider_reference"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("payment_appointment_idx").on(table.appointmentId),
    unique("payment_provider_reference_unique").on(table.provider, table.providerReference),
    check("payment_amount_non_negative", sql`${table.amountCents} >= 0`),
  ],
);
