
import type { RequestHandler } from './$types';
import { authGuard } from '#lib/auth/middleware';
import { db } from '#lib/db';
import { recipes, recipeShares, users } from '#lib/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { sendPushToUser } from '#lib/server/pushNotifications';
import { randomUUID } from 'crypto';
import * as m from '#lib/paraglide/messages';
import { checkRateLimit } from '#lib/server/loginRateLimit';

export const POST: RequestHandler = async (event) => {
	const { error, user } = authGuard(event);
	if (error) return error;

	const recipe = db.select().from(recipes)
		.where(and(eq(recipes.id, event.params.id), eq(recipes.userId, user!.id)))
		.get();
	if (!recipe) return Response.json({ error: 'Not found' }, { status: 404 });

	let body: { username?: string };
	try {
		body = await event.request.json();
	} catch {
		return Response.json({ error: 'Invalid request' }, { status: 400 });
	}
	const { username } = body;
	if (!username?.trim()) return Response.json({ error: 'Username required' }, { status: 400 });
	// "User not found" stays explicit so typos are visible; the limit stops probing for usernames.
	if (!checkRateLimit(`share:${user!.id}`, 20)) return Response.json({ error: 'rate_limited' }, { status: 429 });

	try {
		const target = db.select().from(users)
			.where(sql`lower(${users.username}) = lower(${username.trim()})`)
			.get();
		if (!target) return Response.json({ error: 'User not found' }, { status: 404 });
		if (target.id === user!.id) return Response.json({ error: 'You cannot share a recipe with yourself' }, { status: 400 });

		// Check for existing pending share
		const existing = db.select().from(recipeShares)
			.where(and(
				eq(recipeShares.recipeId, event.params.id),
				eq(recipeShares.receiverId, target.id),
				eq(recipeShares.status, 'pending')
			)).get();
		if (existing) return Response.json({ error: 'Bereits geteilt – warte auf Antwort' }, { status: 409 });

		db.insert(recipeShares).values({
			id: randomUUID(),
			senderId: user!.id,
			receiverId: target.id,
			recipeId: event.params.id,
			status: 'pending',
			createdAt: Date.now()
		}).run();

		await sendPushToUser(target.id, {
			title: `Groly – ${user!.username}`,
			body: m.recipe_share_push_body({ sender: user!.username, recipe: recipe.title }),
			url: '/rezepte'
		});

		return Response.json({ ok: true }, { status: 201 });
	} catch (e) {
		console.error('POST /api/recipes/[id]/share error:', e);
		return Response.json({ error: 'Sharing failed' }, { status: 500 });
	}
};
