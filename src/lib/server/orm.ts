import { and, or } from '@prisma/orm-postgres/orm-client';
import { db } from '../../prisma/db';

export type Uuid = string;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type User = NonNullable<Awaited<ReturnType<typeof db.orm.public.User.first>>>;
export type NewUser = Pick<User, 'username' | 'pwdhash'>;

function completedGamesQuery() {
	return db.orm.public.GameSession.where({ status: 'Completed' }).where((g) =>
		g.durationMs.isNotNull()
	);
}

function leaderboardQuery() {
	return completedGamesQuery()
		.select('id', 'userId', 'status', 'startedAt', 'expiresAt', 'completedAt', 'durationMs')
		.include('user', (u) => u.select('id', 'username'))
		.orderBy([(g) => g.durationMs.asc(), (g) => g.completedAt.asc()]);
}

export type LeaderboardQuery = ReturnType<typeof leaderboardQuery>;

export type GameSession = NonNullable<Awaited<ReturnType<LeaderboardQuery['first']>>>;

export type RankedGameSession = GameSession & { rank: number };

export type GamePlacement = {
	globalRank: number;
	totalRuns: number;
	personalRank: number;
	personalTotalRuns: number;
	isPersonalBest: boolean;
	entries: RankedGameSession[];
};

export type CompletedGameInput = {
	userId: Uuid;
	secretKey: string;
	slugSecret: string;
	startedAt: Date;
	expiresAt: Date;
	completedAt: Date;
	durationMs: number;
};

/**
 * Registers a new user. Returns `true` if the user was created, or `false` if the username is already taken.
 */
export async function registerNewUser(user: NewUser): Promise<boolean> {
	const inserted = await db.orm.public.User.createAndCount(
		[{ username: user.username, pwdhash: user.pwdhash }],
		{ onConflict: 'skip', conflictOn: ['username'] }
	);

	return inserted > 0;
}

/**
 * Looks up a user by username, returning `null` if no matching user exists.
 */
export async function getUser(username: string): Promise<User | null> {
	return db.orm.public.User.where({ username }).first();
}

/**
 * Persists a newly completed game session and returns its database ID.
 */
export async function recordCompletedGame(input: CompletedGameInput): Promise<{ id: Uuid }> {
	const created = await db.orm.public.GameSession.select('id').create({
		userId: input.userId,
		status: 'Completed',
		secretKey: input.secretKey,
		slugSecret: input.slugSecret,
		startedAt: input.startedAt,
		expiresAt: input.expiresAt,
		completedAt: input.completedAt,
		durationMs: Math.max(0, Math.round(input.durationMs))
	});

	return { id: created.id };
}

/**
 * Looks up a single completed game session by ID (including its player).
 */
export async function getCompletedGame(gameId: Uuid): Promise<GameSession | null> {
	if (!UUID_RE.test(gameId)) {
		return null;
	}

	return leaderboardQuery().where({ id: gameId }).first();
}

// gets top <limit> games (for optionally userid)
// this has an awkward (undefined, limit) call if you want to explicitly use the default
// can be fixed with a new struct
export async function getTopGames(limit: number = 1, userId?: Uuid): Promise<GameSession[]> {
	const count = Math.floor(limit);
	if (count <= 0) {
		return [];
	}

	const baseQuery = leaderboardQuery();
	const userQuery = userId ? baseQuery.where({ userId }) : baseQuery;

	return userQuery.limit(count).all();
}

function countGamesAhead(
	durationMs: number,
	completedAt: Date | null,
	userId?: Uuid
): Promise<{ count: number }> {
	const base = userId ? completedGamesQuery().where({ userId }) : completedGamesQuery();

	return base
		.where((g) =>
			completedAt
				? or(
						g.durationMs.lt(durationMs),
						and(g.durationMs.eq(durationMs), g.completedAt.lt(completedAt))
					)
				: g.durationMs.lt(durationMs)
		)
		.aggregate((agg) => ({ count: agg.count() }));
}

/**
 * Computes global & personal leaderboard standing for a completed run and returns
 * the top global runs (with the run appended at its true rank if outside topLimit).
 */
export async function getGamePlacement(
	game: GameSession,
	topLimit: number = 10
): Promise<GamePlacement> {
	const durationMs = game.durationMs ?? 0;
	const completedAt = game.completedAt;

	const [aheadGlobal, totalGlobal, aheadPersonal, totalPersonal, topGames] = await Promise.all([
		countGamesAhead(durationMs, completedAt),
		completedGamesQuery().aggregate((agg) => ({ count: agg.count() })),
		countGamesAhead(durationMs, completedAt, game.userId),
		completedGamesQuery()
			.where({ userId: game.userId })
			.aggregate((agg) => ({ count: agg.count() })),
		getTopGames(topLimit)
	]);

	const globalRank = aheadGlobal.count + 1;
	const totalRuns = totalGlobal.count;
	const personalRank = aheadPersonal.count + 1;
	const personalTotalRuns = totalPersonal.count;

	const entries: RankedGameSession[] = topGames.map((entry, idx) => ({
		...entry,
		rank: idx + 1
	}));

	if (!entries.some((entry) => entry.id === game.id)) {
		entries.push({
			...game,
			rank: Math.max(globalRank, entries.length + 1)
		});
	}

	return {
		globalRank,
		totalRuns,
		personalRank,
		personalTotalRuns,
		isPersonalBest: personalRank === 1,
		entries
	};
}
