import { index, pgTable, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { patientProfiles } from "./auth";
import { doctors } from "./providers";

export const favorites = pgTable(
  "favorite",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    patientId: uuid("patient_id")
      .notNull()
      .references(() => patientProfiles.id, { onDelete: "cascade" }),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("favorite_patient_doctor_unique").on(table.patientId, table.doctorId),
    index("favorite_doctor_idx").on(table.doctorId),
  ],
);
