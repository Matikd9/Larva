import { createHash } from 'crypto';
import { db } from '#lib/db';
import { productAiReviews } from '#lib/db/schema';
import { eq } from 'drizzle-orm';
import type { ProductData } from './nutrition';

export type ProductReview = {
	score: number;
	verdict: 'healthy' | 'moderate' | 'unhealthy';
	summary: string;
	pros: string[];
	cons: string[];
};
export type StoredReview = { review: ProductReview; model: string; createdAt: number; stale: boolean };

export const REVIEW_SYSTEM_INSTRUCTION = `You are a nutrition expert judging how healthy a packaged food is from its ingredient list, Nutri-Score, NOVA group, additives and nutrition facts per 100 g.
Be factual and brief, mention the ingredients or additives that matter, and give no medical advice.
Reply ONLY with JSON: {"score": integer 0-100 (100 = very healthy), "verdict": "healthy" | "moderate" | "unhealthy", "summary": one or two sentences, "pros": up to 3 short strings, "cons": up to 3 short strings}. Write in English.`;

function reviewInputs(p: ProductData) {
	return {
		name: p.name, brand: p.brand, ingredients: p.ingredientsText ?? null, nutriScore: p.nutriscoreGrade, nova: p.novaGroup,
		additives: p.additives ?? null, kcal: p.kcalPer100, protein: p.proteinPer100, fat: p.fatPer100,
		saturatedFat: p.micros?.saturatedFat ?? null, carbs: p.carbsPer100, sugar: p.sugarPer100, fiber: p.fiberPer100, salt: p.saltPer100
	};
}

/** Changes whenever the data a review is based on changes, which marks the stored review as outdated. */
export function reviewInputHash(p: ProductData): string {
	return createHash('sha256').update(JSON.stringify(reviewInputs(p))).digest('hex');
}

/** Without ingredients, Nutri-Score or NOVA the AI would only be guessing. */
export function hasReviewData(p: ProductData): boolean {
	return Boolean(p.ingredientsText) || p.nutriscoreGrade != null || p.novaGroup != null;
}

export function reviewPrompt(p: ProductData): string {
	return `Product data (per 100 g, null = unknown):\n${JSON.stringify(reviewInputs(p), null, 1)}`;
}

/** Validates the model's JSON; null when it is unusable. */
export function parseReview(text: string): ProductReview | null {
	let raw: Record<string, unknown>;
	try {
		raw = JSON.parse(text.trim().replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, ''));
	} catch {
		return null;
	}
	const score = Number(raw?.score);
	const verdict = raw?.verdict;
	if (!Number.isFinite(score) || (verdict !== 'healthy' && verdict !== 'moderate' && verdict !== 'unhealthy')) return null;
	const list = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string' && !!s.trim()).map((s) => s.trim().slice(0, 200)).slice(0, 3) : []);
	return {
		score: Math.round(Math.max(0, Math.min(100, score))),
		verdict,
		summary: typeof raw.summary === 'string' ? raw.summary.trim().slice(0, 500) : '',
		pros: list(raw.pros),
		cons: list(raw.cons)
	};
}

export function storedReview(p: ProductData): StoredReview | null {
	const row = db.select().from(productAiReviews).where(eq(productAiReviews.barcode, p.barcode)).get();
	if (!row) return null;
	const review = parseReview(row.reviewJson);
	return review ? { review, model: row.model, createdAt: row.createdAt, stale: row.inputHash !== reviewInputHash(p) } : null;
}

export function saveReview(p: ProductData, review: ProductReview, model: string, userId: string): StoredReview {
	const row = { inputHash: reviewInputHash(p), reviewJson: JSON.stringify(review), model, createdBy: userId, createdAt: Date.now() };
	db.insert(productAiReviews).values({ barcode: p.barcode, ...row })
		.onConflictDoUpdate({ target: productAiReviews.barcode, set: row }).run();
	return { review, model, createdAt: row.createdAt, stale: false };
}
