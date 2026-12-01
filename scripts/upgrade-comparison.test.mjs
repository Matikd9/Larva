import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import Database from 'better-sqlite3';
import { snapshotUpgradeData } from './docker-fixtures.mjs';
import { expectedUpgrade, compareUpgradeData, keptColumns } from './upgrade-comparison.mjs';

const sql = 'ALTER TABLE user_invites ADD token_value text;';
const migration = { sql: [sql], folderMillis: 2, hash: createHash('sha256').update(sql).digest('hex') };

async function fixture(run) {
	const directory = mkdtempSync(join(tmpdir(), 'groly-upgrade-comparison-'));
	const path = join(directory, 'groly.db');
	const uploads = join(directory, 'uploads');
	mkdirSync(uploads);
	writeFileSync(join(uploads, 'recipe.png'), 'original-image');
	const db = new Database(path);
	try {
		db.exec(`
			CREATE TABLE __drizzle_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, hash TEXT NOT NULL, created_at INTEGER);
			INSERT INTO __drizzle_migrations(hash,created_at) VALUES ('baseline',1);
			CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT NOT NULL);
			INSERT INTO users VALUES ('a','Alice'),('b','Bob');
			CREATE TABLE user_invites (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), token_hash TEXT NOT NULL);
			INSERT INTO user_invites VALUES ('invite-a','a','hashed-a'),('invite-b','b','hashed-b');
		`);
		const snapshot = columns => snapshotUpgradeData(columns, path, uploads);
		const before = await snapshot();
		const columns = Object.fromEntries(Object.entries(before.tables).map(([name, table]) => [name, table.columns.map(column => column.name)]));
		const expected = expectedUpgrade(before, [migration]);
		db.exec(sql);
		db.prepare('INSERT INTO __drizzle_migrations(hash,created_at) VALUES (?,?)').run(migration.hash, migration.folderMillis);
		await run({ db, before, columns, expected, snapshot, uploads });
	} finally { db.close(); rmSync(directory, { recursive: true, force: true }); }
}

test('accepts precisely the nullable column migration while preserving legacy invite rows', () => fixture(async ({ before, columns, expected, snapshot }) => {
	const after = await snapshot(columns);
	compareUpgradeData(before, after, 'Upgrade', expected);
	assert.equal(after.tables.user_invites.count, 2);
	assert.equal(after.tables.user_invites.addedColumnsAreNull, true);
	assert.throws(() => compareUpgradeData(before, after, 'Strict restore'), /changed/);
	compareUpgradeData(before, before, 'Restore');
	compareUpgradeData(after, await snapshot(), 'Restart');
}));

for (const [name, mutation, message] of [
	['changed data', "UPDATE users SET name='Changed' WHERE id='a'", /existing data changed in users/],
	['lost rows', "DELETE FROM user_invites WHERE id='invite-a'", /row count changed/],
	['swapped relationships', "UPDATE user_invites SET user_id=CASE user_id WHEN 'a' THEN 'b' ELSE 'a' END", /existing data changed in user_invites/],
	['unexpected schema', 'ALTER TABLE users ADD unexpected TEXT', /unexpected schema/],
	['unexpected new data', "UPDATE user_invites SET token_value='unexpected'", /new nullable columns contain unexpected data/],
	['changed migration history', "UPDATE __drizzle_migrations SET hash='tampered' WHERE id=1", /existing migration history changed/],
	['missing migration', 'DELETE FROM __drizzle_migrations WHERE id=2', /missing or unexpected migration records/],
	['extra migration', "INSERT INTO __drizzle_migrations(hash,created_at) VALUES ('extra',3)", /missing or unexpected migration records/]
]) {
	test(`rejects ${name} during upgrade`, () => fixture(async ({ db, before, columns, expected, snapshot }) => {
		db.exec(mutation);
		const after = await snapshot(columns);
		assert.throws(() => compareUpgradeData(before, after, 'Upgrade', expected), message);
	}));
}

test('rejects changed images and foreign-key violations', () => fixture(async ({ db, before, columns, expected, snapshot, uploads }) => {
	writeFileSync(join(uploads, 'recipe.png'), 'changed-image');
	const imageChanged = await snapshot(columns);
	assert.throws(() => compareUpgradeData(before, imageChanged, 'Upgrade', expected), /uploaded image checksums changed/);
	db.pragma('foreign_keys = OFF'); // Deliberately corrupt the isolated fixture to exercise detection.
	db.exec("UPDATE user_invites SET user_id='missing' WHERE id='invite-a'");
	const brokenRelation = await snapshot(columns);
	assert.throws(() => compareUpgradeData(before, brokenRelation, 'Upgrade', expected), /new foreign key violations/);
}));

test('allows dropping only the retired shopping-list tables', () => fixture(async ({ db, uploads }) => {
	db.exec("CREATE TABLE lists (id TEXT PRIMARY KEY); INSERT INTO lists VALUES ('l1'); CREATE TABLE keep_me (id TEXT)");
	const legacy = await snapshotUpgradeData({}, db.name, uploads);
	const drop = sql => [{ ...migration, sql: [sql], folderMillis: 3 }];
	const expected = expectedUpgrade(legacy, drop('DROP TABLE lists'));
	assert.deepEqual(expected.dropped, ['lists']);
	db.exec('DROP TABLE lists');
	db.prepare('INSERT INTO __drizzle_migrations(hash,created_at) VALUES (?,?)').run(migration.hash, 3);
	const columns = Object.fromEntries(Object.entries(legacy.tables).map(([name, table]) => [name, table.columns.map(column => column.name)]));
	compareUpgradeData(legacy, await snapshotUpgradeData(columns, db.name, uploads), 'Upgrade', expected);
	assert.throws(() => expectedUpgrade(legacy, drop('DROP TABLE keep_me')), /contract: keep_me/);
}));

