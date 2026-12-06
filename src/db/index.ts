import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

let cachedDb: Database | null = null;

export function hasDatabaseUrl(): boolean {
  return Boolean(
    process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0
  );
}

export function getDb(): Database {
  if (cachedDb) return cachedDb;
  const rawUrl = process.env.DATABASE_URL;
  const databaseUrl = rawUrl?.trim().replace(/^["']|["']$/g, "");
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL environment variable is not set. Add your Neon PostgreSQL connection string to .env or Vercel Environment Variables."
    );
  }
  const sql = neon(databaseUrl);
  cachedDb = drizzle(sql, { schema });
  return cachedDb;
}

export function formatDbError(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    const cause = (error as Error & { cause?: unknown }).cause;
    if (cause instanceof Error && cause.message) {
      return `${error.message} — ${cause.message}`;
    }
    if (typeof cause === "string" && cause.length > 0) {
      return `${error.message} — ${cause}`;
    }
    return error.message;
  }
  return fallback;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
