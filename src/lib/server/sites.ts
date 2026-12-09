import fs from 'node:fs';
import path from 'node:path';

export const SITES_ROOT = path.resolve(process.cwd(), process.env.SITES_DIR || 'sites');
export const PAYLOAD_TOKEN = '{{GAME_PAYLOAD}}';

export interface SiteMeta {
	dir: string;
	title: string;
	description: string;
	offline: boolean;
	payloadSlotCount: number;
}

export interface PayloadSlot {
	relPath: string;
	occurrenceIndex: number;
}

export type SitePayload =
	| { kind: 'KEY_CHUNK'; index: number; chunk: string }
	| { kind: 'NEXT_WIKI'; nextWikiUrl: string };

export interface ResolvedSiteFile {
	absPath: string;
	relPath: string;
	contentType: string;
	isHtml: boolean;
}

const MIME_TYPES: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.htm': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.js': 'application/javascript; charset=utf-8',
	'.mjs': 'application/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.gif': 'image/gif',
	'.webp': 'image/webp',
	'.ico': 'image/x-icon',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2',
	'.txt': 'text/plain; charset=utf-8'
};

function extractHtmlTitle(html: string): string | null {
	const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
	if (!match) return null;
	const cleaned = match[1].replace(/\s+/g, ' ').trim();
	return cleaned.length > 0 ? cleaned : null;
}

export function discoverSites(): SiteMeta[] {
	if (!fs.existsSync(SITES_ROOT)) {
		return [];
	}

	const entries = fs.readdirSync(SITES_ROOT, { withFileTypes: true });
	const sites: SiteMeta[] = [];

	for (const entry of entries) {
		if (!entry.isDirectory() || entry.name.startsWith('.')) {
			continue;
		}

		const siteDirPath = path.join(SITES_ROOT, entry.name);
		const indexPath = path.join(siteDirPath, 'index.html');
		const hasIndex = fs.existsSync(indexPath) && fs.statSync(indexPath).isFile();

		let title = '';
		let description = 'Unindexed darknet node.';
		let offline = false;

		const metaPath = path.join(siteDirPath, 'site.json');
		if (fs.existsSync(metaPath) && fs.statSync(metaPath).isFile()) {
			try {
				const rawMeta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as {
					title?: unknown;
					description?: unknown;
					offline?: unknown;
				};
				if (typeof rawMeta.title === 'string' && rawMeta.title.trim()) {
					title = rawMeta.title.trim();
				}
				if (typeof rawMeta.description === 'string' && rawMeta.description.trim()) {
					description = rawMeta.description.trim();
				}
				if (rawMeta.offline === true) {
					offline = true;
				}
			} catch {
				// Ignore malformed optional site.json and fall back to HTML/dirname.
			}
		}

		if (!offline && !hasIndex) {
			continue;
		}

		if (!title) {
			if (hasIndex) {
				try {
					const indexHtml = fs.readFileSync(indexPath, 'utf-8');
					title = extractHtmlTitle(indexHtml) || entry.name;
				} catch {
					title = entry.name;
				}
			} else {
				title = entry.name;
			}
		}

		const payloadSlotCount = offline ? 0 : findPayloadSlots(entry.name).length;

		sites.push({
			dir: entry.name,
			title,
			description,
			offline,
			payloadSlotCount
		});
	}

	sites.sort((a, b) => a.dir.localeCompare(b.dir));
	return sites;
}

function listHtmlFiles(siteRoot: string, currentDir: string, out: string[]): void {
	const entries = fs.readdirSync(currentDir, { withFileTypes: true });
	for (const entry of entries) {
		if (entry.name.startsWith('.')) continue;
		const abs = path.join(currentDir, entry.name);
		if (entry.isDirectory()) {
			listHtmlFiles(siteRoot, abs, out);
		} else if (entry.isFile()) {
			const ext = path.extname(entry.name).toLowerCase();
			if (ext === '.html' || ext === '.htm') {
				const rel = path.relative(siteRoot, abs).split(path.sep).join('/');
				out.push(rel);
			}
		}
	}
}

