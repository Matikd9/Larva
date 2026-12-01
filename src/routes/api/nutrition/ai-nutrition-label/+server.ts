import type { RequestHandler } from './$types';
import { authGuard } from '#lib/auth/middleware';
import { checkRateLimit } from '#lib/server/loginRateLimit';
import { callGemini, geminiConfig, stripDataUrl, type GeminiPart } from '#lib/server/aiClient';
import {
	buildSystemInstruction,
	sanitizeLabelForFoodType,
	parseLabelJson,
	type RawNutritionLabel,
	type NutrientValues
} from '#lib/server/aiNutritionLabel';

export type { RawNutritionLabel, NutrientValues };

export const POST: RequestHandler = async (event) => {
	const { error, user } = authGuard(event);
	if (error || !user) return error ?? Response.json({ error: 'Unauthorized' }, { status: 401 });
	// Shares the per-user budget with ai-estimate: each call can bill the server's own key.
	if (!checkRateLimit(`ai:${user.id}`, 30)) return Response.json({ error: 'rate_limited' }, { status: 429 });

	let body: {
		foodType?: 'ultraprocessed' | 'natural';
		imageBase64?: string;
		imageMimeType?: string;
		ingredientsImageBase64?: string;
		ingredientsImageMimeType?: string;
		foodContext?: string;
		ingredientsText?: string;
		existingMacros?: {
			kcal?: number | null;
			protein?: number | null;
			fat?: number | null;
			carbs?: number | null;
			servingQuantity?: number | null;
			servingUnit?: 'g' | 'ml' | null;
		};
	};
	try {
		body = await event.request.json();
	} catch (e) {
		console.error('[ai-nutrition-label] Failed to parse JSON body:', e);
		return Response.json({ error: 'invalid_json' }, { status: 400 });
	}

	const foodType: 'ultraprocessed' | 'natural' = body.foodType === 'natural' ? 'natural' : 'ultraprocessed';
	const imageBase64 = stripDataUrl(body.imageBase64);
	const imageMimeType = body.imageMimeType || 'image/jpeg';
	const ingredientsImageBase64 = stripDataUrl(body.ingredientsImageBase64);
	const ingredientsImageMimeType = body.ingredientsImageMimeType || 'image/jpeg';
	const foodContext = (body.foodContext ?? '').trim();
	const manualIngredientsText = (body.ingredientsText ?? '').trim();

	// Photos are optional if sufficient text context is provided
	if (!imageBase64 && !ingredientsImageBase64) {
		if (foodType === 'natural' && !foodContext && !manualIngredientsText) {
			return Response.json({ error: 'input_required' }, { status: 400 });
		}
		if (foodType === 'ultraprocessed' && !manualIngredientsText) {
			return Response.json({ error: 'input_required' }, { status: 400 });
		}
	}

	const hasImages = !!(imageBase64 || ingredientsImageBase64);
	let userPrompt = hasImages
		? `Analiza la imagen o imágenes en modo "${foodType === 'natural' ? 'ALIMENTO NATURAL 1 INGREDIENTE' : 'ULTRAPROCESADO / MULTI-INGREDIENTE'}" y extrae los datos en el formato JSON indicado.`
		: `Estima y completa la información nutricional y micronutrientes en modo "${foodType === 'natural' ? 'ALIMENTO NATURAL 1 INGREDIENTE' : 'ULTRAPROCESADO / MULTI-INGREDIENTE'}" sin imágenes a partir del nombre y datos provistos, en el formato JSON indicado.`;

	if (foodContext) {
		userPrompt += `\nNombre o contexto del alimento indicado: "${foodContext}".`;
	}
	if (manualIngredientsText) {
		userPrompt += `\nTexto de ingredientes provisto: "${manualIngredientsText}".`;
	}
	if (ingredientsImageBase64) {
		userPrompt += '\nSe incluye una foto adicional con la lista de ingredientes.';
	}
	if (body.existingMacros) {
		const m = body.existingMacros;
		const knownParts: string[] = [];
		if (m.kcal != null) knownParts.push(`Energía: ${m.kcal} kcal`);
		if (m.protein != null) knownParts.push(`Proteínas: ${m.protein} g`);
		if (m.fat != null) knownParts.push(`Grasas: ${m.fat} g`);
		if (m.carbs != null) knownParts.push(`Carbohidratos: ${m.carbs} g`);
		if (m.servingQuantity != null) knownParts.push(`Porción: ${m.servingQuantity} ${m.servingUnit || 'g'}`);
		if (knownParts.length > 0) {
			userPrompt += `\nValores base ya conocidos del alimento: [${knownParts.join(', ')}]. CONSERVA estos valores en el resultado y úsalos como referencia para calcular y escalar los micronutrientes y reparto de grasas.`;
		}
	}

	const systemInstruction = buildSystemInstruction(foodType);

	const parts: GeminiPart[] = [];
	if (imageBase64) parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } });
	if (ingredientsImageBase64) parts.push({ inlineData: { mimeType: ingredientsImageMimeType, data: ingredientsImageBase64 } });
	parts.push({ text: userPrompt });

	try {
		const result = await callGemini({ ...geminiConfig(user.id), systemInstruction, parts, tag: 'ai-nutrition-label' });
		if (!result.ok) return Response.json({ error: result.error }, { status: result.status });

		const label = parseLabelJson(result.text);
		if (!label || (!label.perServing && !label.per100)) {
			return Response.json({ error: 'PARSE_FAILED' }, { status: 422 });
		}

		const sanitized = sanitizeLabelForFoodType(label, foodType);
		return Response.json({ label: sanitized, model: result.model });
	} catch (e) {
		console.error('[ai-nutrition-label] Unexpected error:', e);
		return Response.json({ error: 'INTERNAL_ERROR' }, { status: 500 });
	}
};
