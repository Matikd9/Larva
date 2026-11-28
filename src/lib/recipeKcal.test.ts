import { describe, expect, it } from 'vitest';
import { recipeKcalPerServing } from './recipeKcal';

describe('recipeKcalPerServing', () => {
	it('sums grams and pieces, ignores skipped components and divides by servings', () => {
		expect(recipeKcalPerServing([
			{ unit: 'g', amount: 200, gramsPerPiece: null, kcalPer100: 350 },
			{ unit: 'piece', amount: 2, gramsPerPiece: 60, kcalPer100: 150 },
			{ unit: 'g', amount: 500, gramsPerPiece: null, kcalPer100: 900, skipped: true }
		], 2)).toBe(440);
	});

	it('returns null without usable components or servings', () => {
		expect(recipeKcalPerServing([], 2)).toBeNull();
		expect(recipeKcalPerServing([{ unit: 'g', amount: 100, gramsPerPiece: null, kcalPer100: 100, skipped: true }], 2)).toBeNull();
		expect(recipeKcalPerServing([{ unit: 'g', amount: 100, gramsPerPiece: null, kcalPer100: 100 }], 0)).toBeNull();
	});
});
