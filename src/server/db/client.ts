import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnvironment } from "@/lib/env";
import * as schema from "./schema";

const globalForDatabase = globalThis as typeof globalThis & { baltcarePool?: Pool };

function createPool(): Pool {
  return new Pool({ connectionString: getEnvironment().DATABASE_URL, max: 10 });
}

export function getPool(): Pool {
  globalForDatabase.baltcarePool ??= createPool();
  return globalForDatabase.baltcarePool;
}

export function getDatabase() {
  return drizzle(getPool(), { schema });
}

export type Database = ReturnType<typeof getDatabase>;

export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type Executor = Database | Transaction;
