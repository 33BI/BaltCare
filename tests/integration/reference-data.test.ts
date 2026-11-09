import { count, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { getDatabase, getPool } from "@/server/db/client";
import { cities, countries, specialties } from "@/server/db/schema";
import { seedReferenceData } from "@/server/db/seeds/seed-reference-data";
import { citySeeds, countrySeeds, specialtySeeds } from "@/server/db/seeds/reference-data";

async function countRows() {
  const database = getDatabase();
  const [countryRows, cityRows, specialtyRows] = await Promise.all([
    database.select({ total: count() }).from(countries),
    database.select({ total: count() }).from(cities),
    database.select({ total: count() }).from(specialties),
  ]);
  return [countryRows[0]?.total, cityRows[0]?.total, specialtyRows[0]?.total];
}

describe("reference data seeding", () => {
  afterAll(async () => {
    await getPool().end();
  });

  it("is idempotent across repeated runs", async () => {
    await seedReferenceData(getDatabase());
    const afterFirstRun = await countRows();
    await seedReferenceData(getDatabase());
    const afterSecondRun = await countRows();

    expect(afterFirstRun).toEqual([countrySeeds.length, citySeeds.length, specialtySeeds.length]);
    expect(afterSecondRun).toEqual(afterFirstRun);
  });

  it("rejects a country code outside the Baltic launch markets", async () => {
    await expect(
      getDatabase().execute(
        sql`insert into country (code, name, time_zone) values (${"FI"}, ${"Finland"}, ${"Europe/Helsinki"})`,
      ),
    ).rejects.toThrow();
  });
});
