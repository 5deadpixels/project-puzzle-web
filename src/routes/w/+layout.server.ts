import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { getActiveSession, getWiki1Slug } from '#lib/server/game.ts';

export const load: LayoutServerLoad = ({ cookies, locals }) => {
	if (!locals.user) {
		redirect(303, '/login');
	}

	const session = getActiveSession(cookies);
	if (!session) {
		redirect(303, '/');
	}

	return {
		expiresAt: session.expiresAt,
		startedAt: session.startedAt,
		wiki1Slug: getWiki1Slug(session),
		bookmark: session.bookmark ?? null
	};
};
