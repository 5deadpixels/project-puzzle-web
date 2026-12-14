import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { SESSION_COOKIE, deleteSession } from '#lib/server/sessionStore.ts';

export const POST: RequestHandler = ({ cookies, locals }) => {
	if (!locals.user) {
		return json({ ok: false, error: 'Unauthorized' }, { status: 401 });
	}

	const existingId = cookies.get(SESSION_COOKIE);
	if (existingId) {
		deleteSession(existingId);
		cookies.delete(SESSION_COOKIE, { path: '/' });
	}

	return json({ ok: true });
};
