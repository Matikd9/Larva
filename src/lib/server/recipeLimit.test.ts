import { describe, expect, it } from 'vitest';
import { parseRecipeLimit } from './recipeLimit';

describe('parseRecipeLimit', () => {
	it('uses a positive integer and falls back to 50 otherwise', () => {
		expect(parseRecipeLimit('120')).toBe(120);
		expect(parseRecipeLimit(undefined)).toBe(50);
		for (const bad of ['', '0', '-5', '2.5', 'many']) expect(parseRecipeLimit(bad)).toBe(50);
	});
});
