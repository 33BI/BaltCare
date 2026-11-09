import { Pool } from "pg";
import { getPool } from "@/server/db/client";
import { removeCatalogFixtures, removeFixtures } from "../support/fixtures";

export default async function globalTeardown(): Promise<void> {
  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) {
    return;
  }
  const pool = new Pool({ connectionString });
  await pool.query(`delete from "user" where email like 'e2e-%@example.com'`);
  await pool.end();
  await removeFixtures();
  await removeCatalogFixtures();
  await getPool().end();
}
