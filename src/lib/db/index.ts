import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from './schema';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';

const DB_PATH = process.env.DATABASE_URL ?? './data/groly.db';

// Verzeichnis anlegen falls nicht vorhanden
const dir = dirname(DB_PATH);
if (!existsSync(dir)) {
	mkdirSync(dir, { recursive: true });
}

const sqlite = new Database(DB_PATH);
sqlite.pragma('foreign_keys = ON');

/** Lower case without accents, so "platano" matches "Plátano" (SQLite's lower() only handles ASCII). */
export function foldText(value: string): string {
	return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}
sqlite.function('fold', { deterministic: true }, (value: unknown) => (typeof value === 'string' ? foldText(value) : value));

export const db = drizzle(sqlite, { schema });
export { sqlite };

export function runMigrations() {
	migrate(db, { migrationsFolder: './src/lib/db/migrations' });
}