export function findPayloadSlots(siteDir: string): PayloadSlot[] {
	const siteRoot = path.resolve(SITES_ROOT, siteDir);
	if (!siteRoot.startsWith(SITES_ROOT + path.sep) || !fs.existsSync(siteRoot)) {
		return [];
	}

	const htmlFiles: string[] = [];
	listHtmlFiles(siteRoot, siteRoot, htmlFiles);
	htmlFiles.sort();

	const slots: PayloadSlot[] = [];
	for (const relPath of htmlFiles) {
		const abs = path.join(siteRoot, ...relPath.split('/'));
		const content = fs.readFileSync(abs, 'utf-8');
		let searchFrom = 0;
		let occurrenceIndex = 0;
		while (true) {
			const found = content.indexOf(PAYLOAD_TOKEN, searchFrom);
			if (found === -1) break;
			slots.push({ relPath, occurrenceIndex });
			occurrenceIndex += 1;
			searchFrom = found + PAYLOAD_TOKEN.length;
		}
	}

	return slots;
}

export function resolveSiteFile(siteDir: string, subpath: string): ResolvedSiteFile | null {
	const siteRoot = path.resolve(SITES_ROOT, siteDir);
	if (!siteRoot.startsWith(SITES_ROOT + path.sep)) {
		return null;
	}

	let cleaned = subpath.replace(/^\/+/, '');
	if (!cleaned || cleaned.endsWith('/')) {
		cleaned = cleaned ? `${cleaned}index.html` : 'index.html';
	}

	let resolved = path.resolve(siteRoot, cleaned);
	if (!resolved.startsWith(siteRoot + path.sep)) {
		return null;
	}

	if (!fs.existsSync(resolved)) {
		return null;
	}

	let stat = fs.statSync(resolved);
	if (stat.isDirectory()) {
		resolved = path.join(resolved, 'index.html');
		if (!resolved.startsWith(siteRoot + path.sep) || !fs.existsSync(resolved)) {
			return null;
		}
		stat = fs.statSync(resolved);
	}

	if (!stat.isFile()) {
		return null;
	}

	const relPath = path.relative(siteRoot, resolved).split(path.sep).join('/');
	const ext = path.extname(resolved).toLowerCase();
	const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
	const isHtml = ext === '.html' || ext === '.htm';

	return {
		absPath: resolved,
		relPath,
		contentType,
		isHtml
	};
}

function formatPayloadText(payload: SitePayload): string {
	if (payload.kind === 'KEY_CHUNK') {
		return `${payload.index} - ${payload.chunk}`;
	}
	return payload.nextWikiUrl;
}

const NAV_BRIDGE_SCRIPT = `<script>(function(){document.addEventListener('click',function(e){if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;var t=e.target;while(t&&t.nodeType===1&&t.tagName!=='A'){t=t.parentElement;}if(!t||t.tagName!=='A')return;var href=t.getAttribute('href');if(!href||href.charAt(0)==='#'||href.indexOf('javascript:')===0||href.indexOf('mailto:')===0)return;var url;try{url=new URL(href,window.location.href);}catch(_){return;}if(url.origin!==window.location.origin)return;var path=url.pathname;if(path.indexOf('/raw/')===0){path='/w/'+path.slice(5);if(path.endsWith('/index.html')){path=path.slice(0,-'/index.html'.length)||'/';}if(path.indexOf('/w/')===0&&path.length>3&&path.endsWith('/')){var rest=path.slice(3,-1);if(rest.indexOf('/')===-1)path=path.slice(0,-1);}}else if(path.indexOf('/w/')!==0){return;}e.preventDefault();window.parent.postMessage({type:'PUZZLE_NAV',path:path+url.search+url.hash},window.location.origin);});})();</script>`;

function injectBeforeBodyClose(html: string, snippet: string): string {
	const match = /<\/body\s*>/i.exec(html);
	if (match) {
		const idx = match.index;
		return html.slice(0, idx) + snippet + html.slice(idx);
	}
	return html + snippet;
}

export function renderSiteHtml(
	rawHtml: string,
	opts: {
		relPath: string;
		payload?: {
			data: SitePayload;
			targetRelPath: string;
			targetOccurrenceIndex: number;
		};
	}
): string {
	const payloadText = opts.payload ? formatPayloadText(opts.payload.data) : '';
	let matchIndex = 0;

	let processed = rawHtml.replace(/\{\{GAME_PAYLOAD\}\}/g, () => {
		const current = matchIndex;
		matchIndex += 1;
		if (
			opts.payload &&
			opts.relPath === opts.payload.targetRelPath &&
			current === opts.payload.targetOccurrenceIndex
		) {
			return payloadText;
		}
		return '';
	});

	processed = injectBeforeBodyClose(processed, NAV_BRIDGE_SCRIPT);
	return processed;
}
