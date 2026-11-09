import { Pool } from "pg";

export default async function globalTeardown(): Promise<void> {
  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) {
    return;
  }
  const pool = new Pool({ connectionString });
  await pool.query(`delete from "user" where email like 'e2e-%@example.com'`);
  await pool.end();
}
