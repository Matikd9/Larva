import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { readMigrationFiles } from 'drizzle-orm/migrator';

// The only tables an upgrade may remove: the retired shopping-list feature (migration 0053, approved by the owner).
export const DROPPED_TABLES = ['lists', 'list_members', 'list_notification_prefs', 'items', 'favorites', 'category_preferences', 'item_history', 'recipe_ingredient_exclusions'];

// The only columns an upgrade may remove (migration 0054: never read, prepared for an unbuilt feature).
export const DROPPED_COLUMNS = { supplements: ['reminder_time'] };

// Columns that startup's idempotent ensure/bootstrap patches add when no migration did, in the order
// src/lib/server/startup.ts runs them (including the seed modules it calls). Keep in sync when startup gains a patch.
const MICROS_TABLES = ['meal_components', 'barcode_cache', 'generic_foods', 'nutrition_favorites', 'nutrition_meal_favorite_components', 'recipe_nutrition_components'];
export const STARTUP_COLUMNS = [
	['supplement_logs', 'note text'],
	['nutrition_meal_favorites', 'caffeine_drink_id text'],
	['barcode_cache', 'ingredients_text text'],
	['recipes', 'nutrition_mapped_servings integer'],
	['recipes', 'nutrition_ingredients_snapshot text'],
	...MICROS_TABLES.map(table => [table, 'micros_json text']),
	['nutrition_goals', 'custom_micros_json text'],
	...['name_es', 'keywords_es', 'cooking_state', 'counterpart_id'].map(column => ['generic_foods', `${column} TEXT`]),
	['supplement_catalog', 'keywords text'] // bootstrapSupplementCatalog() in supplementSeed.ts
];

// Reference data the app re-seeds at startup when its seed version changes; an upgrade may rewrite its rows.
export const SEEDED_TABLES = ['generic_foods', 'supplement_catalog', 'supplement_catalog_nutrients'];

// Tables whose rows startup converts in place: same row count, changed contents.
// sessions: hashLegacySessions() replaces raw session ids with their SHA-256 (the smoke test logs in with the old cookie).
export const CONVERTED_TABLES = ['sessions'];

// The only tables an upgrade may create; they must still be empty right after the upgrade.
// 0056: shared AI micros of generic foods. 0058: shared AI opinions on packaged products.
export const ADDED_TABLES = ['generic_food_micros', 'product_ai_reviews'];

const withoutCid = ({ cid: _cid, ...column }) => column;

/** Derive the exact additive schema changes from the shipped migration SQL. */
export function expectedUpgrade(before, migrations = readMigrationFiles({ migrationsFolder: './src/lib/db/migrations' }), droppable = DROPPED_TABLES, droppableColumns = DROPPED_COLUMNS, addable = ADDED_TABLES, startupColumns = STARTUP_COLUMNS) {
	const lastApplied = Math.max(0, ...before.migrations.map(row => Number(row.created_at)));
	const pending = migrations.filter(migration => migration.folderMillis > lastApplied);
	const schema = new Database(':memory:');
	try {
		for (const table of Object.values(before.tables)) schema.exec(table.schema);
		for (const migration of pending) for (const statement of migration.sql) schema.exec(statement);
		for (const [table, column] of startupColumns) {
			const existing = schema.prepare(`PRAGMA table_info("${table}")`).all();
			if (existing.length && !existing.some(c => c.name === column.split(' ')[0])) schema.exec(`ALTER TABLE ${table} ADD COLUMN ${column}`);
		}
		const tables = Object.fromEntries(schema.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(row => [row.name, {
			schema: row.sql,
			columns: schema.prepare(`PRAGMA table_info("${row.name.replaceAll('"', '""')}")`).all()
		}]));
		const dropped = Object.keys(before.tables).filter(name => !(name in tables));
		const added = Object.keys(tables).filter(name => !(name in before.tables));
		assert(added.every(name => addable.includes(name)), `New tables require an explicit upgrade preservation contract: ${added.join(', ')}`);
		assert(dropped.every(name => droppable.includes(name)), `Removed tables require an explicit upgrade contract: ${dropped.join(', ')}`);
		const droppedColumns = {};
		for (const [name, table] of Object.entries(tables)) {
			if (added.includes(name)) continue;
			const names = new Set(table.columns.map(column => column.name));
			const removed = before.tables[name].columns.filter(column => !names.has(column.name)).map(column => column.name);
			assert(removed.every(column => droppableColumns[name]?.includes(column)), `${name}: removed columns require an explicit upgrade contract: ${removed.join(', ')}`);
			if (removed.length) droppedColumns[name] = removed;
			// SQLite renumbers columns after DROP COLUMN, so compare them without their position id.
			const original = before.tables[name].columns.filter(column => names.has(column.name));
			assert.deepEqual(table.columns.slice(0, original.length).map(withoutCid), original.map(withoutCid), `${name}: migration changes existing columns; define its data conversion contract`);
			assert(table.columns.slice(original.length).every(column => column.notnull === 0 && column.dflt_value === null), `${name}: new columns need an explicit non-null/default data contract`);
		}
		return { tables, dropped, added, droppedColumns, pending: pending.map(migration => ({ hash: migration.hash, created_at: migration.folderMillis })) };
	} finally { schema.close(); }
}

