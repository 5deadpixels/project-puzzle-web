import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getActiveSession } from '#lib/server/game.ts';
import { saveSession } from '#lib/server/sessionStore.ts';
import { discoverSites } from '#lib/server/sites.ts';
import { decodeSlug } from '#lib/server/slugs.ts';

export const POST: RequestHandler = async ({ cookies, locals, request }) => {
	if (!locals.user) {
		return json({ ok: false, error: 'Unauthorized' }, { status: 401 });
	}

	const session = getActiveSession(cookies);
	if (!session) {
		return json({ ok: false, error: 'No active session' }, { status: 401 });
	}

	let rawPath = '';
	let rawLabel = '';
	try {
		const body = (await request.json()) as { path?: unknown; label?: unknown };
		if (typeof body.path === 'string') {
			rawPath = body.path.trim();
		}
		if (typeof body.label === 'string') {
			rawLabel = body.label.trim();
		}
	} catch {
		return json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
	}

	if (!rawPath.startsWith('/w/')) {
		return json({ ok: false, error: 'Invalid bookmark path' }, { status: 400 });
	}

	const qIdx = rawPath.search(/[?#]/);
	const cleanPath = (qIdx === -1 ? rawPath : rawPath.slice(0, qIdx)).replace(/\/+$/, '') || '/';
	if (!cleanPath.startsWith('/w/')) {
		return json({ ok: false, error: 'Invalid bookmark path' }, { status: 400 });
	}

	const rest = cleanPath.slice(3);
	const slashIdx = rest.indexOf('/');
	const slug = slashIdx === -1 ? rest : rest.slice(0, slashIdx);
	const target = decodeSlug(session.slugSecret, slug);
	if (!target) {
		return json({ ok: false, error: 'Invalid node slug' }, { status: 400 });
	}

	let defaultLabel: string;
	if (target.kind === 'WIKI') {
		defaultLabel = `Wiki ${target.level}`;
	} else {
		const wiki = session.wikis[target.wikiLevel - 1];
		const assignment = wiki?.sites.find((s) => s.siteDir === target.siteDir);
		if (!assignment || assignment.offline) {
			return json({ ok: false, error: 'Invalid node' }, { status: 400 });
		}
		const meta = discoverSites().find((s) => s.dir === target.siteDir);
		defaultLabel = meta?.title ?? target.siteDir;
	}

	const sanitizedLabel = (rawLabel || defaultLabel).slice(0, 48);
	session.bookmark = {
		path: cleanPath,
		label: sanitizedLabel
	};
	saveSession(session);

	return json({ ok: true, bookmark: session.bookmark });
};
