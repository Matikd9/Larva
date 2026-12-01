<script lang="ts">
	import { t } from '#lib/i18n.svelte';
	import type { FavoriteSort } from '#lib/nutritionUtils';

	let { query = $bindable(''), sort = $bindable<FavoriteSort>('usage') }: { query?: string; sort?: FavoriteSort } = $props();

	const options: { value: FavoriteSort; label: string }[] = [
		{ value: 'usage', label: t.nutrition_favorites_sort_usage },
		{ value: 'alpha', label: t.nutrition_favorites_sort_alpha },
		{ value: 'date', label: t.nutrition_favorites_sort_date }
	];
</script>

<div class="nutrition-filter-bar">
	<div class="nutrition-search-box">
		<svg class="nutrition-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
			<circle cx="11" cy="11" r="8"/>
			<line x1="21" y1="21" x2="16.65" y2="16.65"/>
		</svg>
		<input type="text" bind:value={query} placeholder={t.nutrition_favorites_search} class="nutrition-search-input" />
		{#if query.trim()}
			<button type="button" onclick={() => (query = '')} class="nutrition-search-clear" aria-label={t.nutrition_favorites_search_clear}>✕</button>
		{/if}
	</div>

	<div class="nutrition-sort-row">
		<span class="nutrition-sort-label">{t.nutrition_favorites_sort}</span>
		{#each options as option (option.value)}
			<button type="button" class="sort-pill" class:active={sort === option.value} onclick={() => (sort = option.value)}>{option.label}</button>
		{/each}
	</div>
</div>

<style>
	.nutrition-filter-bar {
		margin-bottom: 18px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.nutrition-search-box {
		position: relative;
		display: flex;
		align-items: center;
	}
	.nutrition-search-input {
		width: 100%;
		padding: 9px 32px 9px 36px;
		font-size: 13.5px;
		border-radius: 12px;
		border: 1px solid var(--bubble-container-border);
		background: var(--bubble-container-bg);
		color: var(--color-on-surface);
		outline: none;
		transition: border-color 0.15s ease;
	}
	.nutrition-search-input:focus {
		border-color: #DC2626;
	}
	.nutrition-search-icon {
		position: absolute;
		left: 11px;
		width: 16px;
		height: 16px;
		color: var(--color-on-surface-variant);
		pointer-events: none;
	}
	.nutrition-search-clear {
		position: absolute;
		right: 9px;
		padding: 4px;
		color: var(--color-on-surface-variant);
		font-size: 12px;
		cursor: pointer;
	}
	.nutrition-sort-row {
		display: flex;
		align-items: center;
		gap: 6px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.nutrition-sort-row::-webkit-scrollbar {
		display: none;
	}
	.nutrition-sort-label {
		font-size: 11px;
		font-weight: 650;
		letter-spacing: .08em;
		text-transform: uppercase;
		color: var(--color-on-surface-variant);
		margin-right: 2px;
		flex-shrink: 0;
	}
	.sort-pill {
		padding: 5px 11px;
		border-radius: 999px;
		border: 1px solid var(--bubble-container-border);
		background: var(--bubble-container-bg);
		color: var(--color-on-surface-variant);
		font-size: 12px;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
		transition: all 0.15s ease;
	}
	.sort-pill.active {
		background: #DC2626;
		color: #ffffff;
		border-color: #DC2626;
	}
</style>
