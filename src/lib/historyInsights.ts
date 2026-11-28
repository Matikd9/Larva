// Relationships between mood and other habits, day by day. Only days with entries in both series count:
// a day without a record is unknown, never zero.
export const MIN_PAIRED_DAYS = 14;
export const MIN_STRENGTH = 0.3;

export type Habit = 'caffeine' | 'meditation' | 'water' | 'protein';
export type Insight = { habit: Habit; r: number; days: number };

/** Sum per date key within [fromKey, toKey]; entries carry either a date key or a timestamp. */
export function dailyTotals(
	rows: { value: number; date?: string; loggedAt?: number }[],
	fromKey: string,
	toKey: string,
	toDateKey: (ts: number) => string
): Map<string, number> {
	const totals = new Map<string, number>();
	for (const row of rows) {
		const key = row.date ?? toDateKey(row.loggedAt ?? 0);
		if (key >= fromKey && key <= toKey) totals.set(key, (totals.get(key) ?? 0) + row.value);
	}
	return totals;
}

/** Pearson correlation; null when either side does not vary. */
export function pearson(xs: number[], ys: number[]): number | null {
	const n = xs.length;
	if (n < 2 || ys.length !== n) return null;
	const mx = xs.reduce((s, v) => s + v, 0) / n;
	const my = ys.reduce((s, v) => s + v, 0) / n;
	let sxy = 0, sxx = 0, syy = 0;
	for (let i = 0; i < n; i++) {
		sxy += (xs[i] - mx) * (ys[i] - my);
		sxx += (xs[i] - mx) ** 2;
		syy += (ys[i] - my) ** 2;
	}
	return sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy);
}

/** Habits whose daily amount moves with mood on at least MIN_PAIRED_DAYS shared days, strongest first. */
export function moodInsights(mood: Map<string, number>, habits: Partial<Record<Habit, Map<string, number>>>): Insight[] {
	const insights: Insight[] = [];
	for (const [habit, series] of Object.entries(habits) as [Habit, Map<string, number>][]) {
		const days = [...series.keys()].filter((day) => mood.has(day));
		if (days.length < MIN_PAIRED_DAYS) continue;
		const r = pearson(days.map((d) => series.get(d)!), days.map((d) => mood.get(d)!));
		if (r != null && Math.abs(r) >= MIN_STRENGTH) insights.push({ habit, r, days: days.length });
	}
	return insights.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
}
