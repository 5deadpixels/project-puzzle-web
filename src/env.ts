import { dev } from "$app/env";
import { defineEnvVars } from "@sveltejs/kit/env";

const MIN_SECRET_LENGTH = 32;

function secretSchema(name: string, devFallback: string) {
  return (value: string | undefined): string => {
    const trimmed = value?.trim();
    if (trimmed && trimmed.length >= MIN_SECRET_LENGTH) {
      return trimmed;
    }
    if (trimmed && trimmed.length < MIN_SECRET_LENGTH) {
      throw new Error(
        `${name} must be at least ${MIN_SECRET_LENGTH} characters long.`,
      );
    }
    if (dev) {
      return devFallback;
    }
    throw new Error(
      `Missing ${name}. Set a secret of at least ${MIN_SECRET_LENGTH} characters in environment variables.`,
    );
  };
}

function positiveIntSchema(name: string, fallback: number) {
  return (value: string | undefined): number => {
    if (value === undefined || value.trim() === "") return fallback;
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
  JWT_SECRET: {
    description: "HMAC signing secret for auth JWTs (min 32 chars).",
    schema: secretSchema(
      "JWT_SECRET",
      "dev-only-jwt-secret-change-in-production-32bytes",
    ),
  },
  JWT_TTL_SECONDS: {
    description: "Auth JWT lifetime in seconds (default 86400 = 24 hours).",
    schema: positiveIntSchema("JWT_TTL_SECONDS", 24 * 60 * 60),
  },
  JWT_SLIDING_THRESHOLD_SECONDS: {
    description:
      "Reissue auth JWT when remaining lifetime falls below this many seconds (default 43200 = 12 hours).",
    schema: positiveIntSchema("JWT_SLIDING_THRESHOLD_SECONDS", 12 * 60 * 60),
  },
  JWT_ISSUER: {
    description: "JWT iss claim value.",
    schema: nonEmptyStringSchema("shadownet-puzzle"),
  },
  JWT_AUDIENCE: {
    description: "JWT aud claim value.",
    schema: nonEmptyStringSchema("shadownet-web"),
  },
  DATABASE_URL: {
    description: "PostgreSQL connection URL.",
    schema: nonEmptyStringSchema(
      "postgresql://postgres:postgres@localhost:5432/puzzle",
    ),
  },
  DEMO: {
    description:
      "When set to '1', prints key locations and all 3 wiki links on game start.",
    schema: (value: string | undefined): boolean => value?.trim() === "1",
  },
});
