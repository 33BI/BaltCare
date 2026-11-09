import type { CountryCode } from "@/lib/countries";

export type ClinicSeed = {
  slug: string;
  displayName: string;
  countryCode: CountryCode;
  citySlug: string;
  address: string;
  latitude: number;
  longitude: number;
  contactPhone: string;
};

export type OfferingSeed = {
  clinicSlug: string;
  consultationType: "in_person" | "video";
  priceCents: number;
  durationMinutes: number;
  workingDays?: readonly number[];
};

export type DoctorSeed = {
  slug: string;
  displayName: string;
  professionalTitle: string;
  specialtySlug: string;
  yearsOfExperience: number;
  languages: ReadonlyArray<"en" | "lv" | "lt" | "et" | "ru">;
  offerings: ReadonlyArray<OfferingSeed>;
};

export const defaultWorkingDays: readonly number[] = [1, 2, 3, 4, 5];

export const workingPeriods: ReadonlyArray<{ startTime: string; endTime: string }> = [
  { startTime: "09:00", endTime: "12:00" },
  { startTime: "13:00", endTime: "17:00" },
];

export const rulesEffectiveFrom = "2020-01-01";

export const clinicSeeds: ReadonlyArray<ClinicSeed> = [
  {
    slug: "demo-clinic-riga",
    displayName: "Demo Clinic Riga",
    countryCode: "LV",
    citySlug: "riga",
    address: "Demo iela 1",
    latitude: 56.9512,
    longitude: 24.1131,
    contactPhone: "+371 20 000 001",
  },
  {
    slug: "demo-clinic-daugavpils",
    displayName: "Demo Clinic Daugavpils",
    countryCode: "LV",
    citySlug: "daugavpils",
    address: "Demo iela 2",
    latitude: 55.8754,
    longitude: 26.5371,
    contactPhone: "+371 20 000 002",
  },
  {
    slug: "demo-clinic-liepaja",
    displayName: "Demo Clinic Liepāja",
    countryCode: "LV",
    citySlug: "liepaja",
    address: "Demo iela 3",
    latitude: 56.5062,
    longitude: 21.0121,
    contactPhone: "+371 20 000 003",
  },
  {
    slug: "demo-clinic-vilnius",
    displayName: "Demo Clinic Vilnius",
    countryCode: "LT",
    citySlug: "vilnius",
    address: "Demo gatvė 1",
    latitude: 54.6891,
    longitude: 25.2811,
    contactPhone: "+370 600 00001",
  },
  {
    slug: "demo-clinic-kaunas",
    displayName: "Demo Clinic Kaunas",
    countryCode: "LT",
    citySlug: "kaunas",
    address: "Demo gatvė 2",
    latitude: 54.8993,
    longitude: 23.9048,
    contactPhone: "+370 600 00002",
  },
  {
    slug: "demo-clinic-klaipeda",
    displayName: "Demo Clinic Klaipėda",
    countryCode: "LT",
    citySlug: "klaipeda",
    address: "Demo gatvė 3",
    latitude: 55.7041,
    longitude: 21.1452,
    contactPhone: "+370 600 00003",
  },
  {
    slug: "demo-clinic-tallinn",
    displayName: "Demo Clinic Tallinn",
    countryCode: "EE",
    citySlug: "tallinn",
    address: "Demo tänav 1",
    latitude: 59.4382,
    longitude: 24.7549,
    contactPhone: "+372 5000 0001",
  },
  {
    slug: "demo-clinic-tartu",
    displayName: "Demo Clinic Tartu",
    countryCode: "EE",
    citySlug: "tartu",
    address: "Demo tänav 2",
    latitude: 58.3789,
    longitude: 26.7301,
    contactPhone: "+372 5000 0002",
  },
  {
    slug: "demo-clinic-parnu",
    displayName: "Demo Clinic Pärnu",
    countryCode: "EE",
    citySlug: "parnu",
    address: "Demo tänav 3",
    latitude: 58.3868,
    longitude: 24.4983,
    contactPhone: "+372 5000 0003",
  },
];

