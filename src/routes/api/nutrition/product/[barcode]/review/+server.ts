import type { RequestHandler } from './$types';
import { authGuard } from '#lib/auth/middleware';
import { checkRateLimit } from '#lib/server/loginRateLimit';
import { callGemini, geminiConfig } from '#lib/server/aiClient';
import { lookupProduct } from '#lib/server/nutrition';
import { REVIEW_SYSTEM_INSTRUCTION, hasReviewData, parseReview, reviewPrompt, saveReview, storedReview } from '#lib/server/productReview';

/** Returns the shared AI review of a product, asking Gemini only when none is stored, it is outdated or `regenerate` is set. */
export const POST: RequestHandler = async (event) => {
	const { error, user } = authGuard(event);
	if (error || !user) return error ?? Response.json({ error: 'Unauthorized' }, { status: 401 });

	const body = await event.request.json().catch(() => ({})) as { regenerate?: boolean };
	const product = await lookupProduct(event.params.barcode);
	if (!product) return Response.json({ error: 'not_found' }, { status: 404 });

	const stored = storedReview(product);
	if (stored && !stored.stale && !body.regenerate) return Response.json(stored);
	if (!hasReviewData(product)) return Response.json({ error: 'insufficient_data' }, { status: 400 });
	// Shares the per-user budget with the other AI endpoints: each call can bill the server's own key.
	if (!checkRateLimit(`ai:${user.id}`, 30)) return Response.json({ error: 'rate_limited' }, { status: 429 });

	try {
		const result = await callGemini({ ...geminiConfig(user.id), systemInstruction: REVIEW_SYSTEM_INSTRUCTION, parts: [{ text: reviewPrompt(product) }], tag: 'product-review' });
		if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
		const review = parseReview(result.text);
		if (!review) return Response.json({ error: 'JSON_PARSE_FAILED' }, { status: 502 });
		return Response.json(saveReview(product, review, result.model, user.id));
	} catch (e) {
		console.error('[product-review] Unexpected error:', e);
		return Response.json({ error: 'INTERNAL_ERROR' }, { status: 500 });
	}
};
