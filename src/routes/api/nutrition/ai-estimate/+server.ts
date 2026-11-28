import type { RequestHandler } from './$types';
import { authGuard } from '#lib/auth/middleware';
import { checkRateLimit } from '#lib/server/loginRateLimit';
import { callGemini, geminiConfig, stripDataUrl, type GeminiPart } from '#lib/server/aiClient';
import {
	buildEstimateSystemInstruction,
	sanitizeEstimatedItem,
	type RawAiItem
} from '#lib/server/aiEstimateUtils';

const SYSTEM_INSTRUCTION = buildEstimateSystemInstruction();

export const POST: RequestHandler = async (event) => {
	const { error, user } = authGuard(event);
	if (error || !user) return error ?? Response.json({ error: 'Unauthorized' }, { status: 401 });
	// Each call can bill the server's own Gemini key and try several models.
	if (!checkRateLimit(`ai:${user.id}`, 30)) return Response.json({ error: 'rate_limited' }, { status: 429 });

	let body: { text?: string; imageBase64?: string; imageMimeType?: string };
	try {
		body = await event.request.json();
	} catch (e) {
		console.error('[ai-estimate] Failed to parse JSON body:', e);
		return Response.json({ error: 'invalid_json' }, { status: 400 });
	}

	const promptText = (body.text ?? '').trim();
	const imageBase64 = stripDataUrl(body.imageBase64);
	if (!promptText && !imageBase64) return Response.json({ error: 'text_or_image_required' }, { status: 400 });

	const parts: GeminiPart[] = [];
	if (imageBase64) parts.push({ inlineData: { mimeType: body.imageMimeType || 'image/jpeg', data: imageBase64 } });
	parts.push({ text: promptText || 'Identifica y estima nutricionalmente todos los alimentos presentes en esta foto.' });

	try {
		const result = await callGemini({ ...geminiConfig(user.id), systemInstruction: SYSTEM_INSTRUCTION, parts, tag: 'ai-estimate' });
		if (!result.ok) return Response.json({ error: result.error }, { status: result.status });

		let parsed: { items?: RawAiItem[] };
		try {
			parsed = JSON.parse(result.text.trim().replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```$/, '').trim());
		} catch {
			return Response.json({ error: 'JSON_PARSE_FAILED' }, { status: 502 });
		}

		const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
		if (rawItems.length === 0) return Response.json({ error: 'NO_ITEMS_FOUND' }, { status: 400 });
		return Response.json({ items: rawItems.map((item, idx) => sanitizeEstimatedItem(item, idx)) });
	} catch (e) {
		console.error('[ai-estimate] Unexpected error:', e);
		return Response.json({ error: 'INTERNAL_ERROR' }, { status: 500 });
	}
};
