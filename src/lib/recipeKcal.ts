type KcalComponent = {
	skipped?: boolean | null;
	unit: string;
	amount: number;
	gramsPerPiece: number | null;
	kcalPer100: number | null;
};

/** kcal of one serving of a recipe whose nutrition components cover `servings` portions; null without usable data. */
export function recipeKcalPerServing(components: KcalComponent[], servings: number): number | null {
	const used = components.filter((c) => !c.skipped);
	if (used.length === 0 || !(servings > 0)) return null;
	const total = used.reduce((sum, c) => {
		const grams = c.unit === 'piece' || c.unit === 'portion' ? c.amount * (c.gramsPerPiece ?? 0) : c.amount;
		return sum + ((c.kcalPer100 ?? 0) * grams) / 100;
	}, 0);
	return Math.round(total / servings);
}
