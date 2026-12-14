<script lang="ts">
	import { resolve } from '$app/paths';

	type Entry = {
		id: string;
		userId: string;
		status: string;
		startedAt: string;
		expiresAt: string;
		completedAt: string | null;
		durationMs: number | null;
		user: { id: string; username: string };
	};

	type Props = {
		userId?: string;
		title?: string;
	};

	let { userId, title }: Props = $props();

	let entries = $state<Entry[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	const url = $derived(
		userId ? `/api/leaderboard/${encodeURIComponent(userId)}` : '/api/leaderboard'
	);

	const heading = $derived(title ?? (userId ? 'Your best games' : 'Global leaderboard'));

	$effect(() => {
		let cancelled = false;
		loading = true;
		error = null;

		fetch(url)
			.then(async (res) => {
				if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
				return (await res.json()) as Entry[];
			})
			.then((data) => {
				if (!cancelled) entries = data;
			})
			.catch((e) => {
				if (!cancelled) error = e instanceof Error ? e.message : String(e);
			})
			.finally(() => {
				if (!cancelled) loading = false;
			});

		return () => {
			cancelled = true;
		};
	});

	function formatDuration(ms: number | null): string {
		if (ms == null) return '—';
		const totalSec = Math.floor(ms / 1000);
		const m = Math.floor(totalSec / 60);
		const s = totalSec % 60;
		return m > 0 ? `${m}m ${s}s` : `${s}s`;
	}
</script>

<div class="card leaderboard-card">
	<p class="eyebrow">// LEADERBOARD</p>
	<h2>{heading}</h2>

	{#if loading}
		<p class="muted">Loading…</p>
	{:else if error}
		<p class="warn" role="alert">Could not load leaderboard: {error}</p>
	{:else if entries.length === 0}
		<p class="muted">No completed games yet.</p>
	{:else}
		<table>
			<thead>
				<tr>
					<th>#</th>
					<th>Player</th>
					<th>Duration</th>
					<th>Completed</th>
				</tr>
			</thead>
			<tbody>
				{#each entries as e, i (e.id)}
					<tr>
						<td>{i + 1}</td>
						<td>
							<a href={resolve('/leaderboard/[userid]', { userid: e.userId })}>
								{e.user.username}
							</a>
						</td>
						<td>{formatDuration(e.durationMs)}</td>
						<td>{e.completedAt ? new Date(e.completedAt).toLocaleString() : '—'}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
</div>

<style>
	.card {
		background: #11161f;
		border: 1px solid #263042;
		border-radius: 8px;
		padding: 24px;
	}

	.eyebrow {
		margin: 0 0 6px 0;
		font-size: 12px;
		color: #34d399;
		letter-spacing: 0.08em;
	}

	h2 {
		margin: 0 0 16px 0;
		font-size: 18px;
		color: #f9fafb;
	}

	.muted {
		color: #6b7280;
		font-size: 13px;
		margin: 0;
	}

	.warn {
		color: #fbbf24;
		font-size: 13px;
		margin: 0;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
	}

	th,
	td {
		text-align: left;
		padding: 8px 10px;
		border-bottom: 1px solid #1f2937;
	}

	th {
		color: #6b7280;
		font-weight: 600;
		font-size: 11px;
		letter-spacing: 0.05em;
		text-transform: uppercase;
	}

	td {
		color: #e5e7eb;
	}

	tbody tr:hover {
		background: #0a0c10;
	}

	a {
		color: #34d399;
		text-decoration: none;
	}

	a:hover {
		text-decoration: underline;
	}
</style>