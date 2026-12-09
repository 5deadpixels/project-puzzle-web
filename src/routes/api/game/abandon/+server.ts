import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { SESSION_COOKIE, deleteSession } from '#lib/server/sessionStore.ts';

export const POST: RequestHandler = ({ cookies }) => {
	const existingId = cookies.get(SESSION_COOKIE);
	if (existingId) {
		deleteSession(existingId);
		cookies.delete(SESSION_COOKIE, { path: '/' });
	}

	return json({ ok: true });
};
