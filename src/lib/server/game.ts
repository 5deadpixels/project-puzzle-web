import { randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { DEMO } from '$app/env/private';
import {
	SESSION_COOKIE,
	getSession,
	saveSession,
	type GameSession,
	type WikiData,
	type WikiSiteAssignment
} from './sessionStore';
import { discoverSites, findPayloadSlots, type SiteMeta } from './sites';
import { encodeSlug } from './slugs';

export const GAME_DURATION_MS = 30 * 60 * 1000;

function shuffleCopy<T>(items: readonly T[]): T[] {
	const arr = [...items];
	for (let i = arr.length - 1; i > 0; i -= 1) {
		const j = randomInt(i + 1);
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}

function assignPayloadTarget(siteDir: string): { relPath: string; occurrenceIndex: number } {
	const slots = findPayloadSlots(siteDir);
	if (slots.length === 0) {
		throw new Error(`Site "${siteDir}" has no {{GAME_PAYLOAD}} slots.`);
	}
	return slots[randomInt(slots.length)];
}

function logDemoGameStart(
	session: GameSession,
	metaMap: Map<string, SiteMeta>,
	origin = ''
): void {
	const wikiLinks = ([1, 2, 3] as const).map((level) => {
		const slug = encodeSlug(session.slugSecret, { kind: 'WIKI', level });
		return `  Wiki ${level}: ${origin}/w/${slug}`;
	});

	const keyEntries: Array<{
		keyIndex: 1 | 2 | 3;
		chunk: string;
		wikiLevel: 1 | 2 | 3;
		siteDir: string;
		title: string;
		relPath: string;
		url: string;
	}> = [];

	for (const wiki of session.wikis) {
		for (const site of wiki.sites) {
			if (site.role !== 'KEY_CHUNK' || !site.keyIndex || !site.payloadTarget) continue;
			const siteSlug = encodeSlug(session.slugSecret, {
				kind: 'SITE',
				wikiLevel: wiki.level,
				siteDir: site.siteDir
			});
			const relPath = site.payloadTarget.relPath;
			const pagePath = relPath === 'index.html' ? `/w/${siteSlug}` : `/w/${siteSlug}/${relPath}`;
			keyEntries.push({
				keyIndex: site.keyIndex,
				chunk: session.keyChunks[site.keyIndex - 1],
				wikiLevel: wiki.level,
				siteDir: site.siteDir,
				title: metaMap.get(site.siteDir)?.title ?? site.siteDir,
				relPath,
				url: `${origin}${pagePath}`
			});
		}
	}

	keyEntries.sort((a, b) => a.keyIndex - b.keyIndex);

	const keyLines = keyEntries.map(
		(entry) =>
			`  Key ${entry.keyIndex} (${entry.chunk}): Wiki ${entry.wikiLevel} | ${entry.title} (${entry.siteDir}/${entry.relPath}) -> ${entry.url}`
	);

	console.log(
		[
			`[DEMO] Game started (${session.id})`,
			`[DEMO] Secret key: ${session.secretKey}`,
			'[DEMO] Wikis:',
			...wikiLinks,
			'[DEMO] Keys:',
			...keyLines
		].join('\n')
	);
}

export function createGameSession(origin?: string): GameSession {
	const pool = discoverSites();
	const payloadPool = pool.filter((s) => !s.offline && s.payloadSlotCount > 0);
	if (payloadPool.length < 5) {
		throw new Error(
			`Need at least 5 online site folders containing {{GAME_PAYLOAD}} in sites/ (found ${payloadPool.length}).`
		);
	}

	const configured = Number(process.env.SITES_PER_WIKI ?? 20);
	const targetPerWiki = Number.isFinite(configured) && configured >= 2 ? Math.floor(configured) : 20;

	const id = randomUUID();
	const secretKey = randomBytes(12).toString('hex');
	const keyChunks: [string, string, string] = [
		secretKey.slice(0, 8),
		secretKey.slice(8, 16),
		secretKey.slice(16, 24)
	];
	const slugSecret = randomBytes(32).toString('hex');

	const shuffledPayload = shuffleCopy(payloadPool);
	const wikiBuckets: (typeof pool)[] = [[shuffledPayload[0]], [shuffledPayload[1]], []];

	for (let i = 2; i < 5; i += 1) {
		const eligible = [0, 1, 2].filter((w) => wikiBuckets[w].length < targetPerWiki);
		const chosenWiki = eligible[randomInt(eligible.length)];
		wikiBuckets[chosenWiki].push(shuffledPayload[i]);
	}

	const prePlacedDirs = new Set(shuffledPayload.slice(0, 5).map((s) => s.dir));
	const remainingPool = shuffleCopy(pool.filter((s) => !prePlacedDirs.has(s.dir)));

	let cursor = 0;
	while (cursor < remainingPool.length) {
		let addedAny = false;
		for (let w = 0; w < 3 && cursor < remainingPool.length; w += 1) {
			if (wikiBuckets[w].length < targetPerWiki) {
				wikiBuckets[w].push(remainingPool[cursor]);
				cursor += 1;
				addedAny = true;
			}
		}
		if (!addedAny) break;
	}

	const wikiLevels: Array<1 | 2 | 3> = [1, 2, 3];
	const wikis = wikiLevels.map((level, idx) => {
		const shuffledBucket = shuffleCopy(wikiBuckets[idx]);
		const sites: WikiSiteAssignment[] = shuffledBucket.map((meta) => ({
			siteDir: meta.dir,
			offline: meta.offline,
			role: 'NORMAL'
		}));
		return { level, sites } satisfies WikiData;
	}) as [WikiData, WikiData, WikiData];

	const metaMap = new Map(pool.map((s) => [s.dir, s]));

	// Assign exactly 1 NEXT_WIKI site on Wiki 1 and Wiki 2 from payload-eligible sites
	for (const wikiIdx of [0, 1] as const) {
		const candidates = wikis[wikiIdx].sites.filter((s) => {
			const meta = metaMap.get(s.siteDir);
			return Boolean(meta && !meta.offline && meta.payloadSlotCount > 0);
		});
		const chosen = candidates[randomInt(candidates.length)];
		chosen.role = 'NEXT_WIKI';
		chosen.payloadTarget = assignPayloadTarget(chosen.siteDir);
	}

	// Assign the 3 KEY_CHUNK sites across ANY of the 3 wikis (wikis may have 0, 1, 2, or 3 keys)
	const keyCandidates: WikiSiteAssignment[] = [];
	for (const wiki of wikis) {
		for (const site of wiki.sites) {
			if (site.role !== 'NORMAL') continue;
			const meta = metaMap.get(site.siteDir);
			if (meta && !meta.offline && meta.payloadSlotCount > 0) {
				keyCandidates.push(site);
			}
		}
	}

	const chosenKeySites = shuffleCopy(keyCandidates).slice(0, 3);
	const keyIndices: Array<1 | 2 | 3> = [1, 2, 3];
	for (let i = 0; i < 3; i += 1) {
		const site = chosenKeySites[i];
		site.role = 'KEY_CHUNK';
		site.keyIndex = keyIndices[i];
		site.payloadTarget = assignPayloadTarget(site.siteDir);
	}

	const startedAt = Date.now();
	const session: GameSession = {
		id,
		status: 'ACTIVE',
		secretKey,
		keyChunks,
		slugSecret,
		wikis,
		startedAt,
		expiresAt: startedAt + GAME_DURATION_MS
	};

	saveSession(session);
	if (DEMO) {
		logDemoGameStart(session, metaMap, origin);
	}
	return session;
}

export function getActiveSession(cookies: Cookies): GameSession | null {
	const id = cookies.get(SESSION_COOKIE);
	if (!id) return null;

	const session = getSession(id);
	if (!session || session.status !== 'ACTIVE') {
		return null;
	}

	if (Date.now() >= session.expiresAt) {
		session.status = 'EXPIRED';
		saveSession(session);
		return null;
	}

	return session;
}

export function getWiki1Slug(session: GameSession): string {
	return encodeSlug(session.slugSecret, { kind: 'WIKI', level: 1 });
}

export function submitSessionKey(
	session: GameSession,
	submittedKey: string
): { ok: true; durationMs: number } | { ok: false; reason: 'EXPIRED' | 'WRONG_KEY' } {
	const now = Date.now();
	if (now >= session.expiresAt) {
		session.status = 'EXPIRED';
		saveSession(session);
		return { ok: false, reason: 'EXPIRED' };
	}

	const normalized = submittedKey.trim().toLowerCase();
	const expectedBuf = Buffer.from(session.secretKey, 'utf8');
	const actualBuf = Buffer.from(normalized, 'utf8');

	if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
		return { ok: false, reason: 'WRONG_KEY' };
	}

	const durationMs = now - session.startedAt;
	session.status = 'WON';
	session.completedAt = now;
	session.durationMs = durationMs;
	saveSession(session);

	return { ok: true, durationMs };
}
