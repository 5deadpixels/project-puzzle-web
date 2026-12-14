import { db } from '../../prisma/db';

export type Uuid = string;

export type User = NonNullable<Awaited<ReturnType<typeof db.orm.public.User.first>>>;
export type NewUser = Pick<User, 'username' | 'pwdhash'>;

function leaderboardQuery() {
	return db.orm.public.GameSession.where({ status: 'Completed' })
		.where((g) => g.durationMs.isNotNull())
		.select('id', 'userId', 'status', 'startedAt', 'expiresAt', 'completedAt', 'durationMs')
		.include('user', (u) => u.select('id', 'username'))
		.orderBy([(g) => g.durationMs.asc(), (g) => g.completedAt.asc()]);
}

export type GameSession = NonNullable<
	Awaited<ReturnType<ReturnType<typeof leaderboardQuery>['first']>>
>;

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
 * Fetches a user's completed game sessions ranked by fastest duration.
 * Returns a single session (or `null`) when `num === 1`, or an array when `num !== 1`.
 */
export async function getUserGames(userId: Uuid): Promise<GameSession | null>;
export async function getUserGames(userId: Uuid, num: 1): Promise<GameSession | null>;
export async function getUserGames(
	userId: Uuid,
	num: number
): Promise<GameSession | GameSession[] | null>;
export async function getUserGames(
	userId: Uuid,
	num = 1
): Promise<GameSession | GameSession[] | null> {
	const count = Math.floor(num);
	if (count <= 0) return [];

	const query = leaderboardQuery().where({ userId });
	if (count === 1) {
		return query.first();
	}

	return query.limit(count).all();
}

/**
 * Fetches completed game sessions across all users ranked by fastest duration for the leaderboard.
 * Returns a single session (or `null`) when `num === 1`, or an array when `num !== 1`.
 */
export async function getGames(): Promise<GameSession | null>;
export async function getGames(num: 1): Promise<GameSession | null>;
export async function getGames(num: number): Promise<GameSession | GameSession[] | null>;
export async function getGames(num = 1): Promise<GameSession | GameSession[] | null> {
	const count = Math.floor(num);
	if (count <= 0) return [];

	const query = leaderboardQuery();
	if (count === 1) {
		return query.first();
	}

	return query.limit(count).all();
}
