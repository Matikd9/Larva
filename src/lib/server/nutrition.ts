// Shared Nutrition-Helpers für Server-Endpoints.

import { db, sqlite, foldText } from '#lib/db';
import { appMeta, barcodeCache, mealComponents, genericFoodMicros } from '#lib/db/schema';
import { eq, and, or, like, sql, desc, inArray } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { type EssentialMicros, parseMicrosJson, stringifyMicrosJson, scaleMicros } from '#lib/micronutrients';

const USER_AGENT = 'Groly/0.7 (self-hosted grocery list app)';

const OFF_FIELDS = [
	'code',
	'product_name',
	'product_name_de',
	'brands',
	'quantity',
	'serving_size',
	'serving_quantity',
	'image_front_small_url',
	'image_url',
	'nutriscore_grade',
	'nova_group',
	'nutriments',
	'ingredients_text',
	'additives_tags',
	'countries_tags'
].join(',');

const OFF_HOSTS = [
	'world.openfoodfacts.org',
	'world.openproductsfacts.org',
	'world.openbeautyfacts.org'
];

type OffProduct = {
	code?: string;
	product_name?: string;
	product_name_de?: string;
	brands?: string;
	quantity?: string;
	serving_size?: string;
	serving_quantity?: number | string;
	image_front_small_url?: string;
	image_url?: string;
	nutriscore_grade?: string;
	nova_group?: number;
	nutriments?: Record<string, number | string | undefined>;
	countries_tags?: string[];
	ingredients_text?: string;
	additives_tags?: string[];
};

export type ProductData = {
	barcode: string;
	name: string;
	brand: string | null;
	imageUrl: string | null;
	servingSize: string | null;
	servingQuantity: number | null;
	nutriscoreGrade: string | null;
	novaGroup: number | null;
	kcalPer100: number | null;
	proteinPer100: number | null;
	fatPer100: number | null;
	carbsPer100: number | null;
	sugarPer100: number | null;
	fiberPer100: number | null;
	saltPer100: number | null;
	micros?: EssentialMicros | null;
	ingredientsText?: string | null;
	/** Open Food Facts additive tags such as "en:e250"; null when never fetched. */
	additives?: string[] | null;
	/** Logged by someone on this server (local search only). */
	used?: boolean;
};

function num(v: unknown): number | null {
	if (typeof v === 'number' && Number.isFinite(v)) return v;
	if (typeof v === 'string') {
		const n = parseFloat(v);
		return Number.isFinite(n) ? n : null;
	}
	return null;
}

export function parseServingQuantity(servingQuantity: unknown, servingSize: unknown): number | null {
	const n = num(servingQuantity);
	if (n != null && n > 0) return n;
	if (typeof servingSize === 'string' && servingSize.trim()) {
		const match = servingSize.match(/(\d+(?:[.,]\d+)?)\s*(?:g|ml|gramos?|gr|g\b)/i);
		if (match) {
			const parsed = parseFloat(match[1].replace(',', '.'));
			if (Number.isFinite(parsed) && parsed > 0) return parsed;
		}
		const numMatch = servingSize.match(/\b(\d+(?:[.,]\d+)?)\b/);
		if (numMatch) {
			const parsed = parseFloat(numMatch[1].replace(',', '.'));
			if (Number.isFinite(parsed) && parsed > 0) return parsed;
		}
	}
	return null;
}

