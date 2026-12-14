const USERNAME_RE = /^[a-zA-Z0-9_-]{3,32}$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

export interface Credentials {
	username: string;
	password: string;
}

export async function parseCredentials(request: Request): Promise<Credentials | null> {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return null;
	}

	if (!body || typeof body !== 'object') {
		return null;
	}

	const { username, password } = body as { username?: unknown; password?: unknown };
	if (typeof username !== 'string' || typeof password !== 'string') {
		return null;
	}

	return {
		username: username.trim(),
		password
	};
}

export function validateRegistration(creds: Credentials): string | null {
	if (!USERNAME_RE.test(creds.username)) {
		return 'Username must be 3–32 characters and contain only letters, numbers, underscores, or hyphens.';
	}
	if (creds.password.length < MIN_PASSWORD_LENGTH) {
		return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
	}
	if (creds.password.length > MAX_PASSWORD_LENGTH) {
		return `Password must be at most ${MAX_PASSWORD_LENGTH} characters long.`;
	}
	return null;
}

export function validateLogin(creds: Credentials): string | null {
	if (!creds.username || !creds.password) {
		return 'Username and password are required.';
	}
	if (creds.password.length > MAX_PASSWORD_LENGTH) {
		return 'Invalid username or password.';
	}
	return null;
}
