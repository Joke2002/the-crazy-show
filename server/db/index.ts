/**
 * One schema, two engines: a real PostgreSQL when DATABASE_URL is set,
 * otherwise an embedded PostgreSQL (PGlite) that keeps its files in ./data.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema.ts";
import { GAMES } from "../../shared/games.ts";

export type Db = NodePgDatabase<typeof schema>;
export { schema };

export interface DbHandle { db: Db; kind: "postgres" | "pglite"; close(): Promise<void> }

export async function openDb(root: string, opts: { url?: string; dataDir?: string | null } = {}): Promise<DbHandle> {
  const migrationsFolder = path.join(root, "server/db/migrations");
  const url = opts.url ?? process.env.DATABASE_URL;
  let handle: DbHandle;
  if (url) {
    const { default: pg } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new pg.Pool({ connectionString: url, max: 8, ssl: process.env.PGSSL === "1" ? { rejectUnauthorized: false } : undefined });
    pool.on("error", (e) => console.error("[db] idle client error:", e.message));
    const db = drizzle(pool, { schema });
    await migrate(db, { migrationsFolder });
    handle = { db, kind: "postgres", close: () => pool.end() };
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const dir = opts.dataDir === null ? undefined : opts.dataDir ?? process.env.DATA_DIR ?? path.join(root, "data", "pg");
    if (dir) mkdirSync(dir, { recursive: true });
    const client = new PGlite(dir);
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder });
    handle = { db: db as unknown as Db, kind: "pglite", close: () => client.close() };
  }
  await handle.db.insert(schema.miniGames)
    .values(Object.values(GAMES).map((g) => ({ id: g.id, name: g.name })))
    .onConflictDoUpdate({ target: schema.miniGames.id, set: { name: sql`excluded.name` } });
  return handle;
}
