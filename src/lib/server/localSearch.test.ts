import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db, runMigrations } from '#lib/db';
import { barcodeCache, meals, mealComponents, users } from '#lib/db/schema';
import { inArray } from 'drizzle-orm';
import { searchLocalCache } from './nutrition';
import { cleanupBarcodeCache } from './cleanup';

const userIds = ['search-me', 'search-friend'];
const barcodes = ['9990000000001', '9990000000002', '9990000000003', '9990000000004'];
const old = Date.now() - 365 * 24 * 60 * 60 * 1000;

describe('local product search', () => {
	beforeAll(() => {
		runMigrations();
		db.delete(users).where(inArray(users.id, userIds)).run();
		db.delete(barcodeCache).where(inArray(barcodeCache.barcode, barcodes)).run();
		const now = Date.now();
		for (const id of userIds) db.insert(users).values({ id, username: id, passwordHash: 'x', createdAt: now, updatedAt: now }).run();
		const product = (barcode: string, name: string, lastSeenAt: number) =>
			db.insert(barcodeCache).values({ barcode, name, kcalPer100: 100, lastSeenAt }).run();
		product(barcodes[0], 'Zzplátano exact', now); // exact-ish name, never logged, seen most recently
		product(barcodes[1], 'Zzplátano logged by friend', old);
		product(barcodes[2], 'Zzplátano logged by me', old);
		product(barcodes[3], 'Zzplátano unused and stale', old);
		const log = (user: string, barcode: string, n: number) => {
			const mealId = `search-meal-${user}-${barcode}`;
			db.insert(meals).values({ id: mealId, userId: user, name: 'Lunch', date: '2026-11-01', time: '12:00', createdAt: now, updatedAt: now }).run();
			for (let i = 0; i < n; i++) db.insert(mealComponents).values({ id: `${mealId}-${i}`, mealId, productBarcode: barcode, displayName: 'x', amount: 1, unit: 'g' }).run();
		};
		log('search-friend', barcodes[1], 3);
		log('search-me', barcodes[2], 1);
	});
	afterAll(() => {
		db.delete(users).where(inArray(users.id, userIds)).run();
		db.delete(barcodeCache).where(inArray(barcodeCache.barcode, barcodes)).run();
	});

	it('ignores accents and case, and puts logged products first, mine before more-used ones', () => {
		const results = searchLocalCache('ZZPLATANO', 10, 'search-me');
		expect(results.map((p) => p.barcode)).toEqual([barcodes[2], barcodes[1], barcodes[0], barcodes[3]]);
		expect(results.map((p) => p.used)).toEqual([true, true, false, false]);
	});

	it('cleanup keeps stale products that someone logged', () => {
		cleanupBarcodeCache();
		const left = db.select({ barcode: barcodeCache.barcode }).from(barcodeCache).where(inArray(barcodeCache.barcode, barcodes)).all().map((r) => r.barcode);
		expect(left.sort()).toEqual([barcodes[0], barcodes[1], barcodes[2]]);
	});
});