function extractName(product: OffProduct): string | null {
	const name =
		(product.product_name_de?.trim()) ||
		(product.product_name?.trim()) ||
		'';
	if (!name) return null;
	const brand = product.brands?.split(',')[0]?.trim() || '';
	return brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${name}` : name;
}

// Open Food Facts stores <nutrient>_100g in grams; <nutrient>_unit only describes the value as typed in.
function offGrams(n: Record<string, unknown>, key: string): number | null {
	const raw = n[`${key}_100g`] ?? n[key];
	return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : null;
}
const round = (value: number, places: number) => Math.round(value * 10 ** places) / 10 ** places;
const extractOffMg = (n: Record<string, unknown>, key: string) => { const g = offGrams(n, key); return g == null ? null : round(g * 1000, 1); };
const extractOffMcg = (n: Record<string, unknown>, key: string) => { const g = offGrams(n, key); return g == null ? null : round(g * 1_000_000, 1); };
const extractOffG = (n: Record<string, unknown>, key: string) => { const g = offGrams(n, key); return g == null ? null : round(g, 2); };

export function extractOffMicros(n: Record<string, unknown>): EssentialMicros {
	const potassiumMg = extractOffMg(n, 'potassium');
	const calciumMg = extractOffMg(n, 'calcium');
	const magnesiumMg = extractOffMg(n, 'magnesium');
	const ironMg = extractOffMg(n, 'iron');
	const zincMg = extractOffMg(n, 'zinc');
	const seleniumMcg = extractOffMcg(n, 'selenium');
	const sodiumMg = extractOffMg(n, 'sodium') ?? (num(n['salt_100g']) != null ? Math.round(((num(n['salt_100g'])!) / 2.5) * 1000) : null);

	const vitaminCMg = extractOffMg(n, 'vitamin-c');
	const vitDMcg = extractOffMcg(n, 'vitamin-d');
	const vitaminDIu = vitDMcg != null ? Math.round(vitDMcg * 40) : null;
	const vitaminB12Mcg = extractOffMcg(n, 'vitamin-b12');
	const vitaminAMcg = extractOffMcg(n, 'vitamin-a');
	const vitaminB6Mg = extractOffMg(n, 'vitamin-b6');
	const vitaminEMg = extractOffMg(n, 'vitamin-e');
	const folateMcg = extractOffMcg(n, 'vitamin-b9') ?? extractOffMcg(n, 'folates');

	const saturatedFat = extractOffG(n, 'saturated-fat');
	const monounsaturatedFat = extractOffG(n, 'monounsaturated-fat');
	const polyunsaturatedFat = extractOffG(n, 'polyunsaturated-fat');
	const transFat = extractOffG(n, 'trans-fat');

	return {
		potassiumMg,
		calciumMg,
		magnesiumMg,
		ironMg,
		sodiumMg,
		zincMg,
		seleniumMcg,
		vitaminCMg,
		vitaminDIu,
		vitaminB12Mcg,
		vitaminAMcg,
		vitaminB6Mg,
		vitaminEMg,
		folateMcg,
		saturatedFat,
		monounsaturatedFat,
		polyunsaturatedFat,
		transFat
	};
}

// Search ranks local products higher. Defaults keep this installation's Chilean preference; empty disables it.
const PREFERRED_BARCODE_PREFIX = (process.env.OFF_PREFERRED_BARCODE_PREFIX ?? '780').trim();
const PREFERRED_COUNTRY = (process.env.OFF_PREFERRED_COUNTRY ?? 'chile').trim().toLowerCase();

export function isPreferredProduct(code: string | number | undefined, countries: unknown): boolean {
	if (PREFERRED_BARCODE_PREFIX && code != null && String(code).startsWith(PREFERRED_BARCODE_PREFIX)) return true;
	return !!PREFERRED_COUNTRY && Array.isArray(countries) && countries.some((c) => typeof c === 'string' && c.includes(PREFERRED_COUNTRY));
}

/** kcal per 100 g; many products only list kJ (1 kcal = 4.184 kJ). */
export function offKcalPer100(n: Record<string, unknown>): number | null {
	const kcal = num(n['energy-kcal_100g']);
	if (kcal != null) return kcal;
	const kj = num(n['energy-kj_100g']);
	return kj != null ? Math.round((kj / 4.184) * 10) / 10 : null;
}

function toProductData(barcode: string, product: OffProduct): ProductData | null {
	const name = extractName(product);
	if (!name) return null;
	const n = product.nutriments ?? {};
	return {
		barcode,
		name,
		brand: product.brands?.split(',')[0]?.trim() || null,
		imageUrl: product.image_front_small_url || product.image_url || null,
		servingSize: product.serving_size ?? null,
		servingQuantity: parseServingQuantity(product.serving_quantity, product.serving_size),
		nutriscoreGrade: product.nutriscore_grade ?? null,
		novaGroup: typeof product.nova_group === 'number' ? product.nova_group : null,
		kcalPer100: offKcalPer100(n),
		proteinPer100: num(n['proteins_100g']),
		fatPer100: num(n['fat_100g']),
		carbsPer100: num(n['carbohydrates_100g']),
		sugarPer100: num(n['sugars_100g']),
		fiberPer100: num(n['fiber_100g']),
		saltPer100: num(n['salt_100g']),
		micros: extractOffMicros(n),
		ingredientsText: product.ingredients_text?.trim() || null,
		additives: Array.isArray(product.additives_tags) ? product.additives_tags.filter((a) => typeof a === 'string') : []
	};
}

// Pro Versuch: bis Abbruch warten, dann neuer Versuch. Verhindert „nicht gefunden"
// durch eine einzelne fehlgeschlagene OFF-Anfrage (Rate-Limit/5xx/Timeout).
const OFF_TIMEOUT_MS = 4000;
const OFF_MAX_ATTEMPTS = 3;

// Wirft bei vorübergehenden Fehlern (→ wiederholen), gibt null zurück, wenn das
// Produkt in dieser DB definitiv nicht existiert (→ nicht wiederholen).
async function queryOff(host: string, code: string, signal: AbortSignal): Promise<OffProduct | null> {
	const url = `https://${host}/api/v2/product/${code}?fields=${OFF_FIELDS}`;
	const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal });
	if (res.status === 404) return null; // definitiv nicht in dieser DB
	if (!res.ok) throw new Error(`OFF ${res.status}`); // vorübergehend → wiederholen
	const data = await res.json();
	if (data.status !== 1 || !data.product) return null;
	return data.product as OffProduct;
}

