import type { Cookies } from '@sveltejs/kit';
import { getAuthConfig } from './config';

export const AUTH_COOKIE = 'auth_token';

export function setAuthCookie(cookies: Cookies, url: URL, token: string): void {
	const { ttlSeconds } = getAuthConfig();

	cookies.set(AUTH_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge: ttlSeconds
	});
}

export function clearAuthCookie(cookies: Cookies): void {
	cookies.delete(AUTH_COOKIE, { path: '/' });
}
