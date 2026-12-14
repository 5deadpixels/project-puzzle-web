import { json } from '@sveltejs/kit';
import { getTopGames } from '#lib/server/orm.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const games = await getTopGames(20);
	return json(games);
};