/**
 * Lookup eines Produkts per Barcode. Cache-First, dann OFF.
 * Cache wird mit allen verfügbaren Nährwerten gefüllt.
 */
export async function lookupProduct(code: string): Promise<ProductData | null> {
	if (!/^\d{8,14}$/.test(code)) return null;

	const cached = db.select().from(barcodeCache).where(eq(barcodeCache.barcode, code)).get();
	// Name-only rows from older shopping-list scans were never fetched with nutrition data.
	if (cached && cached.kcalPer100 == null && cached.fetchedAt == null) {
		const fresh = await refreshFromOff(code);
		if (fresh) return fresh;
	}
	if (cached) {
		// lastSeenAt updaten
		db.update(barcodeCache)
			.set({ lastSeenAt: Date.now() })
			.where(eq(barcodeCache.barcode, code))
			.run();

		// Wenn keine Nährwerte gecached → bei nächster Gelegenheit neu von OFF holen.
		// Rows cached before ingredients/additives were fetched get them the same way.
		const missingAdditives = cached.additivesJson == null && cached.userEditedAt == null && cached.fetchedAt != null;
		if (missingAdditives || (cached.kcalPer100 == null && (Date.now() - (cached.fetchedAt ?? 0)) > 24 * 60 * 60 * 1000)) {
			// async aktualisieren, aber sofort zurückgeben was wir haben
			void refreshFromOff(code);
		}

		return {
			barcode: cached.barcode,
			name: cached.name,
			brand: cached.brand,
			imageUrl: cached.imageUrl,
			servingSize: cached.servingSize,
			servingQuantity: cached.servingQuantity,
			nutriscoreGrade: cached.nutriscoreGrade,
			novaGroup: cached.novaGroup,
			kcalPer100: cached.kcalPer100,
			proteinPer100: cached.proteinPer100,
			fatPer100: cached.fatPer100,
			carbsPer100: cached.carbsPer100,
			sugarPer100: cached.sugarPer100,
			fiberPer100: cached.fiberPer100,
			saltPer100: cached.saltPer100,
			micros: parseMicrosJson(cached.microsJson),
			ingredientsText: cached.ingredientsText ?? null,
			additives: cached.additivesJson ? JSON.parse(cached.additivesJson) as string[] : null
		};
	}

	const fresh = await refreshFromOff(code);
	return fresh;
}

