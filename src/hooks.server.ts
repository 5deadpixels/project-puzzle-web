import type { Handle } from '@sveltejs/kit/hooks';
import { AUTH_COOKIE, clearAuthCookie, setAuthCookie } from '#lib/server/auth/cookies.ts';
import { signAuthToken, verifyAuthToken } from '#lib/server/auth/tokens.ts';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;

	const token = event.cookies.get(AUTH_COOKIE);
	if (token) {
		const verified = await verifyAuthToken(token);
		if (verified) {
			event.locals.user = verified.user;

			if (verified.shouldRefresh && event.url.pathname !== '/api/auth/logout') {
				const freshToken = await signAuthToken(verified.user);
				setAuthCookie(event.cookies, event.url, freshToken);
			}
		} else {
			clearAuthCookie(event.cookies);
		}
	}

	return resolve(event);
};