test('allows dropping only contracted columns and still checks the data that remains', () => fixture(async ({ db, uploads }) => {
	db.exec("CREATE TABLE supplements (id TEXT PRIMARY KEY, name TEXT NOT NULL, reminder_time TEXT, unit TEXT); INSERT INTO supplements VALUES ('s1', 'D3', NULL, 'cap')");
	const legacy = await snapshotUpgradeData({}, db.name, uploads);
	const drop = sql => [{ ...migration, sql: [sql], folderMillis: 3 }];
	const expected = expectedUpgrade(legacy, drop('ALTER TABLE supplements DROP COLUMN reminder_time'));
	assert.deepEqual(expected.droppedColumns, { supplements: ['reminder_time'] });
	const kept = keptColumns(legacy, expected);
	assert.deepEqual(kept.supplements, ['id', 'name', 'unit']);
	const before = await snapshotUpgradeData(kept, db.name, uploads);
	db.exec('ALTER TABLE supplements DROP COLUMN reminder_time');
	db.prepare('INSERT INTO __drizzle_migrations(hash,created_at) VALUES (?,?)').run(migration.hash, 3);
	compareUpgradeData(before, await snapshotUpgradeData(kept, db.name, uploads), 'Upgrade', expected);
	db.exec("UPDATE supplements SET name = 'Changed'");
	const changed = await snapshotUpgradeData(kept, db.name, uploads);
	assert.throws(() => compareUpgradeData(before, changed, 'Upgrade', expected), /existing data changed in supplements/);
	assert.throws(() => expectedUpgrade(legacy, drop('ALTER TABLE supplements DROP COLUMN unit')), /removed columns require an explicit upgrade contract: unit/);
}));

test('lets an upgrade rewrite seeded reference tables but still checks their schema', () => fixture(async ({ db, before, columns, expected, snapshot }) => {
	db.exec("UPDATE users SET name = 'Re-seeded'");
	const after = await snapshot(columns);
	assert.throws(() => compareUpgradeData(before, after, 'Upgrade', expected), /existing data changed in users/);
	compareUpgradeData(before, after, 'Upgrade', expected, ['users']);
	db.exec('ALTER TABLE users ADD extra TEXT');
	const changedSchema = await snapshot(columns);
	assert.throws(() => compareUpgradeData(before, changedSchema, 'Upgrade', expected, ['users']), /unexpected schema in users/);
}));

test('expects the columns that startup patches add when no migration did', () => fixture(async ({ before }) => {
	const expected = expectedUpgrade(before, [migration], undefined, undefined, undefined, [['users', 'nickname text'], ['users', 'name text'], ['missing_table', 'x text']]);
	assert.deepEqual(expected.tables.users.columns.map(column => column.name), ['id', 'name', 'nickname']);
	assert.equal('missing_table' in expected.tables, false);
}));

test('lets startup convert rows of listed tables but not lose them', () => fixture(async ({ db, before, columns, expected, snapshot }) => {
	db.exec("UPDATE user_invites SET token_hash = token_hash || '-converted'");
	const converted = await snapshot(columns);
	assert.throws(() => compareUpgradeData(before, converted, 'Upgrade', expected), /existing data changed in user_invites/);
	compareUpgradeData(before, converted, 'Upgrade', expected, [], ['user_invites']);
	db.exec("DELETE FROM user_invites WHERE id = 'invite-a'");
	const lost = await snapshot(columns);
	assert.throws(() => compareUpgradeData(before, lost, 'Upgrade', expected, [], ['user_invites']), /row count changed in user_invites/);
}));

test('allows only listed new tables, and only while they are empty', () => fixture(async ({ db, before }) => {
	const create = 'CREATE TABLE shared_cache (id TEXT PRIMARY KEY)';
	const added = { sql: [create], folderMillis: 3, hash: createHash('sha256').update(create).digest('hex') };
	assert.throws(() => expectedUpgrade(before, [migration, added]), /contract: shared_cache/);
	const expected = expectedUpgrade(before, [migration, added], undefined, undefined, ['shared_cache']);
	const kept = keptColumns(before, expected);
	db.exec(create);
	db.prepare('INSERT INTO __drizzle_migrations(hash,created_at) VALUES (?,?)').run(added.hash, added.folderMillis);
	const after = await snapshotUpgradeData(kept, db.name, join(db.name, '..', 'uploads'));
	compareUpgradeData(before, after, 'Upgrade', expected);
	db.exec("INSERT INTO shared_cache VALUES ('x')");
	const withData = await snapshotUpgradeData(kept, db.name, join(db.name, '..', 'uploads'));
	assert.throws(() => compareUpgradeData(before, withData, 'Upgrade', expected), /new table shared_cache contains unexpected data/);
}));

test('requires an explicit contract for destructive or non-null schema changes', () => fixture(async ({ before }) => {
	for (const sql of ['ALTER TABLE users DROP COLUMN name', 'ALTER TABLE users ADD value INTEGER NOT NULL DEFAULT 1', 'CREATE TABLE unexpected(id TEXT)']) {
		assert.throws(() => expectedUpgrade(before, [{ ...migration, sql: [sql] }]), /contract/);
	}
}));
