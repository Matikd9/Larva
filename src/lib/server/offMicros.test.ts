import { beforeAll, describe, expect, it } from 'vitest';
import { db, runMigrations } from '#lib/db';
import { appMeta, barcodeCache } from '#lib/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { recomputeCachedOffMicros } from './nutrition';

describe('recomputeCachedOffMicros', () => {
	beforeAll(() => runMigrations());

	it('rebuilds micros from stored nutriments once, leaving manual corrections alone', () => {
		const barcodes = ['offmicros-auto', 'offmicros-edited'];
		db.delete(barcodeCache).where(inArray(barcodeCache.barcode, barcodes)).run();
		db.delete(appMeta).where(eq(appMeta.key, 'off_micros_version')).run();
		const base = { kcalPer100: 100, lastSeenAt: Date.now(), microsJson: JSON.stringify({ calciumMg: 0.4 }), nutrimentsJson: JSON.stringify({ calcium_100g: 0.375, calcium_unit: 'mg', zinc_100g: 0.0025 }) };
		db.insert(barcodeCache).values([
			{ ...base, barcode: barcodes[0], name: 'Auto' },
			{ ...base, barcode: barcodes[1], name: 'Edited', userEditedAt: Date.now() }
		]).run();

		expect(recomputeCachedOffMicros()).toBeGreaterThanOrEqual(1);
		const micros = (barcode: string) => JSON.parse(db.select().from(barcodeCache).where(eq(barcodeCache.barcode, barcode)).get()!.microsJson!);
		expect(micros(barcodes[0])).toMatchObject({ calciumMg: 375, zincMg: 2.5 });
		expect(micros(barcodes[1])).toEqual({ calciumMg: 0.4 });
		expect(recomputeCachedOffMicros()).toBe(0);

		db.delete(barcodeCache).where(inArray(barcodeCache.barcode, barcodes)).run();
	});
});
