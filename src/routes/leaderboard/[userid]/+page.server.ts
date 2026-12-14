import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	return { userid: params.userid };
};