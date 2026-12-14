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

export type LeaderboardQuery = ReturnType<typeof leaderboardQuery>

export type GameSession = NonNullable<
	Awaited<ReturnType<LeaderboardQuery['first']>>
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

// gets top <limit> games (for optionally userid)
// this has an awkward (undefined, limit) call if you want to explicitly use the default
// can be fixed with a new struct
export async function getTopGames(limit: number = 1, userId?: Uuid): Promise<GameSession[]> {
  const count = Math.floor(limit);
  if (count <= 0) { return []; }

  const baseQuery = leaderboardQuery();
  const userQuery = userId ? baseQuery.where({ userId }) : baseQuery;

  return userQuery.limit(count).all();
}
