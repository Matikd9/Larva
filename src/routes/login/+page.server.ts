import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => ({
	prefillUsername: url.searchParams.get('u') ?? ''
});
