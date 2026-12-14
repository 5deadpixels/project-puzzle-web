import type { PageServerLoad } from './$types';
import { getActiveSession, getWiki1Slug } from '#lib/server/game.ts';
import { discoverSites } from '#lib/server/sites.ts';

export const load: PageServerLoad = ({ cookies, locals }) => {
	const session = locals.user ? getActiveSession(cookies) : null;
	const pool = discoverSites();
	const payloadSiteCount = pool.filter((s) => !s.offline && s.payloadSlotCount > 0).length;

	return {
		hasActiveSession: Boolean(session),
		wiki1Slug: session ? getWiki1Slug(session) : null,
		siteCount: pool.length,
		payloadSiteCount
	};
};
