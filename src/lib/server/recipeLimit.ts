/** Recipes per user; `GROLY_RECIPE_LIMIT` overrides the default of 50 with a positive integer. */
export function parseRecipeLimit(value: string | undefined): number {
	const parsed = Number(value);
	return Number.isInteger(parsed) && parsed > 0 ? parsed : 50;
}

export const RECIPE_LIMIT = parseRecipeLimit(process.env.GROLY_RECIPE_LIMIT);
