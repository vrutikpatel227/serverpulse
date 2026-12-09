import { neon } from "@neondatabase/serverless";

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith("postgres"));
}

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url || !url.startsWith("postgres")) {
    return null;
  }
  return neon(url);
}