async function refreshFromOff(code: string): Promise<ProductData | null> {
	for (let attempt = 1; attempt <= OFF_MAX_ATTEMPTS; attempt++) {
		const abort = new AbortController();
		const timer = setTimeout(() => abort.abort(), OFF_TIMEOUT_MS);
		let transient = false;
		try {
			for (const host of OFF_HOSTS) {
				try {
					const product = await queryOff(host, code, abort.signal);
					if (product) {
						const data = toProductData(code, product);
						if (data) {
							persistCache(data, product);
							return data;
						}
					}
					// null = in diesem Host nicht vorhanden → nächster Host
				} catch {
					// Netzwerkfehler/Timeout/5xx bei diesem Host → vorübergehend
					transient = true;
				}
			}
		} finally {
			clearTimeout(timer);
		}
		// Alle Hosts sauber durchlaufen, kein vorübergehender Fehler → wirklich nicht gefunden
		if (!transient) return null;
		// Sonst kurz warten und erneut versuchen
		if (attempt < OFF_MAX_ATTEMPTS) {
			await new Promise((r) => setTimeout(r, 250 * attempt));
		}
	}
	return null;
}

function persistCache(data: ProductData, raw: OffProduct) {
	const now = Date.now();
	sqlite.prepare(`
		INSERT INTO barcode_cache (
			barcode, name, brand, image_url, serving_size, serving_quantity,
			nutriscore_grade, nova_group,
			kcal_per_100, protein_per_100, fat_per_100, carbs_per_100,
			sugar_per_100, fiber_per_100, salt_per_100,
			micros_json, nutriments_json, ingredients_text, additives_json, fetched_at, last_seen_at
		) VALUES (
			@barcode, @name, @brand, @imageUrl, @servingSize, @servingQuantity,
			@nutriscoreGrade, @novaGroup,
			@kcalPer100, @proteinPer100, @fatPer100, @carbsPer100,
			@sugarPer100, @fiberPer100, @saltPer100,
			@microsJson, @nutrimentsJson, @ingredientsText, @additivesJson, @fetchedAt, @lastSeenAt
		)
		ON CONFLICT(barcode) DO UPDATE SET
			name = excluded.name,
			brand = excluded.brand,
			image_url = excluded.image_url,
			serving_size = excluded.serving_size,
			serving_quantity = excluded.serving_quantity,
			nutriscore_grade = excluded.nutriscore_grade,
			nova_group = excluded.nova_group,
			kcal_per_100 = excluded.kcal_per_100,
			protein_per_100 = excluded.protein_per_100,
			fat_per_100 = excluded.fat_per_100,
			carbs_per_100 = excluded.carbs_per_100,
			sugar_per_100 = excluded.sugar_per_100,
			fiber_per_100 = excluded.fiber_per_100,
			salt_per_100 = excluded.salt_per_100,
			micros_json = excluded.micros_json,
			nutriments_json = excluded.nutriments_json,
			ingredients_text = excluded.ingredients_text,
			additives_json = excluded.additives_json,
			fetched_at = excluded.fetched_at,
			last_seen_at = excluded.last_seen_at
		WHERE barcode_cache.user_edited_at IS NULL
	`).run({
		barcode: data.barcode,
		name: data.name,
		brand: data.brand,
		imageUrl: data.imageUrl,
		servingSize: data.servingSize,
		servingQuantity: data.servingQuantity,
		nutriscoreGrade: data.nutriscoreGrade,
		novaGroup: data.novaGroup,
		kcalPer100: data.kcalPer100,
		proteinPer100: data.proteinPer100,
		fatPer100: data.fatPer100,
		carbsPer100: data.carbsPer100,
		sugarPer100: data.sugarPer100,
		fiberPer100: data.fiberPer100,
		saltPer100: data.saltPer100,
		microsJson: stringifyMicrosJson(data.micros),
		nutrimentsJson: raw.nutriments ? JSON.stringify(raw.nutriments) : null,
		ingredientsText: data.ingredientsText ?? null,
		additivesJson: JSON.stringify(data.additives ?? []),
		fetchedAt: now,
		lastSeenAt: now
	});
}

