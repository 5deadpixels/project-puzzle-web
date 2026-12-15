<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatCompletedAt, formatDuration, type LeaderboardEntry } from '#lib/leaderboard.ts';

	type Props = {
		entries: LeaderboardEntry[];
		highlightId?: string;
		currentUserId?: string;
		showPlayer?: boolean;
		showMs?: boolean;
	};

	let {
		entries,
		highlightId,
		currentUserId,
		showPlayer = true,
		showMs = false
	}: Props = $props();

	const rows = $derived(
		entries.map((entry, idx) => {
			const rank = entry.rank ?? idx + 1;
			const prevRank = idx > 0 ? (entries[idx - 1].rank ?? idx) : 0;
			const hasGapBefore = idx > 0 && rank - prevRank > 1;
			return { entry, rank, hasGapBefore };
		})
	);

	const colSpan = $derived(showPlayer ? 4 : 3);
</script>

<table>
	<thead>
		<tr>
			<th class="col-rank">#</th>
			{#if showPlayer}
				<th>Player</th>
			{/if}
			<th>Duration</th>
			<th>Completed</th>
		</tr>
	</thead>
	<tbody>
		{#each rows as { entry, rank, hasGapBefore } (entry.id)}
			{@const isHighlighted = highlightId != null && entry.id === highlightId}
			{@const isCurrentUser = currentUserId != null && entry.userId === currentUserId}
			{#if hasGapBefore}
				<tr class="gap-row" aria-hidden="true">
					<td colspan={colSpan}>···</td>
				</tr>
			{/if}
			<tr class:highlighted={isHighlighted} class:current-user={!isHighlighted && isCurrentUser}>
				<td class="col-rank">{rank}</td>
				{#if showPlayer}
					<td class="col-player">
						<a href={resolve('/leaderboard/[userid]', { userid: entry.userId })}>
							{entry.user?.username ?? 'Unknown'}
						</a>
						{#if isHighlighted}
							<span class="tag this-run">THIS RUN</span>
						{:else if isCurrentUser}
							<span class="tag you">YOU</span>
						{/if}
					</td>
				{/if}
				<td class="col-duration">{formatDuration(entry.durationMs, { showMs })}</td>
				<td class="col-completed">{formatCompletedAt(entry.completedAt)}</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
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

	.col-rank {
		width: 48px;
		color: #9ca3af;
		font-variant-numeric: tabular-nums;
	}

	.col-duration {
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}

	.col-completed {
		color: #9ca3af;
	}

	tbody tr:not(.gap-row):hover {
		background: #0a0c10;
	}

	tr.current-user {
		background: rgba(52, 211, 153, 0.05);
	}

	tr.highlighted {
		background: rgba(16, 185, 129, 0.14);
	}

	tr.highlighted td {
		color: #ecfdf5;
		border-bottom-color: rgba(16, 185, 129, 0.35);
	}

	tr.highlighted .col-rank {
		color: #34d399;
		font-weight: 700;
	}

	tr.highlighted:hover {
		background: rgba(16, 185, 129, 0.2);
	}

	tr.gap-row td {
		text-align: center;
		color: #4b5563;
		letter-spacing: 0.3em;
		padding: 6px 10px;
		border-bottom: 1px dashed #1f2937;
	}

	a {
		color: #34d399;
		text-decoration: none;
	}

	a:hover {
		text-decoration: underline;
	}

	.tag {
		display: inline-block;
		margin-left: 8px;
		padding: 1px 6px;
		border-radius: 3px;
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.06em;
		vertical-align: middle;
	}

	.tag.this-run {
		background: #065f46;
		border: 1px solid #10b981;
		color: #ecfdf5;
	}

	.tag.you {
		background: #18202c;
		border: 1px solid #334155;
		color: #9ca3af;
	}
</style>
