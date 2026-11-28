import type { RequestHandler } from './$types';
import { authGuard } from '#lib/auth/middleware';
import { buildUserExport } from '#lib/server/userExport';

export const GET: RequestHandler = async (event) => {
	const { error, user } = authGuard(event);
	if (error) return error;
	const date = new Date().toISOString().slice(0, 10);
	return new Response(buildUserExport(user!.id) as BodyInit, {
		headers: {
			'Content-Type': 'application/zip',
			'Content-Disposition': `attachment; filename="larva-export-${date}.zip"`,
			'Cache-Control': 'no-store'
		}
	});
};