/**
 * Lokale Produkt-Suche im `barcode_cache` per LIKE auf name + brand.
 * Treffer wurden alle schon mal von OFF abgefragt (von irgendeinem User auf diesem Server).
 * Products anyone here has logged come first and carry `used`, then by match quality.
 */
export function searchLocalCache(query: string, limit = 15, userId = ''): ProductData[] {
	const q = foldText(query.trim());
	if (!q) return [];
	const words = q.split(/\s+/).filter(Boolean);
	const nameF = sql`fold(${barcodeCache.name})`;
	const brandF = sql`fold(coalesce(${barcodeCache.brand}, ''))`;
	const wordConditions = words.map((w) => or(like(nameF, `%${w}%`), like(brandF, `%${w}%`)));
	const prefix = `${q}%`;
	const uses = sql<number>`(SELECT count(*) FROM meal_components WHERE product_barcode = ${barcodeCache.barcode})`;
	const mine = sql`EXISTS (SELECT 1 FROM meal_components mc JOIN meals m ON m.id = mc.meal_id WHERE mc.product_barcode = ${barcodeCache.barcode} AND m.user_id = ${userId})`;
	const rows = db.select({ r: barcodeCache, uses }).from(barcodeCache)
		.where(and(...wordConditions))
		// Relevanz: benutzt → exakter Name → Name-Prefix → bevorzugtes Barcode-Präfix → Marken-Prefix → Rest
		.orderBy(
			sql`${uses} > 0 DESC`,
			sql`CASE
				WHEN ${nameF} = ${q} THEN 0
				WHEN ${nameF} LIKE ${prefix} THEN 1
				WHEN ${PREFERRED_BARCODE_PREFIX ? sql`${barcodeCache.barcode} LIKE ${PREFERRED_BARCODE_PREFIX + '%'}` : sql`0`} THEN 2
				WHEN ${brandF} LIKE ${prefix} THEN 3
				ELSE 4 END`,
			sql`${mine} DESC`,
			sql`${uses} DESC`,
			desc(barcodeCache.lastSeenAt)
		)
		.limit(limit)
		.all();

	return rows.map(({ r, uses }) => ({
		barcode: r.barcode,
		name: r.name,
		brand: r.brand,
		imageUrl: r.imageUrl,
		servingSize: r.servingSize,
		servingQuantity: r.servingQuantity,
		nutriscoreGrade: r.nutriscoreGrade,
		novaGroup: r.novaGroup,
		kcalPer100: r.kcalPer100,
		proteinPer100: r.proteinPer100,
		fatPer100: r.fatPer100,
		carbsPer100: r.carbsPer100,
		sugarPer100: r.sugarPer100,
		fiberPer100: r.fiberPer100,
		saltPer100: r.saltPer100,
		micros: parseMicrosJson(r.microsJson),
		used: uses > 0
	}));
}

/**
 * Textsuche in Open Food Facts. Liefert max. `limit` Produkte (max 20).
 * Jeder Treffer wird in den `barcode_cache` geschrieben, damit künftige Scans
 * oder Suchen mit dem gleichen Produkt cache-hit haben.
 */
