import { getDatabase, getPool } from "../client";
import { seedReferenceData } from "./seed-reference-data";

seedReferenceData(getDatabase())
  .then(() => getPool().end())
  .catch(async (error: unknown) => {
    process.exitCode = 1;
    await getPool().end();
    throw error;
  });
