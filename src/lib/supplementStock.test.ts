import { describe, expect, it } from 'vitest';
import {
	deductSupplementStock,
	recalculateSupplementStock,
	restoreSupplementStock,
	stockDaysLeft
} from './supplementStock';

describe('supplement stock arithmetic', () => {
	it('deducts the logged amount and clamps at zero', () => {
		expect(deductSupplementStock(50, 1)).toEqual({ stockQuantity: 49, stockDeducted: 1 });
		expect(deductSupplementStock(2, 5)).toEqual({ stockQuantity: 0, stockDeducted: 2 });
		expect(deductSupplementStock(null, 1)).toEqual({ stockQuantity: null, stockDeducted: null });
	});

	it('recalculates an edited log without losing stock at the zero boundary', () => {
		const increased = recalculateSupplementStock(49, 1, 1, 100);
		expect(increased).toEqual({ stockQuantity: 0, stockDeducted: 50 });

		const reducedAgain = recalculateSupplementStock(
			increased.stockQuantity,
			100,
			increased.stockDeducted,
			1
		);
		expect(reducedAgain).toEqual({ stockQuantity: 49, stockDeducted: 1 });
	});

	it('restores only the quantity that was actually deducted', () => {
		expect(restoreSupplementStock(0, 5, 2)).toBe(2);
		expect(restoreSupplementStock(49, 1, 1)).toBe(50);
		expect(restoreSupplementStock(null, 1, null)).toBeNull();
	});

	it('never restores phantom stock if no stock was originally deducted (BUG-008)', () => {
		// BUG-008: Never restore phantom stock if no stock was originally deducted
		expect(restoreSupplementStock(20, 5, null)).toBe(20);
		expect(recalculateSupplementStock(20, 5, null, 2)).toEqual({
			stockQuantity: 18,
			stockDeducted: 2
		});
	});
});

describe('stockDaysLeft', () => {
	it('spreads the scheduled doses over the week', () => {
		expect(stockDaysLeft(30, 1, [{ days: '[0,1,2,3,4,5,6]' }])).toBe(30);
		expect(stockDaysLeft(30, 2, [{ days: '[0,1,2,3,4,5,6]' }, { days: '[1,3,5]' }])).toBe(10);
		expect(stockDaysLeft(-3, 1, [{ days: '[1]' }])).toBe(0);
	});

	it('cannot estimate without stock tracking, an amount or a valid schedule', () => {
		expect(stockDaysLeft(null, 1, [{ days: '[1]' }])).toBeNull();
		expect(stockDaysLeft(10, 0, [{ days: '[1]' }])).toBeNull();
		expect(stockDaysLeft(10, 1, [])).toBeNull();
		expect(stockDaysLeft(10, 1, [{ days: 'oops' }, { days: '[]' }])).toBeNull();
	});
});
