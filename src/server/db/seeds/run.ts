import { getDatabase, getPool } from "../client";
import { seedInsurers } from "./seed-insurers";
import { seedProviders } from "./seed-providers";
import { seedReferenceData } from "./seed-reference-data";

async function seed(): Promise<void> {
  const database = getDatabase();
  await seedReferenceData(database);
  await seedProviders(database);
  await seedInsurers(database);
}

seed()
  .then(() => getPool().end())
  .catch(async (error: unknown) => {
    process.exitCode = 1;
    await getPool().end();
    throw error;
  });
