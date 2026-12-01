import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db, runMigrations } from '#lib/db';
import { productAiReviews, users } from '#lib/db/schema';
import { eq } from 'drizzle-orm';
import type { ProductData } from './nutrition';
import { parseReview, saveReview, storedReview } from './productReview';

const product: ProductData = {
	barcode: '9990000000099', name: 'Sliced bread', brand: null, imageUrl: null, servingSize: null, servingQuantity: null,
	nutriscoreGrade: 'c', novaGroup: 4, kcalPer100: 260, proteinPer100: 9, fatPer100: 4, carbsPer100: 46,
	sugarPer100: 5, fiberPer100: 3, saltPer100: 1.1, ingredientsText: 'wheat flour, water, sugar, E282', additives: ['en:e282']
};

describe('product AI reviews', () => {
	beforeAll(() => {
		runMigrations();
		db.delete(users).where(eq(users.id, 'review-user')).run();
		db.insert(users).values({ id: 'review-user', username: 'review-user', passwordHash: 'x', createdAt: 0, updatedAt: 0 }).run();
	});
	afterAll(() => {
		db.delete(productAiReviews).where(eq(productAiReviews.barcode, product.barcode)).run();
		db.delete(users).where(eq(users.id, 'review-user')).run();
	});

	it('accepts valid JSON, clamps the score and rejects unusable answers', () => {
		expect(parseReview('```json\n{"score": 140, "verdict": "moderate", "summary": " Ok. ", "pros": ["fibre", 3], "cons": []}\n```'))
			.toEqual({ score: 100, verdict: 'moderate', summary: 'Ok.', pros: ['fibre'], cons: [] });
		expect(parseReview('{"score": 50, "verdict": "great"}')).toBeNull();
		expect(parseReview('not json')).toBeNull();
	});

	it('is shared once saved and marked outdated when the ingredients change', () => {
		const review = { score: 45, verdict: 'moderate' as const, summary: 'Ultra-processed.', pros: [], cons: ['NOVA 4'] };
		saveReview(product, review, 'gemini-flash-lite-latest', 'review-user');
		expect(storedReview(product)).toMatchObject({ review, model: 'gemini-flash-lite-latest', stale: false });
		expect(storedReview({ ...product, ingredientsText: 'wheat flour, water' })?.stale).toBe(true);
	});
});
