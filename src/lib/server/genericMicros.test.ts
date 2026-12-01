import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db, runMigrations } from '#lib/db';
import { genericFoodMicros } from '#lib/db/schema';
import { eq } from 'drizzle-orm';
import { withEstimatedMicros } from './nutrition';

describe('shared generic food micro estimates', () => {
	beforeAll(() => {
		runMigrations();
		db.delete(genericFoodMicros).where(eq(genericFoodMicros.genericFoodId, 'test-egg')).run();
		db.insert(genericFoodMicros).values({
			genericFoodId: 'test-egg',
			microsJson: JSON.stringify({ calciumMg: 50, vitaminDIu: 80 }),
			model: 'gemini-flash-lite-latest',
			updatedAt: 123
		}).run();
	});
	afterAll(() => db.delete(genericFoodMicros).where(eq(genericFoodMicros.genericFoodId, 'test-egg')).run());

	it('fills missing micros from the estimate while seed values win', () => {
		const [egg, apple] = withEstimatedMicros([
			{ id: 'test-egg', micros: { calciumMg: 56 } },
			{ id: 'test-apple', micros: { vitaminCMg: 4.6 } }
		]);
		expect(egg.micros).toEqual({ calciumMg: 56, vitaminDIu: 80 });
		expect(egg.microsEstimate).toEqual({ model: 'gemini-flash-lite-latest', updatedAt: 123 });
		expect(apple).toEqual({ id: 'test-apple', micros: { vitaminCMg: 4.6 }, microsEstimate: null });
	});
});
