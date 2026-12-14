import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { setAuthCookie } from '#lib/server/auth/cookies.ts';
import { hashPassword } from '#lib/server/auth/password.ts';
import { signAuthToken } from '#lib/server/auth/tokens.ts';
import { parseCredentials, validateRegistration } from '#lib/server/auth/validation.ts';
import { getUser, registerNewUser } from '#lib/server/orm.ts';

export const POST: RequestHandler = async ({ cookies, request, url }) => {
	const creds = await parseCredentials(request);
	if (!creds) {
		return json({ error: 'Invalid request body.' }, { status: 400 });
	}

	const validationError = validateRegistration(creds);
	if (validationError) {
		return json({ error: validationError }, { status: 400 });
	}

	const pwdhash = await hashPassword(creds.password);
	const created = await registerNewUser({
		username: creds.username,
		pwdhash
	});

	if (!created) {
		return json({ error: 'Username is already taken.' }, { status: 409 });
	}

	const user = await getUser(creds.username);
	if (!user) {
		return json({ error: 'Failed to load created user.' }, { status: 500 });
	}

	const authUser = { id: user.id, username: user.username };
	const token = await signAuthToken(authUser);
	setAuthCookie(cookies, url, token);

	return json({ user: authUser }, { status: 201 });
};
