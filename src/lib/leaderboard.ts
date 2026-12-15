export type LeaderboardEntry = {
	id: string;
	userId: string;
	status: string;
	startedAt: string | Date;
	expiresAt: string | Date;
	completedAt: string | Date | null;
	durationMs: number | null;
	user: {
		id: string;
		username: string;
	} | null;
	rank?: number;
};

export function formatDuration(ms: number | null, options?: { showMs?: boolean }): string {
	if (ms == null) return '—';
	const clamped = Math.max(0, Math.floor(ms));
	const totalSec = Math.floor(clamped / 1000);
	const mins = Math.floor(totalSec / 60);
	const secs = totalSec % 60;

	if (options?.showMs) {
		const remMs = clamped % 1000;
		return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(remMs).padStart(3, '0')}`;
	}

	return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

export function formatCompletedAt(value: string | Date | null): string {
	if (!value) return '—';
	const date = value instanceof Date ? value : new Date(value);
	return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}
