import fs from 'node:fs';
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getActiveSession } from '#lib/server/game.ts';
import { renderSiteHtml, resolveSiteFile, type SitePayload } from '#lib/server/sites.ts';
import { decodeSlug, encodeSlug } from '#lib/server/slugs.ts';

export const GET: RequestHandler = ({ cookies, locals, params, url }) => {
	if (!locals.user) {
		error(404, 'Not found');
	}

	const session = getActiveSession(cookies);
	if (!session) {
		error(404, 'Not found');
	}

	const target = decodeSlug(session.slugSecret, params.slug);
	if (!target || target.kind !== 'SITE') {
		error(404, 'Not found');
	}

	const wiki = session.wikis[target.wikiLevel - 1];
	const assignment = wiki?.sites.find((s) => s.siteDir === target.siteDir);
	if (!assignment || assignment.offline) {
		error(404, 'Not found');
	}

	const resolved = resolveSiteFile(target.siteDir, params.subpath ?? '');
	if (!resolved) {
		error(404, 'Not found');
	}

	if (resolved.isHtml) {
		const rawHtml = fs.readFileSync(resolved.absPath, 'utf-8');
		let payloadConfig:
			| {
					data: SitePayload;
					targetRelPath: string;
					targetOccurrenceIndex: number;
			  }
			| undefined;

		if (assignment.role === 'KEY_CHUNK' && assignment.payloadTarget && assignment.keyIndex) {
			payloadConfig = {
				data: {
					kind: 'KEY_CHUNK',
					index: assignment.keyIndex,
					chunk: session.keyChunks[assignment.keyIndex - 1]
				},
				targetRelPath: assignment.payloadTarget.relPath,
				targetOccurrenceIndex: assignment.payloadTarget.occurrenceIndex
			};
		} else if (
			assignment.role === 'NEXT_WIKI' &&
			assignment.payloadTarget &&
			(target.wikiLevel === 1 || target.wikiLevel === 2)
		) {
			const nextLevel = (target.wikiLevel + 1) as 2 | 3;
			const nextWikiSlug = encodeSlug(session.slugSecret, {
				kind: 'WIKI',
				level: nextLevel
			});
			payloadConfig = {
				data: {
					kind: 'NEXT_WIKI',
					nextWikiUrl: `${url.origin}/w/${nextWikiSlug}`
				},
				targetRelPath: assignment.payloadTarget.relPath,
				targetOccurrenceIndex: assignment.payloadTarget.occurrenceIndex
			};
		}

		const rendered = renderSiteHtml(rawHtml, {
			relPath: resolved.relPath,
			payload: payloadConfig
		});

		return new Response(rendered, {
			headers: {
				'content-type': 'text/html; charset=utf-8',
				'cache-control': 'no-store'
			}
		});
	}

	const fileBuffer = fs.readFileSync(resolved.absPath);
	return new Response(fileBuffer, {
		headers: {
			'content-type': resolved.contentType,
			'cache-control': 'no-store'
		}
	});
};
