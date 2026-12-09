import { createCipheriv, createDecipheriv, createHmac } from 'node:crypto';

export type SlugTarget =
	| { kind: 'WIKI'; level: 1 | 2 | 3 }
	| { kind: 'SITE'; wikiLevel: 1 | 2 | 3; siteDir: string };

function serializeTarget(target: SlugTarget): string {
	if (target.kind === 'WIKI') {
		return `wiki:${target.level}`;
	}
	return `site:${target.wikiLevel}:${target.siteDir}`;
}

function parseTarget(serialized: string): SlugTarget | null {
	if (serialized === 'wiki:1') return { kind: 'WIKI', level: 1 };
	if (serialized === 'wiki:2') return { kind: 'WIKI', level: 2 };
	if (serialized === 'wiki:3') return { kind: 'WIKI', level: 3 };

	if (serialized.startsWith('site:')) {
		const rest = serialized.slice(5);
		const colonIdx = rest.indexOf(':');
		if (colonIdx === -1) return null;
		const levelNum = Number(rest.slice(0, colonIdx));
		const siteDir = rest.slice(colonIdx + 1);
		if ((levelNum === 1 || levelNum === 2 || levelNum === 3) && siteDir.length > 0) {
			return { kind: 'SITE', wikiLevel: levelNum, siteDir };
		}
	}

	return null;
}

export function encodeSlug(slugSecretHex: string, target: SlugTarget): string {
	const key = Buffer.from(slugSecretHex, 'hex');
	const serialized = serializeTarget(target);
	const iv = createHmac('sha256', key).update(serialized).digest().subarray(0, 12);

	const cipher = createCipheriv('aes-256-gcm', key, iv);
	const encrypted = Buffer.concat([cipher.update(serialized, 'utf8'), cipher.final()]);
	const authTag = cipher.getAuthTag();

	return Buffer.concat([iv, authTag, encrypted]).toString('base64url');
}

export function decodeSlug(slugSecretHex: string, slug: string): SlugTarget | null {
	try {
		const raw = Buffer.from(slug, 'base64url');
		if (raw.length <= 28) {
			return null;
		}

		const iv = raw.subarray(0, 12);
		const authTag = raw.subarray(12, 28);
		const ciphertext = raw.subarray(28);
		const key = Buffer.from(slugSecretHex, 'hex');

		const decipher = createDecipheriv('aes-256-gcm', key, iv);
		decipher.setAuthTag(authTag);
		const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString(
			'utf8'
		);

		return parseTarget(decrypted);
	} catch {
		return null;
	}
}