export async function searchOff(query: string, limit = 15, signal?: AbortSignal): Promise<ProductData[]> {
	const q = query.trim();
	if (!q) return [];
	// search-a-licious (Elasticsearch): echte Relevanz + Text-Score ohne erzwungenen Scan-Count-Sort,
	// damit exakte Treffer (z.B. "cola cao", "leche descremada") nicht von Coca-Cola überdeckt werden.
	const country = process.env.OFF_COUNTRY?.trim();
	const qExpr = country ? `${q} countries_tags:"en:${country.toLowerCase()}"` : q;
	const params = new URLSearchParams({
		q: qExpr,
		page_size: String(Math.min(limit * 2, 30)),
		fields: OFF_FIELDS
	});
	const url = `https://search.openfoodfacts.org/search?${params.toString()}`;
	try {
		const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal });
		if (!res.ok) return [];
		const data = await res.json();
		const hits = Array.isArray(data.hits) ? (data.hits as OffProduct[]) : [];
		const qLower = q.toLowerCase();

		// Treffer nach Relevanz + Bevorzugung lokaler Produkte (OFF_PREFERRED_*) sortieren
		hits.sort((a, b) => {
			const aName = (a.product_name || '').toLowerCase();
			const bName = (b.product_name || '').toLowerCase();
			const aBrand = (Array.isArray(a.brands) ? a.brands.join(' ') : (a.brands || '')).toLowerCase();
			const bBrand = (Array.isArray(b.brands) ? b.brands.join(' ') : (b.brands || '')).toLowerCase();
			const aChile = isPreferredProduct(a.code, a.countries_tags);
			const bChile = isPreferredProduct(b.code, b.countries_tags);

			function rank(name: string, brand: string, isChile: boolean | undefined) {
				let r = 10;
				if (name === qLower) r = 0;
				else if (name.startsWith(qLower)) r = 1;
				else if (`${brand} ${name}`.includes(qLower) || name.includes(qLower)) r = 2;
				else r = 3;
				if (isChile) r -= 0.6;
				return r;
			}
			return rank(aName, aBrand, aChile) - rank(bName, bBrand, bChile);
		});

		const results: ProductData[] = [];
		for (const h of hits) {
			if (!h.code) continue;
			// SaL liefert brands als Array → auf Komma-String normalisieren (toProductData erwartet String).
			const normalized: OffProduct = {
				...h,
				brands: Array.isArray(h.brands) ? (h.brands as string[]).join(', ') : h.brands
			};
			const d = toProductData(String(h.code), normalized);
			// kcal-Pflicht: Produkte ohne Energiewert sind für den Tracker nutzlos.
			if (d && d.kcalPer100 != null) {
				results.push(d);
				try { persistCache(d, normalized); } catch { /* cache best-effort */ }
			}
			if (results.length >= limit) break;
		}
		return results;
	} catch {
		return [];
	}
}

/**
 * Berechnet die effektive Grammzahl aus amount + unit.
 * piece → benötigt gramsPerPiece, ml → wird wie Gramm behandelt (Wasser-Dichte).
 */
export function effectiveGrams(amount: number, unit: 'g' | 'ml' | 'piece' | 'portion', gramsPerPiece: number | null | undefined): number {
	if (unit === 'piece' || unit === 'portion') return amount * (gramsPerPiece ?? 0);
	return amount; // g und ml behandeln wir näherungsweise gleich
}

// meal_components.micros_json holds component totals, but clients send micros per 100 g back on save.
export function componentMicrosPer100(microsJson: string | null, grams: number): EssentialMicros {
	return grams > 0 ? scaleMicros(parseMicrosJson(microsJson), 100 / grams) : {};
}

export type Per100 = {
	kcal?: number | null;
	protein?: number | null;
	fat?: number | null;
	carbs?: number | null;
	sugar?: number | null;
	fiber?: number | null;
	salt?: number | null;
};

export type MicrosEstimate = { model: string | null; updatedAt: number };

/**
 * Adds shared estimated micros to generic foods: seed values win, the estimate fills the gaps.
 * `microsEstimate` tells the client where the extra values came from.
 */
export function withEstimatedMicros<T extends { id: string; micros?: EssentialMicros | null }>(foods: T[]): (T & { microsEstimate: MicrosEstimate | null })[] {
	const ids = foods.map((f) => f.id);
	const estimates = new Map(
		(ids.length ? db.select().from(genericFoodMicros).where(inArray(genericFoodMicros.genericFoodId, ids)).all() : [])
			.map((e) => [e.genericFoodId, e])
	);
	return foods.map((f) => {
		const e = estimates.get(f.id);
		if (!e) return { ...f, microsEstimate: null };
		return { ...f, micros: { ...parseMicrosJson(e.microsJson), ...f.micros }, microsEstimate: { model: e.model, updatedAt: e.updatedAt } };
	});
}

