import { describe, expect, it } from 'vitest';
import { dailyTotals, moodInsights, pearson, MIN_PAIRED_DAYS } from './historyInsights';

const days = (n: number) => Array.from({ length: n }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
const series = (keys: string[], value: (i: number) => number) => new Map(keys.map((k, i) => [k, value(i)]));

describe('pearson', () => {
	it('measures linear relationships and refuses constant series', () => {
		expect(pearson([1, 2, 3], [2, 4, 6])).toBeCloseTo(1);
		expect(pearson([1, 2, 3], [3, 2, 1])).toBeCloseTo(-1);
		expect(pearson([1, 1, 1], [1, 2, 3])).toBeNull();
	});
});

describe('moodInsights', () => {
	const keys = days(20);
	const mood = series(keys, (i) => 1 + (i % 5));

	it('reports strong relationships on enough shared days, strongest first', () => {
		const insights = moodInsights(mood, {
			meditation: series(keys, (i) => (1 + (i % 5)) * 5),
			caffeine: series(keys, (i) => 500 - (1 + (i % 5)) * 40 + (i % 3) * 30),
			water: series(keys, (i) => [2000, 1500, 2500, 1800, 2200][i % 5] + (i % 2) * 400)
		});
		expect(insights.map((x) => x.habit)).toEqual(['meditation', 'caffeine']);
		expect(insights[0]).toMatchObject({ days: 20 });
		expect(insights[0].r).toBeCloseTo(1);
		expect(insights[1].r).toBeLessThan(-0.3);
	});

	it('pairs only days with entries on both sides and needs the minimum', () => {
		const sparse = series(keys.slice(0, MIN_PAIRED_DAYS - 1), (i) => (1 + (i % 5)) * 5);
		expect(moodInsights(mood, { meditation: sparse })).toEqual([]);
		const noMood = new Map([...mood].slice(0, 5));
		expect(moodInsights(noMood, { meditation: series(keys, (i) => i) })).toEqual([]);
	});
});

describe('dailyTotals', () => {
	it('sums per day inside the range, by date key or timestamp', () => {
		const toKey = (ts: number) => new Date(ts).toISOString().slice(0, 10);
		const totals = dailyTotals([
			{ value: 100, loggedAt: Date.UTC(2026, 10, 2, 8) },
			{ value: 50, loggedAt: Date.UTC(2026, 10, 2, 20) },
			{ value: 3, date: '2026-11-03' },
			{ value: 9, date: '2026-12-01' }
		], '2026-11-01', '2026-11-30', toKey);
		expect([...totals]).toEqual([['2026-11-02', 150], ['2026-11-03', 3]]);
	});
});
