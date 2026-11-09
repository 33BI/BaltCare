import { sql } from "drizzle-orm";
import {
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import type { CountryCode } from "@/lib/countries";
import type { Locale } from "@/i18n/routing";

export type LocalizedText = Record<Locale, string>;

export const countries = pgTable(
  "country",
  {
    code: varchar("code", { length: 2 }).$type<CountryCode>().primaryKey(),
    name: text("name").notNull(),
    timeZone: text("time_zone").notNull(),
  },
  (table) => [check("country_code_supported", sql`${table.code} in ('LV', 'LT', 'EE')`)],
);

export const cities = pgTable(
  "city",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    countryCode: varchar("country_code", { length: 2 })
      .$type<CountryCode>()
      .notNull()
      .references(() => countries.code, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
  },
  (table) => [
    unique("city_country_slug_unique").on(table.countryCode, table.slug),
    index("city_country_idx").on(table.countryCode),
    check("city_latitude_range", sql`${table.latitude} between -90 and 90`),
    check("city_longitude_range", sql`${table.longitude} between -180 and 180`),
  ],
);

export const specialties = pgTable("specialty", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  localizedName: jsonb("localized_name").$type<LocalizedText>().notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
