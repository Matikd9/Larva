import { describe, expect, it } from 'vitest';
import { productScore } from './productScore';

describe('productScore', () => {
	it('needs a Nutri-Score or NOVA group', () => {
		expect(productScore({ additives: ['en:e330'], sugarPer100: 50 })).toBeNull();
	});

	it('scores a plain, minimally processed food as good', () => {
		expect(productScore({ nutriscoreGrade: 'a', novaGroup: 1, additives: [] })).toEqual({
			score: 100, rating: 'good', reasons: [{ kind: 'nutriscore', grade: 'A' }, { kind: 'nova', group: 1 }]
		});
	});

	it('penalises ultra-processing, additives and additives of concern', () => {
		const result = productScore({ nutriscoreGrade: 'c', novaGroup: 4, additives: ['en:e250', 'en:e330', 'en:e330', 'en:e150d'] });
		// 100 - 25 (C) - 25 (NOVA 4) - 9 (3 unique additives) - 10 (E250)
		expect(result?.score).toBe(31);
		expect(result?.rating).toBe('poor');
		expect(result?.reasons).toContainEqual({ kind: 'concern', codes: ['E250'] });
	});

	it('uses high sugar, salt and saturated fat only without a Nutri-Score', () => {
		const result = productScore({ novaGroup: 3, sugarPer100: 30, saltPer100: 0.2, saturatedFatPer100: 6 });
		expect(result?.score).toBe(60);
		expect(result?.reasons.filter((r) => r.kind === 'high')).toEqual([{ kind: 'high', nutrient: 'sugar' }, { kind: 'high', nutrient: 'saturatedFat' }]);
	});
});
