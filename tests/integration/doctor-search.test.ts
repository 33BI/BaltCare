import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { searchDoctors } from "@/features/doctors/doctor-search-repository";
import { getDoctorProfile } from "@/features/doctors/doctor-profile-repository";
import { getClinicProfile } from "@/features/clinics/clinic-repository";
import { parseSearchCriteria, type RawSearchParams } from "@/features/search/search-criteria";
import { getDatabase, getPool } from "@/server/db/client";
import { seedProviders } from "@/server/db/seeds/seed-providers";
import { seedReferenceData } from "@/server/db/seeds/seed-reference-data";

async function search(raw: RawSearchParams, pageSize = 50) {
  return searchDoctors(parseSearchCriteria(raw), "en", pageSize);
}

function names(result: Awaited<ReturnType<typeof search>>): string[] {
  return result.items.map((item) => item.displayName);
}

afterAll(async () => {
  await getPool().end();
});

describe("doctor search", () => {
  beforeAll(async () => {
    await seedReferenceData(getDatabase());
    await seedProviders(getDatabase());
  });

  it("lists every seeded doctor that has an active service", async () => {
    const result = await search({});
    expect(result.total).toBe(30);
    expect(result.items).toHaveLength(30);
  });

  it("matches names regardless of diacritics and case", async () => {
    expect(names(await search({ q: "berzina" }))).toEqual(["Dr. Ilze Bērziņa"]);
    expect(names(await search({ q: "KAZLAUSKAITE" }))).toEqual(["Dr. Rūta Kazlauskaitė"]);
  });

  it("matches by clinic, city and localized specialty name", async () => {
    expect(names(await search({ q: "Demo Clinic Pärnu" })).sort()).toEqual([
      "Dr. Oliver Pärn",
      "Maarja Rebane",
    ]);
    expect((await search({ q: "tartu" })).total).toBe(3);
    expect(names(await search({ q: "kardiologs" }))).toContain("Dr. Jānis Liepiņš");
  });

  it("matches the start of words, not text inside words", async () => {
    const riga = await search({ q: "riga" });
    expect(names(riga)).not.toContain("Dr. Paulius Grigas");
    expect(riga.total).toBe(6);
    expect(names(await search({ q: "rig" })).length).toBeGreaterThan(0);
    expect(names(await search({ q: "igas" }))).toEqual([]);
  });

  it("treats LIKE wildcards in the query as literal text", async () => {
    expect((await search({ q: "%" })).total).toBe(0);
    expect((await search({ q: "_" })).total).toBe(0);
  });

  it("filters by country and city", async () => {
    const lithuania = await search({ country: "LT" });
    expect(lithuania.total).toBe(10);
    expect(lithuania.items.every((item) => item.clinic?.countryCode === "LT")).toBe(true);

    const liepaja = await search({ city: "liepaja" });
    expect(names(liepaja).sort()).toEqual([
      "Dr. Andris Sproģis",
      "Dr. Edgars Krūmiņš",
      "Dr. Jānis Liepiņš",
    ]);
    expect(liepaja.items.every((item) => item.clinic?.cityName === "Liepāja")).toBe(true);
  });

  it("filters by specialty, language and consultation type", async () => {
    expect((await search({ specialty: "dermatologist" })).total).toBe(3);
    expect((await search({ language: "ru", country: "LV" })).total).toBe(5);
    const video = await search({ type: "video" });
    expect(video.total).toBe(12);
    expect(video.items.every((item) => item.consultationTypes.includes("video"))).toBe(true);
  });

  it("filters by price range and reports the lowest matching price", async () => {
    const cheap = await search({ maxPrice: "40" });
    expect(names(cheap).sort()).toEqual([
      "Dr. Anna Ozola",
      "Dr. Darius Vaitkus",
      "Dr. Laima Zariņa",
      "Dr. Monika Balčiūnaitė",
      "Dr. Paulius Grigas",
    ]);
    expect(cheap.items.every((item) => item.fromPriceCents <= 4000)).toBe(true);
  });

  it("returns no verified doctors while every demo provider is unverified", async () => {
    expect((await search({ verified: "1" })).total).toBe(0);
  });

  it("sorts by price in both directions", async () => {
    const ascending = (await search({ sort: "price_asc" })).items.map(
      (item) => item.fromPriceCents,
    );
    const descending = (await search({ sort: "price_desc" })).items.map(
      (item) => item.fromPriceCents,
    );
    expect(ascending).toEqual([...ascending].sort((a, b) => a - b));
    expect(descending).toEqual([...descending].sort((a, b) => b - a));
  });

  it("ranks the closest name match first for relevance", async () => {
    const result = await search({ q: "kadri tamm" });
    expect(result.items[0]?.displayName).toBe("Dr. Kadri Tamm");
  });

  it("paginates with a stable total", async () => {
    const first = await search({ page: "1" }, 5);
    const last = await search({ page: "6" }, 5);
    const beyond = await search({ page: "7" }, 5);
    expect(first.items).toHaveLength(5);
    expect(first.total).toBe(30);
    expect(last.items).toHaveLength(5);
    expect(beyond.items).toHaveLength(0);
    expect(new Set([...first.items, ...last.items].map((item) => item.slug)).size).toBe(10);
  });
});

describe("profiles", () => {
  it("returns a doctor profile with clinics, services and localized biography", async () => {
    const profile = await getDoctorProfile("janis-liepins", "lv");
    expect(profile?.isDemo).toBe(true);
    expect(profile?.clinics.map((clinic) => clinic.slug).sort()).toEqual([
      "demo-clinic-liepaja",
      "demo-clinic-riga",
    ]);
    expect(profile?.specialties[0]?.name).toBe("Kardiologs");
    expect(profile?.biography.startsWith("Demonstrācijas profils")).toBe(true);
  });

  it("returns null for unknown slugs", async () => {
    expect(await getDoctorProfile("nobody", "en")).toBeNull();
    expect(await getClinicProfile("nowhere")).toBeNull();
  });

  it("returns a clinic profile with its doctors and prices", async () => {
    const clinic = await getClinicProfile("demo-clinic-tartu");
    expect(clinic?.doctors.map((doctor) => doctor.slug)).toEqual([
      "andres-kuusk",
      "henri-kallas",
      "liisa-kask",
    ]);
    expect(clinic?.doctors[0]?.services[0]?.priceCents).toBe(5000);
  });
});
