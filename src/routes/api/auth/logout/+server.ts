import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { clearAuthCookie } from '#lib/server/auth/cookies.ts';

export const POST: RequestHandler = ({ cookies }) => {
	clearAuthCookie(cookies);
	return json({ ok: true });
};
