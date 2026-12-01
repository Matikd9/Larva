<script lang="ts">
	import { t, currentLang, ai_error_message, product_score_reason, product_score_ai_meta } from '#lib/i18n.svelte';
	import { productScore } from '#lib/productScore';

	type Review = { score: number; verdict: 'healthy' | 'moderate' | 'unhealthy'; summary: string; pros: string[]; cons: string[] };
	type StoredReview = { review: Review; model: string; createdAt: number; stale: boolean };
	type Product = {
		nutriscoreGrade: string | null;
		novaGroup: number | null;
		additives?: string[] | null;
		sugarPer100: number | null;
		saltPer100: number | null;
		micros?: { saturatedFat?: number | null } | null;
	};

	let { barcode }: { barcode: string } = $props();

	let product = $state<Product | null>(null);
	let stored = $state<StoredReview | null>(null);
	let asking = $state(false);
	let aiError = $state('');

	const score = $derived(product ? productScore({
		nutriscoreGrade: product.nutriscoreGrade,
		novaGroup: product.novaGroup,
		additives: product.additives,
		sugarPer100: product.sugarPer100,
		saltPer100: product.saltPer100,
		saturatedFatPer100: product.micros?.saturatedFat
	}) : null);
	const color = (value: number) => (value >= 70 ? '#16A34A' : value >= 40 ? '#D97706' : '#DC2626');

	$effect(() => {
		const code = barcode;
		product = null;
		stored = null;
		aiError = '';
		void fetch(`/api/nutrition/product/${encodeURIComponent(code)}`)
			.then((res) => (res.ok ? res.json() : null))
			.then((d) => {
				if (code !== barcode || !d) return;
				product = d.product ?? null;
				stored = d.review ?? null;
			})
			.catch(() => {});
	});

	async function askAi(regenerate: boolean) {
		asking = true;
		aiError = '';
		try {
			const res = await fetch(`/api/nutrition/product/${encodeURIComponent(barcode)}/review`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ regenerate })
			});
			const d = await res.json().catch(() => null);
			if (res.ok && d?.review) stored = d;
			else aiError = ai_error_message(d?.error);
		} catch {
			aiError = ai_error_message(undefined);
		} finally {
			asking = false;
		}
	}
</script>

{#if product}
	<details class="product-score">
		<summary>
			<span class="manage-section-title">{t.product_score_title}</span>
			{#if score}
				<strong style="color: {color(score.score)}">{score.score}/100 · {score.rating === 'good' ? t.product_score_good : score.rating === 'moderate' ? t.product_score_moderate : t.product_score_poor}</strong>
			{:else}
				<small>{t.product_score_insufficient}</small>
			{/if}
		</summary>

		{#if score}
			<ul class="product-score-reasons">
				{#each score.reasons as reason, i (i)}<li>{product_score_reason(reason)}</li>{/each}
			</ul>
		{/if}

		{#if stored}
			<div class="product-score-ai">
				<p><strong style="color: {color(stored.review.score)}">{t.product_score_ai_title}: {stored.review.score}/100</strong> {stored.review.summary}</p>
				{#if stored.review.pros.length > 0}<p>👍 {stored.review.pros.join(' · ')}</p>{/if}
				{#if stored.review.cons.length > 0}<p>⚠️ {stored.review.cons.join(' · ')}</p>{/if}
				<small>{product_score_ai_meta(stored.model, new Date(stored.createdAt).toLocaleDateString(currentLang()))}</small>
				{#if stored.stale}<small class="product-score-stale">{t.product_score_ai_outdated}</small>{/if}
			</div>
		{/if}
		<button type="button" class="product-score-button" disabled={asking} onclick={() => void askAi(Boolean(stored))}>
			<span>{asking ? t.product_score_ai_asking : stored ? t.product_score_ai_regenerate : t.product_score_ai_button}</span>
		</button>
		{#if aiError}<p class="product-score-error">{aiError}</p>{/if}
		<small class="product-score-note">{t.product_score_disclaimer}</small>
	</details>
{/if}

<style>
	.product-score {
		margin-top: 10px;
		padding: 10px 12px;
		border-radius: 12px;
		border: 1px solid var(--bubble-container-border);
		background: var(--color-surface-container);
		font-size: 13px;
	}
	.product-score summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		cursor: pointer;
	}
	.product-score-reasons {
		margin: 8px 0;
		padding-left: 18px;
		list-style: disc;
	}
	.product-score-ai {
		display: grid;
		gap: 4px;
		margin: 8px 0;
	}
	.product-score small {
		display: block;
		color: var(--color-on-surface-variant);
		font-size: 11px;
	}
	.product-score-stale,
	.product-score-error {
		color: #D97706 !important;
	}
	.product-score-note {
		margin-top: 8px;
	}
	.product-score-button {
		margin-top: 4px;
		padding: 6px 12px;
		border-radius: 999px;
		border: 1px solid var(--bubble-container-border);
		font-size: 12px;
		font-weight: 600;
		cursor: pointer;
	}
	.product-score button:disabled {
		opacity: 0.5;
	}
</style>
