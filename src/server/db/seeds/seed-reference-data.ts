import { sql } from "drizzle-orm";
import type { Database } from "../client";
import { cities, countries, specialties } from "../schema";
import { citySeeds, countrySeeds, specialtySeeds } from "./reference-data";

export async function seedReferenceData(database: Database): Promise<void> {
  await database.transaction(async (transaction) => {
    await transaction
      .insert(countries)
      .values([...countrySeeds])
      .onConflictDoUpdate({
        target: countries.code,
        set: { name: sql`excluded.name`, timeZone: sql`excluded.time_zone` },
      });

    await transaction
      .insert(cities)
      .values([...citySeeds])
      .onConflictDoUpdate({
        target: [cities.countryCode, cities.slug],
        set: {
          name: sql`excluded.name`,
          latitude: sql`excluded.latitude`,
          longitude: sql`excluded.longitude`,
        },
      });

    await transaction
      .insert(specialties)
      .values(specialtySeeds.map((specialty, sortOrder) => ({ ...specialty, sortOrder })))
      .onConflictDoUpdate({
        target: specialties.slug,
        set: {
          localizedName: sql`excluded.localized_name`,
          sortOrder: sql`excluded.sort_order`,
        },
      });
  });
}
