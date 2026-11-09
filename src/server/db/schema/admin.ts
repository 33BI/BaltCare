import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { appointments } from "./booking";
import { patientProfiles, user } from "./auth";
import { doctors } from "./providers";

export const moderationStatus = pgEnum("moderation_status", ["pending", "approved", "rejected"]);

export const reviews = pgTable(
  "review",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    appointmentId: uuid("appointment_id")
      .notNull()
      .unique()
      .references(() => appointments.id, { onDelete: "cascade" }),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patientProfiles.id, { onDelete: "cascade" }),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    reviewText: text("review_text").notNull().default(""),
    moderationStatus: moderationStatus("moderation_status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("review_moderation_idx").on(table.moderationStatus, table.createdAt),
    index("review_doctor_idx").on(table.doctorId),
    check("review_rating_range", sql`${table.rating} between 1 and 5`),
  ],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    metadata: jsonb("metadata")
      .$type<Record<string, string | number | boolean | null>>()
      .notNull()
      .default({}),
    timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_log_time_idx").on(table.timestamp),
    index("audit_log_action_idx").on(table.action, table.timestamp),
    index("audit_log_resource_idx").on(table.resourceType, table.resourceId),
  ],
);