export const doctorSeeds: ReadonlyArray<DoctorSeed> = [
  {
    slug: "anna-ozola",
    displayName: "Dr. Anna Ozola",
    professionalTitle: "Primary care physician",
    specialtySlug: "primary-care",
    yearsOfExperience: 12,
    languages: ["lv", "en", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-riga",
        consultationType: "in_person",
        priceCents: 4500,
        durationMinutes: 30,
      },
      {
        clinicSlug: "demo-clinic-riga",
        consultationType: "video",
        priceCents: 3500,
        durationMinutes: 20,
      },
    ],
  },
  {
    slug: "martins-kalnins",
    displayName: "Dr. Mārtiņš Kalniņš",
    professionalTitle: "Dermatologist",
    specialtySlug: "dermatologist",
    yearsOfExperience: 15,
    languages: ["lv", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-riga",
        consultationType: "in_person",
        priceCents: 6500,
        durationMinutes: 30,
      },
      {
        clinicSlug: "demo-clinic-riga",
        consultationType: "video",
        priceCents: 5000,
        durationMinutes: 20,
      },
    ],
  },
  {
    slug: "ilze-berzina",
    displayName: "Dr. Ilze Bērziņa",
    professionalTitle: "Gynecologist",
    specialtySlug: "gynecologist",
    yearsOfExperience: 18,
    languages: ["lv", "ru", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-riga",
        consultationType: "in_person",
        priceCents: 7000,
        durationMinutes: 40,
      },
    ],
  },
  {
    slug: "janis-liepins",
    displayName: "Dr. Jānis Liepiņš",
    professionalTitle: "Cardiologist",
    specialtySlug: "cardiologist",
    yearsOfExperience: 20,
    languages: ["lv", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-riga",
        consultationType: "in_person",
        priceCents: 8500,
        durationMinutes: 45,
        workingDays: [1, 2, 3, 4],
      },
      {
        clinicSlug: "demo-clinic-liepaja",
        consultationType: "in_person",
        priceCents: 7500,
        durationMinutes: 45,
        workingDays: [5],
      },
    ],
  },
  {
    slug: "laima-zarina",
    displayName: "Dr. Laima Zariņa",
    professionalTitle: "Pediatrician",
    specialtySlug: "pediatrician",
    yearsOfExperience: 9,
    languages: ["lv", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-daugavpils",
        consultationType: "in_person",
        priceCents: 4000,
        durationMinutes: 30,
      },
    ],
  },
  {
    slug: "edgars-krumins",
    displayName: "Dr. Edgars Krūmiņš",
    professionalTitle: "Dentist",
    specialtySlug: "dentist",
    yearsOfExperience: 11,
    languages: ["lv", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-liepaja",
        consultationType: "in_person",
        priceCents: 5500,
        durationMinutes: 45,
      },
    ],
  },
  {
    slug: "ruta-kazlauskaite",
    displayName: "Dr. Rūta Kazlauskaitė",
    professionalTitle: "Dermatologist",
    specialtySlug: "dermatologist",
    yearsOfExperience: 14,
    languages: ["lt", "en", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-vilnius",
        consultationType: "in_person",
        priceCents: 6800,
        durationMinutes: 30,
      },
      {
        clinicSlug: "demo-clinic-vilnius",
        consultationType: "video",
        priceCents: 5200,
        durationMinutes: 20,
      },
    ],
  },
  {
    slug: "tomas-petrauskas",
    displayName: "Dr. Tomas Petrauskas",
    professionalTitle: "Neurologist",
    specialtySlug: "neurologist",
    yearsOfExperience: 17,
    languages: ["lt", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-vilnius",
        consultationType: "in_person",
        priceCents: 7800,
        durationMinutes: 45,
      },
    ],
  },
  {
    slug: "gintare-jankauskiene",
    displayName: "Dr. Gintarė Jankauskienė",
    professionalTitle: "Ophthalmologist",
    specialtySlug: "ophthalmologist",
    yearsOfExperience: 13,
    languages: ["lt", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-kaunas",
        consultationType: "in_person",
        priceCents: 6000,
        durationMinutes: 30,
      },
    ],
  },
  {
    slug: "mindaugas-butkus",
    displayName: "Dr. Mindaugas Butkus",
    professionalTitle: "Orthopedist",
    specialtySlug: "orthopedist",
    yearsOfExperience: 19,
    languages: ["lt", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-kaunas",
        consultationType: "in_person",
        priceCents: 7200,
        durationMinutes: 40,
      },
    ],
  },
  {
    slug: "egle-stankeviciute",
    displayName: "Dr. Eglė Stankevičiūtė",
    professionalTitle: "Psychiatrist",
    specialtySlug: "psychiatrist",
    yearsOfExperience: 10,
    languages: ["lt", "en", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-klaipeda",
        consultationType: "in_person",
        priceCents: 8000,
        durationMinutes: 50,
      },
      {
        clinicSlug: "demo-clinic-klaipeda",
        consultationType: "video",
        priceCents: 7000,
        durationMinutes: 50,
      },
    ],
  },
  {
    slug: "darius-vaitkus",
    displayName: "Dr. Darius Vaitkus",
    professionalTitle: "Primary care physician",
    specialtySlug: "primary-care",
    yearsOfExperience: 8,
    languages: ["lt", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-vilnius",
        consultationType: "in_person",
        priceCents: 3800,
        durationMinutes: 30,
      },
      {
        clinicSlug: "demo-clinic-vilnius",
        consultationType: "video",
        priceCents: 3000,
        durationMinutes: 20,
      },
    ],
  },
  {
    slug: "kadri-tamm",
    displayName: "Dr. Kadri Tamm",
    professionalTitle: "Dermatologist",
    specialtySlug: "dermatologist",
    yearsOfExperience: 16,
    languages: ["et", "en", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-tallinn",
        consultationType: "in_person",
        priceCents: 7000,
        durationMinutes: 30,
      },
      {
        clinicSlug: "demo-clinic-tallinn",
        consultationType: "video",
        priceCents: 5500,
        durationMinutes: 20,
      },
    ],
  },
  {
    slug: "marko-saar",
    displayName: "Dr. Marko Saar",
    professionalTitle: "Cardiologist",
    specialtySlug: "cardiologist",
    yearsOfExperience: 21,
    languages: ["et", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-tallinn",
        consultationType: "in_person",
        priceCents: 9000,
        durationMinutes: 45,
      },
    ],
  },
  {
    slug: "liisa-kask",
    displayName: "Dr. Liisa Kask",
    professionalTitle: "Pediatrician",
    specialtySlug: "pediatrician",
    yearsOfExperience: 7,
    languages: ["et", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-tartu",
        consultationType: "in_person",
        priceCents: 4800,
        durationMinutes: 30,
      },
    ],
  },
  {
    slug: "priit-magi",
    displayName: "Dr. Priit Mägi",
    professionalTitle: "ENT specialist",
    specialtySlug: "ent-specialist",
    yearsOfExperience: 18,
    languages: ["et", "ru", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-tallinn",
        consultationType: "in_person",
        priceCents: 6500,
        durationMinutes: 30,
      },
    ],
  },
  {
    slug: "maarja-rebane",
    displayName: "Maarja Rebane",
    professionalTitle: "Physiotherapist",
    specialtySlug: "physiotherapist",
    yearsOfExperience: 6,
    languages: ["et", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-parnu",
        consultationType: "in_person",
        priceCents: 4200,
        durationMinutes: 45,
      },
    ],
  },
  {
    slug: "andres-kuusk",
    displayName: "Dr. Andres Kuusk",
    professionalTitle: "Dentist",
    specialtySlug: "dentist",
    yearsOfExperience: 12,
    languages: ["et", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-tartu",
        consultationType: "in_person",
        priceCents: 5000,
        durationMinutes: 45,
      },
    ],
  },
  {
    slug: "kristine-vitola",
    displayName: "Dr. Kristīne Vītola",
    professionalTitle: "Neurologist",
    specialtySlug: "neurologist",
    yearsOfExperience: 14,
    languages: ["lv", "en", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-riga",
        consultationType: "in_person",
        priceCents: 7500,
        durationMinutes: 40,
      },
      {
        clinicSlug: "demo-clinic-riga",
        consultationType: "video",
        priceCents: 6300,
        durationMinutes: 30,
      },
    ],
  },
  {
    slug: "roberts-ozolins",
    displayName: "Dr. Roberts Ozoliņš",
    professionalTitle: "Orthopedic surgeon",
    specialtySlug: "orthopedist",
    yearsOfExperience: 17,
    languages: ["lv", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-riga",
        consultationType: "in_person",
        priceCents: 8000,
        durationMinutes: 40,
      },
    ],
  },
  {
    slug: "dace-kruze",
    displayName: "Dr. Dace Krūze",
    professionalTitle: "Psychiatrist",
    specialtySlug: "psychiatrist",
    yearsOfExperience: 11,
    languages: ["lv", "ru", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-daugavpils",
        consultationType: "in_person",
        priceCents: 6000,
        durationMinutes: 50,
      },
      {
        clinicSlug: "demo-clinic-daugavpils",
        consultationType: "video",
        priceCents: 4800,
        durationMinutes: 40,
      },
    ],
  },
  {
    slug: "andris-sprogis",
    displayName: "Dr. Andris Sproģis",
    professionalTitle: "ENT specialist",
    specialtySlug: "ent-specialist",
    yearsOfExperience: 9,
    languages: ["lv", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-liepaja",
        consultationType: "in_person",
        priceCents: 5500,
        durationMinutes: 30,
      },
    ],
  },
  {
    slug: "ieva-pociene",
    displayName: "Dr. Ieva Pocienė",
    professionalTitle: "Gynecologist",
    specialtySlug: "gynecologist",
    yearsOfExperience: 16,
    languages: ["lt", "en", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-vilnius",
        consultationType: "in_person",
        priceCents: 7200,
        durationMinutes: 40,
      },
    ],
  },
  {
    slug: "lukas-vasiliauskas",
    displayName: "Dr. Lukas Vasiliauskas",
    professionalTitle: "Cardiologist",
    specialtySlug: "cardiologist",
    yearsOfExperience: 13,
    languages: ["lt", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-kaunas",
        consultationType: "in_person",
        priceCents: 7800,
        durationMinutes: 40,
      },
      {
        clinicSlug: "demo-clinic-kaunas",
        consultationType: "video",
        priceCents: 6600,
        durationMinutes: 30,
      },
    ],
  },
  {
    slug: "monika-balciunaite",
    displayName: "Dr. Monika Balčiūnaitė",
    professionalTitle: "Pediatrician",
    specialtySlug: "pediatrician",
    yearsOfExperience: 10,
    languages: ["lt", "en", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-vilnius",
        consultationType: "in_person",
        priceCents: 5000,
        durationMinutes: 30,
      },
      {
        clinicSlug: "demo-clinic-vilnius",
        consultationType: "video",
        priceCents: 3800,
        durationMinutes: 20,
      },
    ],
  },
  {
    slug: "paulius-grigas",
    displayName: "Dr. Paulius Grigas",
    professionalTitle: "Primary care physician",
    specialtySlug: "primary-care",
    yearsOfExperience: 8,
    languages: ["lt", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-klaipeda",
        consultationType: "in_person",
        priceCents: 3800,
        durationMinutes: 30,
      },
    ],
  },
  {
    slug: "triin-lepik",
    displayName: "Dr. Triin Lepik",
    professionalTitle: "Ophthalmologist",
    specialtySlug: "ophthalmologist",
    yearsOfExperience: 12,
    languages: ["et", "en", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-tallinn",
        consultationType: "in_person",
        priceCents: 6800,
        durationMinutes: 30,
      },
    ],
  },
  {
    slug: "henri-kallas",
    displayName: "Dr. Henri Kallas",
    professionalTitle: "Orthopedic surgeon",
    specialtySlug: "orthopedist",
    yearsOfExperience: 19,
    languages: ["et", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-tartu",
        consultationType: "in_person",
        priceCents: 8200,
        durationMinutes: 40,
      },
      {
        clinicSlug: "demo-clinic-tartu",
        consultationType: "video",
        priceCents: 7000,
        durationMinutes: 30,
      },
    ],
  },
  {
    slug: "mari-liis-vaher",
    displayName: "Dr. Mari-Liis Vaher",
    professionalTitle: "Gynecologist",
    specialtySlug: "gynecologist",
    yearsOfExperience: 15,
    languages: ["et", "en", "ru"],
    offerings: [
      {
        clinicSlug: "demo-clinic-tallinn",
        consultationType: "in_person",
        priceCents: 7000,
        durationMinutes: 40,
      },
    ],
  },
  {
    slug: "oliver-parn",
    displayName: "Dr. Oliver Pärn",
    professionalTitle: "Neurologist",
    specialtySlug: "neurologist",
    yearsOfExperience: 7,
    languages: ["et", "en"],
    offerings: [
      {
        clinicSlug: "demo-clinic-parnu",
        consultationType: "in_person",
        priceCents: 6500,
        durationMinutes: 40,
      },
      {
        clinicSlug: "demo-clinic-parnu",
        consultationType: "video",
        priceCents: 5300,
        durationMinutes: 30,
      },
    ],
  },
];
