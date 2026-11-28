import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isAppIcon } from '#lib/appIcon';
import { iconInstallPage } from '#lib/server/iconInstallPage';

export const GET: RequestHandler = ({ params, request, url }) => {
	if (!isAppIcon(params.variant)) error(404, 'Not found');
	const platform = url.searchParams.get('platform');
	const android = platform === 'android' || (platform !== 'ios' && /android/i.test(request.headers.get('user-agent') ?? ''));
	return new Response(iconInstallPage(params.variant, android, import.meta.env.PROD), {
		headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Language': 'en', 'Cache-Control': 'no-store' }
	});
};
