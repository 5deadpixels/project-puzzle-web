import { json, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createGameSession, getWiki1Slug } from '#lib/server/game.ts';
import { SESSION_COOKIE, deleteSession } from '#lib/server/sessionStore.ts';

export const POST: RequestHandler = ({ cookies, locals, request, url }) => {
	if (!locals.user) {
		if (request.headers.get('accept')?.includes('application/json')) {
			return json({ error: 'Unauthorized' }, { status: 401 });
		}
		redirect(303, '/login');
	}

	const existingId = cookies.get(SESSION_COOKIE);
	if (existingId) {
		deleteSession(existingId);
	}

	const session = createGameSession(url.origin);
	const wiki1Url = `/w/${getWiki1Slug(session)}`;

	cookies.set(SESSION_COOKIE, session.id, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge: 60 * 35
	});

	if (request.headers.get('accept')?.includes('application/json')) {
		return json({ wiki1Url });
	}

	redirect(303, wiki1Url);
};