/**
 * One page of a user's recently logged foods: the newest component per product, generic food or
 * custom name, so offsets stay stable across pages. Returns component ids, newest first.
 */
export function recentFoodIds(userId: string, offset: number, limit: number): string[] {
	const rows = sqlite.prepare(`
		SELECT id FROM (
			SELECT mc.id, m.date, m.time, mc.sort_order,
				ROW_NUMBER() OVER (
					PARTITION BY CASE
						WHEN coalesce(mc.product_barcode, '') <> '' THEN 'barcode:' || mc.product_barcode
						WHEN coalesce(mc.generic_food_id, '') <> '' THEN 'generic:' || mc.generic_food_id
						ELSE 'custom:' || lower(trim(mc.display_name)) END
					ORDER BY m.date DESC, m.time DESC, mc.sort_order DESC
				) AS rn
			FROM meal_components mc JOIN meals m ON m.id = mc.meal_id
			WHERE m.user_id = ?
		) WHERE rn = 1
		ORDER BY date DESC, time DESC, sort_order DESC, id
		LIMIT ? OFFSET ?
	`).all(userId, limit, offset) as { id: string }[];
	return rows.map((r) => r.id);
}

// clientLogId-Präfix für Koffein-Logs, die aus einer Nutrition-Mahlzeit gespiegelt wurden.
// Ermöglicht das Mit-Löschen beim Löschen der Mahlzeit (Nutrition → Koffein, eine Richtung).
export function mealCaffeineLogPrefix(mealId: string): string {
	return `meal:${mealId}:`;
}

// Snapshot der Zutaten eines Rezepts (nur Namen, normalisiert) für die „veraltet"-Erkennung
// der Nährwert-Zuordnung. Bewusst OHNE Mengen: das Hoch-/Runterskalieren der Portionen ändert
// die Mengen, aber nicht die Zutaten selbst → soll die Zuordnung NICHT als veraltet markieren.
export function recipeIngredientsSnapshot(names: (string | null | undefined)[]): string {
	return names
		.map((n) => (n ?? '').trim().toLowerCase())
		.filter((n) => n.length > 0)
		.join('|');
}

