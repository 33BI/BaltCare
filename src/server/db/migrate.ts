import { migrate } from "drizzle-orm/node-postgres/migrator";
import { getDatabase, getPool } from "./client";

migrate(getDatabase(), { migrationsFolder: "./src/server/db/migrations" })
  .then(() => getPool().end())
  .catch(async (error: unknown) => {
    process.exitCode = 1;
    await getPool().end();
    throw error;
  });
