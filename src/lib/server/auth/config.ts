import {
	JWT_AUDIENCE,
	JWT_ISSUER,
	JWT_SECRET,
	JWT_SLIDING_THRESHOLD_SECONDS,
	JWT_TTL_SECONDS
} from '$app/env/private';

export interface AuthConfig {
	secret: Uint8Array;
	ttlSeconds: number;
	slidingThresholdSeconds: number;
	issuer: string;
	audience: string;
}

const encoder = new TextEncoder();

export function getAuthConfig(): AuthConfig {
	return {
		secret: encoder.encode(JWT_SECRET),
		ttlSeconds: JWT_TTL_SECONDS,
		slidingThresholdSeconds: JWT_SLIDING_THRESHOLD_SECONDS,
		issuer: JWT_ISSUER,
		audience: JWT_AUDIENCE
	};
}
