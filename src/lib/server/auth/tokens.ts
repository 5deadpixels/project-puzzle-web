import { SignJWT, jwtVerify } from 'jose';
import { getAuthConfig } from './config';

export type AuthUser = NonNullable<App.Locals['user']>;

export interface VerifiedAuthToken {
	user: AuthUser;
	exp: number;
	shouldRefresh: boolean;
}

const JWT_ALG = 'HS256';

export async function signAuthToken(user: AuthUser): Promise<string> {
	const config = getAuthConfig();
	const nowSec = Math.floor(Date.now() / 1000);

	return new SignJWT({ username: user.username })
		.setProtectedHeader({ alg: JWT_ALG })
		.setSubject(user.id)
		.setIssuer(config.issuer)
		.setAudience(config.audience)
		.setIssuedAt(nowSec)
		.setExpirationTime(nowSec + config.ttlSeconds)
		.sign(config.secret);
}

export async function verifyAuthToken(token: string): Promise<VerifiedAuthToken | null> {
	const config = getAuthConfig();

	try {
		const { payload } = await jwtVerify(token, config.secret, {
			algorithms: [JWT_ALG],
			issuer: config.issuer,
			audience: config.audience
		});

		if (
			typeof payload.sub !== 'string' ||
			!payload.sub ||
			typeof payload.username !== 'string' ||
			!payload.username ||
			typeof payload.exp !== 'number'
		) {
			return null;
		}

		const nowSec = Math.floor(Date.now() / 1000);
		const remainingSeconds = payload.exp - nowSec;

		return {
			user: {
				id: payload.sub,
				username: payload.username
			},
			exp: payload.exp,
			shouldRefresh: remainingSeconds < config.slidingThresholdSeconds
		};
	} catch {
		return null;
	}
}
