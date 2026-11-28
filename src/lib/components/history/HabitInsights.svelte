<script lang="ts">
	// Mood patterns for a month or a year; nothing is shown until a relationship has enough shared days.
	import { t, history_insight } from '#lib/i18n.svelte';
	import { userSettings } from '#lib/userSettings.svelte';
	import { tsToDateKey } from '#lib/dates';
	import { dailyTotals, moodInsights, type Habit } from '#lib/historyInsights';
	import type { PeriodRange } from '#lib/historyRange';
	import type { HistoryData } from './historyData';

	let { data, range }: { data: HistoryData; range: PeriodRange } = $props();

	const LABELS: Record<Habit, () => string> = {
		caffeine: () => t.caffeine_title,
		meditation: () => t.meditation_title,
		water: () => t.water_title,
		protein: () => t.nutrition_protein
	};

	const insights = $derived.by(() => {
		if (!userSettings.moodTrackerEnabled) return [];
		const totals = (rows: { value: number; date?: string; loggedAt?: number }[]) => dailyTotals(rows, range.fromKey, range.toKey, tsToDateKey);
		const habits: Partial<Record<Habit, Map<string, number>>> = {
			protein: totals(data.mealDays.map((d) => ({ value: d.protein, date: d.date })))
		};
		if (userSettings.caffeineTrackerEnabled) habits.caffeine = totals(data.caffeine.map((l) => ({ value: l.caffeineMg, loggedAt: l.loggedAt })));
		if (userSettings.meditationTrackerEnabled) habits.meditation = totals(data.meditation.map((l) => ({ value: l.durationSeconds / 60, loggedAt: l.loggedAt })));
		if (userSettings.waterTrackerEnabled) habits.water = totals(data.water.map((l) => ({ value: l.amountMl, loggedAt: l.loggedAt })));
		return moodInsights(totals(data.mood.map((m) => ({ value: m.mood, date: m.date }))), habits);
	});
</script>

{#if insights.length > 0}
	<section class="history-section" data-habit-insights>
		<h2 class="history-section-header history-section-title">{t.history_insights_title}</h2>
		<div class="history-section-content space-y-2">
			{#each insights as insight (insight.habit)}
				<p class="text-sm" style="color: var(--color-on-surface)">{history_insight(LABELS[insight.habit](), insight.r, insight.days)}</p>
			{/each}
			<p class="meta">{t.history_insights_note}</p>
		</div>
	</section>
{/if}
