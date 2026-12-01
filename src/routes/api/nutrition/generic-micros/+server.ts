import type { RequestHandler } from './$types';
import { authGuard } from '#lib/auth/middleware';
import { db } from '#lib/db';
import { genericFoods, genericFoodMicros } from '#lib/db/schema';
import { eq } from 'drizzle-orm';
import { stringifyMicrosJson, type EssentialMicros } from '#lib/micronutrients';

/** Saves estimated micros (per 100 g) for a generic food so every user gets them without another AI call. */
export const PUT: RequestHandler = async (event) => {
	const { error, user } = authGuard(event);
	if (error || !user) return error ?? Response.json({ error: 'Unauthorized' }, { status: 401 });

	let body: { genericFoodId?: unknown; micros?: EssentialMicros; model?: unknown };
	try {
		body = await event.request.json();
	} catch {
		return Response.json({ error: 'invalid_json' }, { status: 400 });
	}
	const genericFoodId = typeof body.genericFoodId === 'string' ? body.genericFoodId : '';
	if (!db.select({ id: genericFoods.id }).from(genericFoods).where(eq(genericFoods.id, genericFoodId)).get()) {
		return Response.json({ error: 'not_found' }, { status: 404 });
	}
	const microsJson = stringifyMicrosJson(body.micros);
	if (!microsJson) return Response.json({ error: 'micros_required' }, { status: 400 });
	const model = typeof body.model === 'string' && body.model.trim() ? body.model.trim().slice(0, 100) : null;

	const row = { microsJson, model, updatedBy: user.id, updatedAt: Date.now() };
	db.insert(genericFoodMicros).values({ genericFoodId, ...row })
		.onConflictDoUpdate({ target: genericFoodMicros.genericFoodId, set: row }).run();
	return Response.json({ ok: true, estimate: { model, updatedAt: row.updatedAt } });
};
