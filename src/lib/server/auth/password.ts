import { hash, verify, type Options } from '@node-rs/argon2';

// OWASP-aligned Argon2id parameters (algorithm: 2 === Algorithm.Argon2id)
const ARGON2_OPTIONS: Options = {
	algorithm: 2,
	memoryCost: 19456, // 19 MiB
	timeCost: 2,
	parallelism: 1,
	outputLen: 32
};

let dummyHashPromise: Promise<string> | null = null;

function getDummyHash(): Promise<string> {
	if (!dummyHashPromise) {
		dummyHashPromise = hash('dummy-password-for-timing-equalization', ARGON2_OPTIONS);
	}
	return dummyHashPromise;
}

export function hashPassword(password: string): Promise<string> {
	return hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(hashed: string, password: string): Promise<boolean> {
	try {
		return await verify(hashed, password);
	} catch {
		return false;
	}
}

/**
 * Runs a full Argon2id verification against a dummy hash so login responses
 * take comparable time when the requested username does not exist.
 */
export async function verifyDummyPassword(password: string): Promise<void> {
	const dummy = await getDummyHash();
	await verifyPassword(dummy, password);
}
