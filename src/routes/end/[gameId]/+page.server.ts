import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getCompletedGame, getGamePlacement } from '#lib/server/orm.ts';

export const load: PageServerLoad = async ({ params, locals }) => {
	const game = await getCompletedGame(params.gameId);
	if (!game) {
		error(404, 'Completed run not found');
	}

	const placement = await getGamePlacement(game, 10);

	return {
		game,
		placement,
		isOwner: locals.user?.id === game.userId
	};
};