export function isValidDateKey(value: unknown): value is string {
	if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const time = Date.parse(`${value}T00:00:00Z`);
	return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

export type MealComponentInput = {
	productBarcode?: string | null;
	genericFoodId?: string | null;
	customName?: string | null;
	displayName: string;
	imageUrl?: string | null;
	amount: number;
	unit: 'g' | 'ml' | 'piece' | 'portion';
	gramsPerPiece?: number | null;
	kcalPer100?: number | null;
	proteinPer100?: number | null;
	fatPer100?: number | null;
	carbsPer100?: number | null;
	sugarPer100?: number | null;
	fiberPer100?: number | null;
	saltPer100?: number | null;
	micros?: EssentialMicros | null;
};

const PER100_FIELDS = ['kcalPer100', 'proteinPer100', 'fatPer100', 'carbsPer100', 'sugarPer100', 'fiberPer100', 'saltPer100'] as const;

// null = not given; undefined = invalid.
function optionalQuantity(value: unknown, max: number): number | null | undefined {
	if (value == null) return null;
	return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max ? value : undefined;
}

const optionalText = (value: unknown) => (typeof value === 'string' ? value : null);

/** Validates client meal components and computes their stored totals. */
export function buildMealComponentRows(
	mealId: string,
	input: unknown
): { rows: (typeof mealComponents.$inferInsert)[] } | { error: string } {
	const comps = Array.isArray(input) ? (input as MealComponentInput[]) : [];
	const rows: (typeof mealComponents.$inferInsert)[] = [];
	for (let i = 0; i < comps.length; i++) {
		const c = comps[i];
		// Empty editor rows are skipped, as before.
		if (typeof c?.amount !== 'number' || !(c.amount > 0)) continue;
		if (!['g', 'ml', 'piece', 'portion'].includes(c.unit)) continue;
		if (typeof c.displayName !== 'string' || !c.displayName.trim()) continue;

		if (!optionalQuantity(c.amount, 100_000)) return { error: `components[${i}].amount is invalid` };
		const per100: Record<(typeof PER100_FIELDS)[number], number | null> = {} as never;
		for (const field of PER100_FIELDS) {
			const value = optionalQuantity(c[field], 1000);
			if (value === undefined) return { error: `components[${i}].${field} must be a number from 0 to 1000` };
			per100[field] = value;
		}
		const gramsPerPiece = optionalQuantity(c.gramsPerPiece, 100_000);
		if (gramsPerPiece === undefined || ((c.unit === 'piece' || c.unit === 'portion') && !gramsPerPiece)) {
			return { error: `components[${i}].gramsPerPiece is required for ${c.unit}` };
		}

		const grams = effectiveGrams(c.amount, c.unit, gramsPerPiece);
		const totals = computeTotals({
			kcal: per100.kcalPer100, protein: per100.proteinPer100, fat: per100.fatPer100, carbs: per100.carbsPer100,
			sugar: per100.sugarPer100, fiber: per100.fiberPer100, salt: per100.saltPer100
		}, grams);
		rows.push({
			id: randomUUID(),
			mealId,
			sortOrder: i,
			productBarcode: optionalText(c.productBarcode),
			genericFoodId: optionalText(c.genericFoodId),
			customName: optionalText(c.customName),
			displayName: c.displayName.trim().slice(0, 120),
			imageUrl: optionalText(c.imageUrl),
			amount: c.amount,
			unit: c.unit,
			gramsPerPiece,
			...per100,
			...totals,
			microsJson: stringifyMicrosJson(scaleMicros(c.micros, grams / 100))
		});
	}
	return { rows };
}

export function computeTotals(per100: Per100, grams: number) {
	const scale = grams / 100;
	return {
		kcal: (per100.kcal ?? 0) * scale,
		protein: (per100.protein ?? 0) * scale,
		fat: (per100.fat ?? 0) * scale,
		carbs: (per100.carbs ?? 0) * scale,
		sugar: (per100.sugar ?? 0) * scale,
		fiber: (per100.fiber ?? 0) * scale,
		salt: (per100.salt ?? 0) * scale
	};
}

const OFF_MICROS_VERSION = '2';

/**
 * Recomputes micros_json of cached Open Food Facts products from their stored nutriments_json once per
 * extractor version, skipping manual corrections. Meals already logged keep their own snapshot.
 */
export function recomputeCachedOffMicros(): number {
	const done = db.select({ value: appMeta.value }).from(appMeta).where(eq(appMeta.key, 'off_micros_version')).get();
	if (done?.value === OFF_MICROS_VERSION) return 0;
	const rows = sqlite.prepare('SELECT barcode, nutriments_json FROM barcode_cache WHERE nutriments_json IS NOT NULL AND user_edited_at IS NULL').all() as { barcode: string; nutriments_json: string }[];
	const update = sqlite.prepare('UPDATE barcode_cache SET micros_json = ? WHERE barcode = ?');
	let changed = 0;
	sqlite.transaction(() => {
		for (const row of rows) {
			let nutriments: Record<string, unknown>;
			try { nutriments = JSON.parse(row.nutriments_json); } catch { continue; }
			update.run(stringifyMicrosJson(extractOffMicros(nutriments)), row.barcode);
			changed++;
		}
		db.insert(appMeta).values({ key: 'off_micros_version', value: OFF_MICROS_VERSION })
			.onConflictDoUpdate({ target: appMeta.key, set: { value: OFF_MICROS_VERSION } }).run();
	})();
	return changed;
}