/** Column names per table that survive the upgrade; snapshot both databases with these to compare data. */
export function keptColumns(before, expected) {
	return Object.fromEntries(Object.entries(before.tables).filter(([name]) => !expected.dropped.includes(name)).map(([name, table]) => [
		name, table.columns.map(column => column.name).filter(column => !expected.droppedColumns[name]?.includes(column))
	]));
}

/** Strict for restarts, failed startup and restore; explicit SQL-derived changes only on upgrade. */
export function compareUpgradeData(before, after, label, expected = null, seeded = SEEDED_TABLES, converted = CONVERTED_TABLES) {
	assert.equal(after.integrity, 'ok', `${label}: SQLite integrity failed`);
	const dropped = expected?.dropped ?? [];
	assert.deepEqual(after.foreignKeys, before.foreignKeys.filter(row => !dropped.includes(JSON.parse(row).table)), `${label}: new foreign key violations`);
	const added = expected?.added ?? [];
	assert.deepEqual(Object.keys(after.tables), [...Object.keys(before.tables).filter(name => !dropped.includes(name)), ...added].sort(), `${label}: table inventory changed`);
	for (const name of added) {
		assert.equal(after.tables[name].schema, expected.tables[name].schema, `${label}: unexpected schema in ${name}`);
		assert.equal(after.tables[name].count, 0, `${label}: new table ${name} contains unexpected data`);
	}
	for (const [name, original] of Object.entries(before.tables)) {
		if (dropped.includes(name)) continue;
		const actual = after.tables[name];
		if (expected && name === '__drizzle_migrations') {
			assert.equal(actual.schema, original.schema, `${label}: migration ledger schema changed`);
			assert.deepEqual(after.migrations.slice(0, before.migrations.length), before.migrations, `${label}: existing migration history changed`);
			assert.deepEqual(after.migrations.slice(before.migrations.length).map(({ hash, created_at }) => ({ hash, created_at })), expected.pending, `${label}: missing or unexpected migration records`);
			assert.equal(actual.count, before.migrations.length + expected.pending.length, `${label}: migration record count changed`);
		} else if (expected) {
			assert.equal(actual.schema, expected.tables[name].schema, `${label}: unexpected schema in ${name}`);
			assert.deepEqual(actual.columns, expected.tables[name].columns, `${label}: unexpected columns in ${name}`);
			if (seeded.includes(name)) continue;
			assert.equal(actual.count, original.count, `${label}: row count changed in ${name}`);
			if (converted.includes(name)) continue;
			// Tables that lost a column compare only the kept columns, hashed the same way before the upgrade.
			assert.equal(actual.originalColumnsSha256, expected.droppedColumns?.[name] ? original.originalColumnsSha256 : original.sha256, `${label}: existing data changed in ${name}`);
			assert.equal(actual.addedColumnsAreNull, true, `${label}: new nullable columns contain unexpected data in ${name}`);
		} else {
			assert(actual.count === original.count && actual.sha256 === original.sha256 && actual.schema === original.schema, `${label}: contents or schema changed in table ${name}`);
		}
	}
	assert.deepEqual(after.images, before.images, `${label}: uploaded image checksums changed`);
}
