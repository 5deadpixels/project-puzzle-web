import {
	JWT_ACCESS_SECRET,
	JWT_ACCESS_TTL_SECONDS,
	JWT_AUDIENCE,
	JWT_ISSUER,
	JWT_REFRESH_GRACE_MS,
	JWT_REFRESH_SECRET,
	JWT_REFRESH_TTL_SECONDS
} from '$app/env/private';

export interface AuthConfig {
	accessSecret: Uint8Array;
	refreshSecret: Uint8Array;
	accessTtlSeconds: number;
	refreshTtlSeconds: number;
	refreshGraceWindowMs: number;
	issuer: string;
	audience: string;
}

const encoder = new TextEncoder();

export function getAuthConfig(): AuthConfig {
	return {
		accessSecret: encoder.encode(JWT_ACCESS_SECRET),
		refreshSecret: encoder.encode(JWT_REFRESH_SECRET),
		accessTtlSeconds: JWT_ACCESS_TTL_SECONDS,
		refreshTtlSeconds: JWT_REFRESH_TTL_SECONDS,
		refreshGraceWindowMs: JWT_REFRESH_GRACE_MS,
		issuer: JWT_ISSUER,
		audience: JWT_AUDIENCE
	};
}
