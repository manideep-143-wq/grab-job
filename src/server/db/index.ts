import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

let pool: Pool | null = null;

export function getPostgresDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured. Set it in .env.local to use PostgreSQL.");
  }
  if (!pool) {
    pool = new Pool({ connectionString: url, max: 10 });
  }
  return drizzle(pool, { schema });
}
