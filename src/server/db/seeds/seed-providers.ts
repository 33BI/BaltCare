import { eq, sql } from "drizzle-orm";
import type { Locale } from "@/i18n/routing";
import type { Database } from "../client";
import {
  cities,
  clinics,
  availabilityRules,
  doctorClinics,
  doctorLanguages,
  doctors,
  doctorSpecialties,
  services,
  specialties,
  type LocalizedText,
} from "../schema";
import {
  clinicSeeds,
  defaultWorkingDays,
  doctorSeeds,
  rulesEffectiveFrom,
  workingPeriods,
} from "./provider-data";
import { specialtySeeds } from "./reference-data";

const biographyTemplates: Record<Locale, (specialty: string) => string> = {
  en: (specialty) =>
    `Demo profile with fictional information. ${specialty} practising at a fictional demo clinic.`,
  lv: (specialty) =>
    `Demonstrācijas profils ar izdomātu informāciju. ${specialty}, kas pieņem izdomātā demonstrācijas klīnikā.`,
  lt: (specialty) =>
    `Demonstracinis profilis su išgalvota informacija. ${specialty}, priimantis išgalvotoje demonstracinėje klinikoje.`,
  et: (specialty) =>
    `Demoprofiil väljamõeldud andmetega. ${specialty}, kes vastu võtab väljamõeldud demokliinikus.`,
};

function buildBiography(specialtyName: LocalizedText): Record<Locale, string> {
  return {
    en: biographyTemplates.en(specialtyName.en),
    lv: biographyTemplates.lv(specialtyName.lv),
    lt: biographyTemplates.lt(specialtyName.lt),
    et: biographyTemplates.et(specialtyName.et),
  };
}

export async function seedProviders(database: Database): Promise<void> {
  await database.transaction(async (transaction) => {
    const cityRows = await transaction.select().from(cities);
    const specialtyRows = await transaction.select().from(specialties);
    const cityIdByKey = new Map(
      cityRows.map((city) => [`${city.countryCode}:${city.slug}`, city.id]),
    );
    const specialtyIdBySlug = new Map(specialtyRows.map((row) => [row.slug, row.id]));

    const clinicIdBySlug = new Map<string, string>();
    for (const clinic of clinicSeeds) {
      const cityId = cityIdByKey.get(`${clinic.countryCode}:${clinic.citySlug}`);
      if (!cityId) {
        throw new Error(`Unknown city ${clinic.citySlug}`);
      }
      const [row] = await transaction
        .insert(clinics)
        .values({
          slug: clinic.slug,
          legalName: `${clinic.displayName} (demo)`,
          displayName: clinic.displayName,
          countryCode: clinic.countryCode,
          cityId,
          address: clinic.address,
          latitude: clinic.latitude,
          longitude: clinic.longitude,
          contactEmail: "demo@example.com",
          contactPhone: clinic.contactPhone,
          isDemo: true,
        })
        .onConflictDoUpdate({
          target: clinics.slug,
          set: {
            displayName: sql`excluded.display_name`,
            address: sql`excluded.address`,
            latitude: sql`excluded.latitude`,
            longitude: sql`excluded.longitude`,
            contactPhone: sql`excluded.contact_phone`,
            updatedAt: sql`now()`,
          },
        })
        .returning({ id: clinics.id });
      if (!row) {
        throw new Error(`Clinic ${clinic.slug} was not persisted`);
      }
      clinicIdBySlug.set(clinic.slug, row.id);
    }

    for (const doctor of doctorSeeds) {
      const specialtyId = specialtyIdBySlug.get(doctor.specialtySlug);
      const specialtySeed = specialtySeeds.find((seed) => seed.slug === doctor.specialtySlug);
      if (!specialtyId || !specialtySeed) {
        throw new Error(`Unknown specialty ${doctor.specialtySlug}`);
      }

      const [row] = await transaction
        .insert(doctors)
        .values({
          slug: doctor.slug,
          displayName: doctor.displayName,
          professionalTitle: doctor.professionalTitle,
          biography: buildBiography(specialtySeed.localizedName),
          yearsOfExperience: doctor.yearsOfExperience,
          isDemo: true,
        })
        .onConflictDoUpdate({
          target: doctors.slug,
          set: {
            displayName: sql`excluded.display_name`,
            professionalTitle: sql`excluded.professional_title`,
            biography: sql`excluded.biography`,
            yearsOfExperience: sql`excluded.years_of_experience`,
            updatedAt: sql`now()`,
          },
        })
        .returning({ id: doctors.id });
      if (!row) {
        throw new Error(`Doctor ${doctor.slug} was not persisted`);
      }

      await transaction.delete(doctorLanguages).where(eq(doctorLanguages.doctorId, row.id));
      await transaction
        .insert(doctorLanguages)
        .values(doctor.languages.map((languageCode) => ({ doctorId: row.id, languageCode })));

      await transaction
        .insert(doctorSpecialties)
        .values({ doctorId: row.id, specialtyId })
        .onConflictDoNothing();

      for (const offering of doctor.offerings) {
        const clinicId = clinicIdBySlug.get(offering.clinicSlug);
        if (!clinicId) {
          throw new Error(`Unknown clinic ${offering.clinicSlug}`);
        }
        await transaction
          .insert(doctorClinics)
          .values({ doctorId: row.id, clinicId })
          .onConflictDoNothing();
        const workingDays = offering.workingDays ?? defaultWorkingDays;
        await transaction
          .insert(availabilityRules)
          .values(
            workingDays.flatMap((weekday) =>
              workingPeriods.map((period) => ({
                doctorId: row.id,
                clinicId,
                weekday,
                startTime: period.startTime,
                endTime: period.endTime,
                effectiveFrom: rulesEffectiveFrom,
              })),
            ),
          )
          .onConflictDoNothing();
        await transaction
          .insert(services)
          .values({
            clinicId,
            doctorId: row.id,
            specialtyId,
            name: doctor.professionalTitle,
            durationMinutes: offering.durationMinutes,
            priceCents: offering.priceCents,
            consultationType: offering.consultationType,
          })
          .onConflictDoUpdate({
            target: [
              services.clinicId,
              services.doctorId,
              services.specialtyId,
              services.consultationType,
            ],
            set: {
              durationMinutes: sql`excluded.duration_minutes`,
              priceCents: sql`excluded.price_cents`,
              updatedAt: sql`now()`,
            },
          });
      }
    }
  });
}
