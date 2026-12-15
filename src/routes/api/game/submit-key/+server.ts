import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getActiveSession, submitSessionKey } from '#lib/server/game.ts';
import { recordCompletedGame } from '#lib/server/orm.ts';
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
	if (result.ok) {
		const completedAt = new Date(session.completedAt ?? Date.now());
		const { id: gameId } = await recordCompletedGame({
			userId: locals.user.id,
			secretKey: session.secretKey,
			slugSecret: session.slugSecret,
			startedAt: new Date(session.startedAt),
			expiresAt: new Date(session.expiresAt),
			completedAt,
			durationMs: result.durationMs
		});

		cookies.delete(SESSION_COOKIE, { path: '/' });
		return json({ ok: true, gameId, durationMs: result.durationMs });
	}

	if (result.reason === 'EXPIRED') {
		cookies.delete(SESSION_COOKIE, { path: '/' });
	}

	return json(result);
};
