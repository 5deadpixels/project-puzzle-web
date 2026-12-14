import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { setAuthCookie } from '#lib/server/auth/cookies.ts';
import { verifyDummyPassword, verifyPassword } from '#lib/server/auth/password.ts';
import { signAuthToken } from '#lib/server/auth/tokens.ts';
import { parseCredentials, validateLogin } from '#lib/server/auth/validation.ts';
import { getUser } from '#lib/server/orm.ts';

const INVALID_CREDENTIALS_ERROR = 'Invalid username or password.';

export const POST: RequestHandler = async ({ cookies, request, url }) => {
	const creds = await parseCredentials(request);
	if (!creds) {
		return json({ error: 'Invalid request body.' }, { status: 400 });
	}

	const validationError = validateLogin(creds);
	if (validationError) {
		const status = validationError === INVALID_CREDENTIALS_ERROR ? 401 : 400;
		return json({ error: validationError }, { status });
	}

	const user = await getUser(creds.username);
	if (!user) {
		await verifyDummyPassword(creds.password);
		return json({ error: INVALID_CREDENTIALS_ERROR }, { status: 401 });
	}

	const valid = await verifyPassword(user.pwdhash, creds.password);
	if (!valid) {
		return json({ error: INVALID_CREDENTIALS_ERROR }, { status: 401 });
	}

	const authUser = { id: user.id, username: user.username };
	const token = await signAuthToken(authUser);
	setAuthCookie(cookies, url, token);

	return json({ user: authUser });
};
