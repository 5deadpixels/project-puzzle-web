import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getActiveSession } from '#lib/server/game.ts';
import { discoverSites, resolveSiteFile } from '#lib/server/sites.ts';
import { decodeSlug, encodeSlug } from '#lib/server/slugs.ts';

export const load: PageServerLoad = ({ cookies, locals, params }) => {
	if (!locals.user) {
		redirect(303, '/login');
	}

	const session = getActiveSession(cookies);
	if (!session) {
		redirect(303, '/');
	}

	const target = decodeSlug(session.slugSecret, params.slug);
	if (!target) {
		error(404, 'Node not found');
	}

	if (target.kind === 'WIKI') {
		if (params.subpath) {
			error(404, 'Not found');
		}

		const wiki = session.wikis[target.level - 1];
		const metaMap = new Map(discoverSites().map((s) => [s.dir, s]));

		const links = wiki.sites.map((assignment) => {
			const meta = metaMap.get(assignment.siteDir);
			const siteSlug = encodeSlug(session.slugSecret, {
				kind: 'SITE',
				wikiLevel: target.level,
				siteDir: assignment.siteDir
			});

			return {
				slug: siteSlug,
				title: meta?.title ?? assignment.siteDir,
				description: meta?.description ?? 'Darknet hidden service.'
			};
		});

		return {
			kind: 'WIKI' as const,
			level: target.level,
			links
		};
	}

	const wiki = session.wikis[target.wikiLevel - 1];
	const assignment = wiki?.sites.find((s) => s.siteDir === target.siteDir);
	if (!assignment) {
		error(404, 'Node not found');
	}
	if (assignment.offline) {
		error(404, 'Node offline');
	}

	const subpath = params.subpath?.replace(/^\/+/, '') ?? '';
	const resolved = resolveSiteFile(target.siteDir, subpath);
	if (!resolved) {
		error(404, 'Page not found');
	}

	const iframeSrc = `/raw/${params.slug}/${resolved.relPath}`;

	return {
		kind: 'SITE' as const,
		iframeSrc
	};
};
