import { sqlite } from '#lib/db';
import { zipSync, strToU8 } from 'fflate';
import { csvCell } from '#lib/server/csv';

// File name → query returning one user's rows (bound to the user id). Child tables go through their owner.
const EXPORTS: Record<string, string> = {
	'meals.csv': 'SELECT * FROM meals WHERE user_id = ? ORDER BY date, time',
	'meal-components.csv': 'SELECT c.* FROM meal_components c JOIN meals m ON m.id = c.meal_id WHERE m.user_id = ? ORDER BY m.date, m.time, c.sort_order',
	'supplements.csv': 'SELECT * FROM supplements WHERE user_id = ? ORDER BY sort_order',
	'supplement-nutrients.csv': 'SELECT n.* FROM supplement_nutrients n JOIN supplements s ON s.id = n.supplement_id WHERE s.user_id = ? ORDER BY s.sort_order, n.sort_order',
	'supplement-logs.csv': 'SELECT * FROM supplement_logs WHERE user_id = ? ORDER BY logged_at',
	'water-logs.csv': 'SELECT * FROM water_logs WHERE user_id = ? ORDER BY logged_at',
	'caffeine-logs.csv': 'SELECT * FROM caffeine_logs WHERE user_id = ? ORDER BY logged_at',
	'meditation-logs.csv': 'SELECT * FROM meditation_logs WHERE user_id = ? ORDER BY logged_at',
	'mood-logs.csv': 'SELECT * FROM mood_logs WHERE user_id = ? ORDER BY date',
	'recipes.csv': 'SELECT * FROM recipes WHERE user_id = ? ORDER BY created_at',
	'recipe-ingredients.csv': 'SELECT i.* FROM recipe_ingredients i JOIN recipes r ON r.id = i.recipe_id WHERE r.user_id = ? ORDER BY r.created_at, i.sort_order',
	'recipe-steps.csv': 'SELECT st.* FROM recipe_steps st JOIN recipes r ON r.id = st.recipe_id WHERE r.user_id = ? ORDER BY r.created_at, st.step_number',
	'recipe-tags.csv': 'SELECT t.* FROM recipe_tags t JOIN recipes r ON r.id = t.recipe_id WHERE r.user_id = ?',
	'meal-plan.csv': 'SELECT * FROM meal_plan_entries WHERE user_id = ? ORDER BY date'
};

/** Rows as CSV with a header from the column names; user_id is left out since every row is the user's. */
export function rowsToCsv(columns: string[], rows: Record<string, unknown>[]): string {
	const kept = columns.filter((c) => c !== 'user_id');
	const cell = (v: unknown) => (v == null ? '' : typeof v === 'number' ? String(v) : csvCell(String(v)));
	return '﻿' + [kept.join(','), ...rows.map((row) => kept.map((c) => cell(row[c])).join(','))].join('\n') + '\n';
}

/** Every table of the user's own records as one ZIP of CSV files. Accounts, sessions, keys and push data are never included. */
export function buildUserExport(userId: string): Uint8Array {
	const files: Record<string, Uint8Array> = {};
	for (const [name, query] of Object.entries(EXPORTS)) {
		const statement = sqlite.prepare(query);
		const columns = statement.columns().map((c) => c.name);
		files[name] = strToU8(rowsToCsv(columns, statement.all(userId) as Record<string, unknown>[]));
	}
	return zipSync(files);
}
