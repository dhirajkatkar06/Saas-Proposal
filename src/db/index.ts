import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

// Singleton pattern for Next.js hot-reload safety in development
const globalForDb = globalThis as unknown as {
  pgClient: ReturnType<typeof postgres> | undefined;
};

export const db = (() => {
  if (!connectionString) return null;

  const client =
    globalForDb.pgClient ??
    postgres(connectionString, {
      prepare: false, // Required for Supabase / PgBouncer transaction pooling
      max: 10,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.pgClient = client;
  }

  return drizzle(client, { schema });
})();

