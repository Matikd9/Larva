export type StockAdjustment = {
	stockQuantity: number | null;
	stockDeducted: number | null;
};

export function deductSupplementStock(
	stockQuantity: number | null,
	amount: number
): StockAdjustment {
	if (stockQuantity == null) return { stockQuantity: null, stockDeducted: null };
	const available = Math.max(0, stockQuantity);
	const stockDeducted = Math.min(available, amount);
	return { stockQuantity: available - stockDeducted, stockDeducted };
}

export function recalculateSupplementStock(
	stockQuantity: number | null,
	previousAmount: number,
	previousStockDeducted: number | null,
	newAmount: number
): StockAdjustment {
	if (stockQuantity == null) return { stockQuantity: null, stockDeducted: null };
	const restored =
		Math.max(0, stockQuantity) +
		(previousStockDeducted != null ? Math.max(0, previousStockDeducted) : 0);
	return deductSupplementStock(restored, newAmount);
}

export function restoreSupplementStock(
	stockQuantity: number | null,
	amount: number,
	stockDeducted: number | null
): number | null {
	if (stockQuantity == null) return null;
	return Math.max(0, stockQuantity) + (stockDeducted != null ? Math.max(0, stockDeducted) : 0);
}

export const LOW_STOCK_DAYS = 7;

/**
 * Whole days the stock lasts when each scheduled reminder takes the default amount;
 * null without stock tracking, a positive amount or an active schedule.
 */
export function stockDaysLeft(stockQuantity: number | null, amountPerDose: number, schedules: { days: string }[]): number | null {
	if (stockQuantity == null || !(amountPerDose > 0)) return null;
	let dosesPerWeek = 0;
	for (const schedule of schedules) {
		try {
			const days: unknown = JSON.parse(schedule.days);
			if (Array.isArray(days)) dosesPerWeek += new Set(days).size;
		} catch { /* ignore malformed schedules */ }
	}
	if (dosesPerWeek === 0) return null;
	return Math.floor(Math.max(0, stockQuantity) / (amountPerDose * dosesPerWeek / 7));
}
