import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db, runMigrations } from '#lib/db';
import { meals, mealComponents, users } from '#lib/db/schema';
import { inArray } from 'drizzle-orm';
import { recentFoodIds } from './nutrition';

const ids = ['recent-owner', 'recent-other'];

describe('recent foods paging', () => {
	beforeAll(() => {
		runMigrations();
		db.delete(users).where(inArray(users.id, ids)).run();
		const now = Date.now();
		for (const id of ids) db.insert(users).values({ id, username: id, passwordHash: 'x', createdAt: now, updatedAt: now }).run();
		// Five days, each logging the same rice and one new food; older days come first.
		for (let day = 1; day <= 5; day++) {
			const mealId = `recent-meal-${day}`;
			db.insert(meals).values({ id: mealId, userId: 'recent-owner', name: 'Lunch', date: `2026-11-0${day}`, time: '12:00', createdAt: now, updatedAt: now }).run();
			db.insert(mealComponents).values({ id: `rice-${day}`, mealId, sortOrder: 0, genericFoodId: 'rice-cooked', displayName: 'Rice', amount: 150, unit: 'g' }).run();
			db.insert(mealComponents).values({ id: `food-${day}`, mealId, sortOrder: 1, customName: `Food ${day}`, displayName: `Food ${day}`, amount: 100, unit: 'g' }).run();
		}
		db.insert(meals).values({ id: 'recent-other-meal', userId: 'recent-other', name: 'Lunch', date: '2026-11-09', time: '12:00', createdAt: now, updatedAt: now }).run();
		db.insert(mealComponents).values({ id: 'other-food', mealId: 'recent-other-meal', displayName: 'Other', amount: 1, unit: 'g' }).run();
	});
	afterAll(() => db.delete(users).where(inArray(users.id, ids)).run());

	it('lists each food once, newest first, across pages without gaps or repeats', () => {
		const all = recentFoodIds('recent-owner', 0, 100);
		expect(all).toEqual(['food-5', 'rice-5', 'food-4', 'food-3', 'food-2', 'food-1']);
		const paged = [...recentFoodIds('recent-owner', 0, 4), ...recentFoodIds('recent-owner', 4, 4)];
		expect(paged).toEqual(all);
		expect(recentFoodIds('recent-owner', 6, 4)).toEqual([]);
	});
});
