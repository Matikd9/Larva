import { db } from '#lib/db';
import { users } from '#lib/db/schema';
import { eq } from 'drizzle-orm';

export const DEFAULT_GEMINI_MODEL = 'gemini-flash-lite-latest';
const RETIRED_MODELS = ['gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-2.5-flash-lite'];
const FALLBACK_MODELS = [DEFAULT_GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-3.5-flash', 'gemini-2.5-flash'];

export type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };
export type AiResult =
	| { ok: true; text: string; model: string }
	| { ok: false; error: 'NO_API_KEY' | 'AI_TIMEOUT' | 'AI_CALL_FAILED'; status: number };

/** The user's Gemini key (else the server's GEMINI_API_KEY) and model, with retired models upgraded. */
export function geminiConfig(userId: string): { apiKey: string; model: string } {
	let settings: Record<string, unknown> = {};
	try { settings = JSON.parse(db.select({ settings: users.settings }).from(users).where(eq(users.id, userId)).get()?.settings ?? '{}'); } catch { /* defaults */ }
	const saved = typeof settings.aiGeminiModel === 'string' ? settings.aiGeminiModel.trim() : '';
	const apiKey = typeof settings.aiGeminiApiKey === 'string' && settings.aiGeminiApiKey.trim() ? settings.aiGeminiApiKey : process.env.GEMINI_API_KEY ?? '';
	return { apiKey: apiKey.trim(), model: saved && !RETIRED_MODELS.includes(saved) ? saved : DEFAULT_GEMINI_MODEL };
}

/**
 * Asks Gemini for JSON. Tries the chosen model, then the fallbacks; per model it retries without the
 * thinking option a model rejects. Stops early on an invalid key.
 */
export async function callGemini(opts: { apiKey: string; model: string; systemInstruction: string; parts: GeminiPart[]; tag: string }): Promise<AiResult> {
	if (!opts.apiKey) return { ok: false, error: 'NO_API_KEY', status: 400 };
	let status = 502;
	let timedOut = false;
	for (const model of [opts.model, ...FALLBACK_MODELS].filter((m, i, all) => m && all.indexOf(m) === i)) {
		const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
		const newer = model.includes('gemini-3') || model.includes('gemini-4') || model.includes('latest');
		const thinking = { primary: newer ? { thinkingLevel: 'LOW' } : { thinkingBudget: 0 }, alternate: newer ? { thinkingBudget: 0 } : { thinkingLevel: 'LOW' } };
		const request = (mode: 'primary' | 'alternate' | 'none', timeout: number) => fetch(url, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', 'x-goog-api-key': opts.apiKey },
			signal: AbortSignal.timeout(timeout),
			body: JSON.stringify({
				systemInstruction: { parts: [{ text: opts.systemInstruction }] },
				contents: [{ role: 'user', parts: opts.parts }],
				generationConfig: { responseMimeType: 'application/json', temperature: 0.1, maxOutputTokens: 2048, ...(mode !== 'none' ? { thinkingConfig: thinking[mode] } : {}) }
			})
		});

		let res: Response;
		try {
			res = await request('primary', 15_000);
		} catch (err) {
			console.warn(`[${opts.tag}] Timeout or network error on Gemini model ${model}:`, err);
			timedOut = true;
			continue;
		}
		if (res.status === 400 && /thinking|budget|level/i.test(await res.clone().text().catch(() => ''))) {
			try {
				res = await request('alternate', 12_000);
				if (res.status === 400) res = await request('none', 12_000);
			} catch (err) {
				console.warn(`[${opts.tag}] Retry error:`, err);
			}
		}
		if (res.ok) {
			const data = await res.json().catch(() => null);
			const parts = data?.candidates?.[0]?.content?.parts;
			const text = Array.isArray(parts) ? ((parts.find((p: { text?: string; thought?: boolean }) => p.text && !p.thought) ?? parts[0])?.text ?? '') : '';
			if (text) return { ok: true, text, model };
		}
		const body = await res.text().catch(() => '');
		console.warn(`[${opts.tag}] Gemini error on model ${model} (${res.status}):`, body);
		status = res.status;
		timedOut = false;
		if (res.status === 400 && (body.includes('API_KEY_INVALID') || body.includes('API key not valid'))) break;
	}
	if (timedOut) return { ok: false, error: 'AI_TIMEOUT', status: 504 };
	return { ok: false, error: 'AI_CALL_FAILED', status: status >= 400 && status < 600 ? status : 502 };
}

/** Image data URL or bare base64 → bare base64, or null. */
export const stripDataUrl = (value: string | undefined) => value?.replace(/^data:image\/[a-zA-Z+]+;base64,/, '').trim() || null;
