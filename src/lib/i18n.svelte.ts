import * as m from '#lib/paraglide/messages';
import type { Locale } from '#lib/paraglide/runtime';
import { browser } from '$app/env';
import { userSettings, initUserSettings } from '#lib/userSettings.svelte';
import type { UserSettings } from '#lib/userSettingsTypes';
import type { ScoreReason } from '#lib/productScore';

let initializedUserId: string | null | undefined;
let initializationToken = 0;

/** The UI is English only; callers use this as the locale for dates, numbers and units. */
export function currentLang(): Locale {
	return 'en';
}

export async function initClientSettings(
	userId: string | null,
	serverSettings: UserSettings = {},
	settingsRevision = 0
) {
	if (!browser) return;
	if (initializedUserId === userId) return;
	initializedUserId = userId;
	const token = ++initializationToken;
	// Load the user-scoped offline cache first, then reconcile with the server.
	const effectiveSettings = await initUserSettings(userId, serverSettings, settingsRevision);
	if (token !== initializationToken) return;
	if (userId) {
		const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		if (timeZone && effectiveSettings?.timeZone !== timeZone) userSettings.timeZone = timeZone;
	}
}

// Translation proxy, typed against the paraglide messages module so typos in `t.foo_bar` are flagged by TypeScript.
type NoArgMessages = {
	[K in keyof typeof m]: typeof m[K] extends () => string ? K : never;
}[keyof typeof m];

export const t = new Proxy({} as Record<NoArgMessages, string>, {
	get(_target, key: string | symbol): string {
			if (typeof key !== 'string') return '';
		const fn = (m as Record<string, unknown>)[key];
		return typeof fn === 'function' ? (fn as (inputs: {}, options: { locale: Locale }) => string)({}, { locale: currentLang() }) : '';
	}
});

// Parametric helpers with inline plural logic (Paraglide doesn't support ICU plural syntax)
export function recipeLimitReached(limit: number): string {
	return m.recipe_limit_reached({ limit }, { locale: currentLang() });
}
export function sync_pending(count: number): string {
	return `${count} pending sync`;
}
export function reminders_deactivated_for(name: string): string {
	return `Reminders for "${name}" have been deactivated`;
}

export function nutrients_show_more(count: number): string {
	return `Show ${count} more`;
}

export function nutrition_kcal_remaining(kcal: string): string {
	return `${kcal} kcal remaining`;
}

export function nutrition_kcal_over(kcal: string): string {
	return `${kcal} kcal over goal`;
}

export function nutrition_of_goal(goal: string): string {
	return `of ${goal}`;
}

export function nutrition_selected_count(count: number, kcal: number): string {
	return `${count} selected (${kcal} kcal)`;
}

export function nutrition_micros_estimated(model: string | null, date: string): string {
	return model ? `Vitamins and minerals estimated with AI (${model}) on ${date}, shared with everyone here` : `Vitamins and minerals entered by hand on ${date}, shared with everyone here`;
}

export function product_score_reason(r: ScoreReason): string {
	switch (r.kind) {
		case 'nutriscore': return `Nutri-Score ${r.grade}`;
		case 'nova': return r.group === 4 ? 'Ultra-processed (NOVA 4)' : r.group === 3 ? 'Processed (NOVA 3)' : r.group === 2 ? 'Processed culinary ingredient (NOVA 2)' : 'Unprocessed or minimally processed (NOVA 1)';
		case 'additives': return r.count === 1 ? '1 additive' : `${r.count} additives`;
		case 'concern': return `Additives often advised to limit: ${r.codes.join(', ')}`;
		case 'high': return r.nutrient === 'sugar' ? 'High in sugar' : r.nutrient === 'salt' ? 'High in salt' : 'High in saturated fat';
	}
}

export function product_score_ai_meta(model: string, date: string): string {
	return `${model}, ${date} · shared with everyone here`;
}

export function nutrition_select_food(name: string): string {
	return `Select ${name}`;
}

export function nutrition_nutrients_per_100(unit: string): string {
	return `Nutrients per 100 ${unit}`;
}

export function today_reminders_label(count: number): string {
	return count === 0 ? 'All done' : count === 1 ? '1 open' : `${count} open`;
}


// History: sentences with numbers, built per language for natural word order.
export function history_insight(habit: string, r: number, days: number): string {
	return `${r > 0 ? 'Higher' : 'Lower'} mood on days with more ${habit.toLowerCase()} (r = ${r.toFixed(2)}, ${days} days)`;
}
export function history_days_logged(count: number, total: number): string {
	return `${count} of ${total} days logged`;
}
export function history_vs_previous(delta: string, period: 'week' | 'month', previousDays: number): string {
	return `${delta} vs previous ${period} (${previousDays} days logged)`;
}
export function history_no_comparison(period: 'week' | 'month', minDays: number): string {
	return `Comparison with the previous ${period} needs at least ${minDays} logged days in both`;
}
export function history_goal_reached(count: number, of: number): string {
	return `Goal reached on ${count} of ${of} logged days`;
}
export function history_over_limit(count: number, of: number): string {
	return `Over the limit on ${count} of ${of} logged days`;
}
export function history_vs_goal(delta: string): string {
	return `${delta} vs goal`;
}
export function history_sessions(count: number, avgMinutes: number): string {
	return `${count} sessions · Ø ${avgMinutes} min each`;
}
export function history_categories_logged(count: number, of: number): string {
	return `${count} of ${of} categories`;
}
export function history_taken_days(count: number, of: number): string {
	return `taken on ${count} of ${of} days`;
}
export function history_kcal_coverage(percent: number): string {
	return `data for ${percent}% of kcal`;
}

// AI endpoints answer with stable error codes; their own message text is not localised.
export function ai_error_message(code: string | undefined): string {
	switch (code) {
		case 'NO_API_KEY': return t.ai_nutrition_no_api_key;
		case 'rate_limited': return 'Too many AI requests. Wait a few minutes and try again.';
		case 'AI_TIMEOUT': return 'The AI service did not answer in time. Check your connection and try again.';
		case 'AI_CALL_FAILED': return 'The AI service rejected the request. Check your API key and model in Settings.';
		case 'PARSE_FAILED':
		case 'JSON_PARSE_FAILED': return 'The AI returned no usable result. Try again.';
		case 'NO_ITEMS_FOUND': return 'No foods were recognised. Describe the meal in more detail.';
		case 'input_required':
		case 'text_or_image_required': return 'Add a description or a photo first.';
		case 'invalid_json': return 'The image is too large or could not be read.';
		case 'insufficient_data': return 'This product has no ingredients, Nutri-Score or NOVA group to judge it by.';
		default: return 'AI analysis failed. Try again later.';
	}
}
export function nutrition_macro_mismatch(macroKcal: number, kcal: number): string {
	return `Your macros add up to ${macroKcal} kcal, not ${kcal} kcal.`;
}
