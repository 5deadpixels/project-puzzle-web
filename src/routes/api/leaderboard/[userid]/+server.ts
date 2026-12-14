import { json } from '@sveltejs/kit';
import { getTopGames } from '#lib/server/orm.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	if (!params.userid) {
		return json({ error: 'missing userid' }, { status: 400 });
	}
	const games = await getTopGames(20, params.userid);
	return json(games);
};