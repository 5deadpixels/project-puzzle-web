export const SESSION_COOKIE = 'poc_session';

export interface WikiSiteAssignment {
	siteDir: string;
	offline?: boolean;
	role: 'NORMAL' | 'KEY_CHUNK' | 'NEXT_WIKI';
	keyIndex?: 1 | 2 | 3;
	payloadTarget?: {
		relPath: string;
		occurrenceIndex: number;
	};
}

export interface WikiData {
	level: 1 | 2 | 3;
	sites: WikiSiteAssignment[];
}

export interface Bookmark {
	path: string;
	label: string;
}

export interface GameSession {
	id: string;
	status: 'ACTIVE' | 'WON' | 'EXPIRED' | 'ABANDONED';
	secretKey: string;
	keyChunks: [string, string, string];
	slugSecret: string;
	wikis: [WikiData, WikiData, WikiData];
	bookmark?: Bookmark | null;
	startedAt: number;
	expiresAt: number;
	completedAt?: number;
	durationMs?: number;
}

const g = globalThis as typeof globalThis & {
	__pocSessions?: Map<string, GameSession>;
};

const sessions = g.__pocSessions ?? (g.__pocSessions = new Map<string, GameSession>());

export function getSession(id: string): GameSession | null {
	return sessions.get(id) ?? null;
}

export function saveSession(session: GameSession): void {
	sessions.set(session.id, session);
}

export function deleteSession(id: string): void {
	sessions.delete(id);
}
