import { eq, inArray } from "drizzle-orm";
import type { Database } from "../client";
import { clinicInsurers, clinics, insurers } from "../schema";

const insurerSeeds = [
  { slug: "demo-insurer-north", name: "Demo Insurance North (fictional)" },
  { slug: "demo-insurer-baltic", name: "Demo Insurance Baltic (fictional)" },
  { slug: "demo-insurer-coast", name: "Demo Insurance Coast (fictional)" },
] as const;

const declarations: Record<string, readonly string[]> = {
  "demo-clinic-riga": ["demo-insurer-north", "demo-insurer-baltic"],
  "demo-clinic-vilnius": ["demo-insurer-baltic"],
  "demo-clinic-tallinn": ["demo-insurer-north", "demo-insurer-coast"],
};

export async function seedInsurers(database: Database): Promise<void> {
  await database.transaction(async (transaction) => {
    for (const seed of insurerSeeds) {
      await transaction
        .insert(insurers)
        .values({ slug: seed.slug, name: seed.name, isDemo: true })
        .onConflictDoUpdate({ target: insurers.slug, set: { name: seed.name, isActive: true } });
    }

    const insurerRows = await transaction
      .select({ id: insurers.id, slug: insurers.slug })
      .from(insurers)
      .where(
        inArray(
          insurers.slug,
          insurerSeeds.map((seed) => seed.slug),
        ),
      );
    const insurerIdBySlug = new Map(insurerRows.map((row) => [row.slug, row.id]));

    for (const [clinicSlug, insurerSlugs] of Object.entries(declarations)) {
      const [clinic] = await transaction
        .select({ id: clinics.id })
        .from(clinics)
        .where(eq(clinics.slug, clinicSlug))
        .limit(1);
      if (!clinic) {
        continue;
      }
      for (const insurerSlug of insurerSlugs) {
        const insurerId = insurerIdBySlug.get(insurerSlug);
        if (insurerId) {
          await transaction
            .insert(clinicInsurers)
            .values({ clinicId: clinic.id, insurerId })
            .onConflictDoNothing();
        }
      }
    }
  });
}
