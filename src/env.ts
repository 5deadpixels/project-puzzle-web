import { dev } from '$app/env';
import { defineEnvVars } from '@sveltejs/kit/env';

const MIN_SECRET_LENGTH = 32;

function secretSchema(name: string, devFallback: string) {
	return (value: string | undefined): string => {
		const trimmed = value?.trim();
		if (trimmed && trimmed.length >= MIN_SECRET_LENGTH) {
			return trimmed;
		}
		if (trimmed && trimmed.length < MIN_SECRET_LENGTH) {
			throw new Error(`${name} must be at least ${MIN_SECRET_LENGTH} characters long.`);
		}
		if (dev) {
			return devFallback;
		}
		throw new Error(
			`Missing ${name}. Set a secret of at least ${MIN_SECRET_LENGTH} characters in environment variables.`
		);
	};
}

function positiveIntSchema(name: string, fallback: number) {
	return (value: string | undefined): number => {
		if (value === undefined || value.trim() === '') return fallback;
		const parsed = Number(value);
		if (!Number.isInteger(parsed) || parsed <= 0) {
			throw new Error(`${name} must be a positive integer.`);
		}
		return parsed;
	};
}

function nonEmptyStringSchema(fallback: string) {
	return (value: string | undefined): string => {
		const trimmed = value?.trim();
		return trimmed ? trimmed : fallback;
	};
}

export const variables = defineEnvVars({
	JWT_ACCESS_SECRET: {
		description: 'HMAC signing secret for short-lived JWT access tokens (min 32 chars).',
		schema: secretSchema(
			'JWT_ACCESS_SECRET',
			'dev-only-access-secret-change-in-production-32bytes'
		)
	},
	JWT_REFRESH_SECRET: {
		description: 'HMAC signing secret for JWT refresh tokens (min 32 chars, distinct from access).',
		schema: secretSchema(
			'JWT_REFRESH_SECRET',
			'dev-only-refresh-secret-change-in-production-32bytes'
		)
	},
	JWT_ACCESS_TTL_SECONDS: {
		description: 'Access token lifetime in seconds (default 900 = 15 minutes).',
		schema: positiveIntSchema('JWT_ACCESS_TTL_SECONDS', 15 * 60)
	},
	JWT_REFRESH_TTL_SECONDS: {
		description: 'Refresh token lifetime in seconds (default 604800 = 7 days).',
		schema: positiveIntSchema('JWT_REFRESH_TTL_SECONDS', 7 * 24 * 60 * 60)
	},
	JWT_REFRESH_GRACE_MS: {
		description: 'Grace window in ms for concurrent requests using a just-rotated refresh token.',
		schema: positiveIntSchema('JWT_REFRESH_GRACE_MS', 10_000)
	},
	JWT_ISSUER: {
		description: 'JWT iss claim value.',
		schema: nonEmptyStringSchema('shadownet-puzzle')
	},
	JWT_AUDIENCE: {
		description: 'JWT aud claim value.',
		schema: nonEmptyStringSchema('shadownet-web')
	}
});
