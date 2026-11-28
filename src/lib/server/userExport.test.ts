import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { db, runMigrations } from '#lib/db';
import { meals, mealComponents, users } from '#lib/db/schema';
import { inArray } from 'drizzle-orm';
import { buildUserExport, rowsToCsv } from './userExport';

const ids = ['export-owner', 'export-other'];

describe('user data export', () => {
	beforeAll(() => {
		runMigrations();
		db.delete(users).where(inArray(users.id, ids)).run();
		const now = Date.now();
		for (const id of ids) {
			db.insert(users).values({ id, username: id, passwordHash: 'SECRET-HASH', createdAt: now, updatedAt: now }).run();
			db.insert(meals).values({ id: `${id}-meal`, userId: id, name: `=Meal of ${id}, "lunch"`, date: '2026-11-28', time: '12:00', createdAt: now, updatedAt: now }).run();
			db.insert(mealComponents).values({ id: `${id}-comp`, mealId: `${id}-meal`, displayName: `Rice ${id}`, amount: 150, unit: 'g', kcal: 195 }).run();
		}
	});
	afterAll(() => db.delete(users).where(inArray(users.id, ids)).run());

	it('contains only the requesting user\'s rows, with child rows, and no account secrets', () => {
		const files = unzipSync(buildUserExport('export-owner'));
		expect(Object.keys(files)).toEqual(expect.arrayContaining(['meals.csv', 'meal-components.csv', 'recipes.csv', 'mood-logs.csv', 'meal-plan.csv']));
		const all = Object.values(files).map((f) => strFromU8(f)).join('\n');
		expect(all).toContain('Rice export-owner');
		expect(all).not.toContain('export-other');
		expect(all).not.toMatch(/SECRET-HASH|password_hash|user_id/);
		expect(strFromU8(files['meals.csv'])).toContain('"\'=Meal of export-owner, ""lunch"""');
	});

	it('writes a header and empty cells for null values', () => {
		expect(rowsToCsv(['id', 'user_id', 'note', 'amount'], [{ id: 'a', user_id: 'u', note: null, amount: 2.5 }])).toBe('\uFEFFid,note,amount\na,,2.5\n');
	});
});
