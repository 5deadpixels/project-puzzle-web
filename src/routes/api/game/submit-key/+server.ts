import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getActiveSession, submitSessionKey } from '#lib/server/game.ts';
import { SESSION_COOKIE } from '#lib/server/sessionStore.ts';

export const POST: RequestHandler = async ({ cookies, locals, request }) => {
	if (!locals.user) {
		return json({ ok: false, error: 'Unauthorized' }, { status: 401 });
	}

	const session = getActiveSession(cookies);
	if (!session) {
		return json({ ok: false, reason: 'EXPIRED' }, { status: 400 });
	}

	let key = '';
	try {
		const body = (await request.json()) as { key?: unknown };
		if (typeof body.key === 'string') {
			key = body.key;
		}
	} catch {
		return json({ ok: false, reason: 'WRONG_KEY' }, { status: 400 });
	}

	const result = submitSessionKey(session, key);
	if (result.ok || result.reason === 'EXPIRED') {
		cookies.delete(SESSION_COOKIE, { path: '/' });
	}

	return json(result);
};
