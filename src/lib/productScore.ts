/** A 0–100 health score for a packaged product from Nutri-Score, NOVA and additives, computed without AI. */
export type ScoreInput = {
	nutriscoreGrade?: string | null;
	novaGroup?: number | null;
	additives?: string[] | null;
	sugarPer100?: number | null;
	saltPer100?: number | null;
	saturatedFatPer100?: number | null;
};

export type ScoreReason =
	| { kind: 'nutriscore'; grade: string }
	| { kind: 'nova'; group: number }
	| { kind: 'additives'; count: number }
	| { kind: 'concern'; codes: string[] }
	| { kind: 'high'; nutrient: 'sugar' | 'salt' | 'saturatedFat' };

export type ProductScore = { score: number; rating: 'good' | 'moderate' | 'poor'; reasons: ScoreReason[] };

const NUTRISCORE_PENALTY: Record<string, number> = { a: 0, b: 10, c: 25, d: 40, e: 55 };
const NOVA_PENALTY: Record<number, number> = { 1: 0, 2: 5, 3: 10, 4: 25 };
// Additives commonly advised to limit: nitrites/nitrates, some azo dyes, BHA/BHT, titanium dioxide.
const CONCERN = new Set(['e249', 'e250', 'e251', 'e252', 'e102', 'e104', 'e110', 'e122', 'e124', 'e129', 'e320', 'e321', 'e171']);
// UK FSA "high" thresholds per 100 g; only used when there is no Nutri-Score, which already counts them.
const HIGH = { sugar: 22.5, salt: 1.5, saturatedFat: 5 } as const;

/** Null when there is neither a Nutri-Score nor a NOVA group to judge by. */
export function productScore(p: ScoreInput): ProductScore | null {
	const grade = p.nutriscoreGrade?.toLowerCase() ?? '';
	const hasGrade = grade in NUTRISCORE_PENALTY;
	const nova = p.novaGroup != null && p.novaGroup in NOVA_PENALTY ? p.novaGroup : null;
	if (!hasGrade && nova == null) return null;

	let score = 100;
	const reasons: ScoreReason[] = [];
	if (hasGrade) {
		score -= NUTRISCORE_PENALTY[grade];
		reasons.push({ kind: 'nutriscore', grade: grade.toUpperCase() });
	} else {
		const levels = { sugar: p.sugarPer100, salt: p.saltPer100, saturatedFat: p.saturatedFatPer100 };
		for (const nutrient of ['sugar', 'salt', 'saturatedFat'] as const) {
			if ((levels[nutrient] ?? 0) > HIGH[nutrient]) {
				score -= 15;
				reasons.push({ kind: 'high', nutrient });
			}
		}
	}
	if (nova != null) {
		score -= NOVA_PENALTY[nova];
		reasons.push({ kind: 'nova', group: nova });
	}
	const codes = [...new Set((p.additives ?? []).map((a) => a.replace(/^[a-z]{2}:/, '').toLowerCase()))];
	if (codes.length > 0) {
		score -= Math.min(codes.length * 3, 15);
		reasons.push({ kind: 'additives', count: codes.length });
		const concern = codes.filter((c) => CONCERN.has(c.match(/^e\d+/)?.[0] ?? ''));
		if (concern.length > 0) {
			score -= Math.min(concern.length * 10, 20);
			reasons.push({ kind: 'concern', codes: concern.map((c) => c.toUpperCase()) });
		}
	}
	score = Math.max(0, Math.min(100, score));
	return { score, rating: score >= 70 ? 'good' : score >= 40 ? 'moderate' : 'poor', reasons };
}
