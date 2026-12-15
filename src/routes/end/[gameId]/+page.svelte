<script lang="ts">
	import { resolve } from '$app/paths';
	import Leaderboard from '#lib/components/Leaderboard.svelte';
	import { formatCompletedAt, formatDuration } from '#lib/leaderboard.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const playerName = $derived(data.game.user?.username ?? 'Unknown');

	const percentile = $derived.by(() => {
		if (data.placement.totalRuns <= 1) return null;
		const pct = Math.ceil((data.placement.globalRank / data.placement.totalRuns) * 100);
		return Math.min(100, Math.max(1, pct));
	});
</script>

<svelte:head>
	<title>Run Complete — #{data.placement.globalRank}</title>
</svelte:head>

<main class="end-page">
	<div class="stack">
		<section class="card summary-card">
			<div class="top-row">
				<p class="eyebrow">// ACCESS GRANTED</p>
				{#if data.placement.isPersonalBest}
					<span class="pb-badge">NEW PERSONAL BEST</span>
				{/if}
			</div>

			<h1>KEY VERIFIED</h1>
			<p class="lead">
				{#if data.isOwner}
					You assembled the session key and logged your run as
					<strong>@{playerName}</strong>.
				{:else}
					Run completed by <strong>@{playerName}</strong> on
					{formatCompletedAt(data.game.completedAt)}.
				{/if}
			</p>

			<div class="stats">
				<div class="stat highlight">
					<span class="label">Completion Time</span>
					<span class="value">{formatDuration(data.game.durationMs, { showMs: true })}</span>
				</div>
				<div class="stat">
					<span class="label">Global Rank</span>
					<span class="value">
						#{data.placement.globalRank}
						<span class="sub">/ {data.placement.totalRuns}</span>
						{#if percentile !== null}
							<span class="sub">· Top {percentile}%</span>
						{/if}
					</span>
				</div>
				<div class="stat">
					<span class="label">{data.isOwner ? 'Your Standing' : 'Player Standing'}</span>
					<span class="value">
						#{data.placement.personalRank}
						<span class="sub">of {data.placement.personalTotalRuns}</span>
					</span>
				</div>
			</div>

			<div class="actions">
				{#if data.user}
					<form method="POST" action="/api/game/start">
						<button type="submit" class="btn primary">Play Again</button>
					</form>
				{/if}
				<a
					class="btn"
					href={resolve('/leaderboard/[userid]', { userid: data.game.userId })}
				>
					{data.isOwner ? 'Your Runs' : `@${playerName}'s Runs`}
				</a>
				<a class="btn" href={resolve('/')}>Back to Lobby</a>
			</div>
		</section>

		<Leaderboard
			entries={data.placement.entries}
			highlightId={data.game.id}
			currentUserId={data.user?.id}
			title="Leaderboard standing"
			showMs={true}
		>
			{#snippet headerAction()}
				<a class="board-link" href={resolve('/leaderboard')}>Full leaderboard →</a>
			{/snippet}
		</Leaderboard>
	</div>
</main>

<style>
	:global(html, body) {
		margin: 0;
		padding: 0;
		background: #0a0c10;
		color: #e5e7eb;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
	}

	.end-page {
		min-height: 100vh;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding: 24px;
		background: #0a0c10;
	}

	.stack {
		width: min(720px, 100%);
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.card {
		width: 100%;
		box-sizing: border-box;
		background: #11161f;
		border: 1px solid #263042;
		border-radius: 8px;
		padding: 28px;
	}

	.top-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 6px;
	}

	.eyebrow {
		margin: 0;
		font-size: 12px;
		color: #34d399;
		letter-spacing: 0.08em;
	}

	.pb-badge {
		padding: 2px 8px;
		border-radius: 4px;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.06em;
		background: #065f46;
		border: 1px solid #10b981;
		color: #ecfdf5;
	}

	h1 {
		margin: 0 0 10px 0;
		font-size: 26px;
		color: #f9fafb;
	}

	.lead {
		margin: 0 0 20px 0;
		font-size: 14px;
		line-height: 1.6;
		color: #9ca3af;
	}

	.lead strong {
		color: #e5e7eb;
	}

	.stats {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 10px;
		margin-bottom: 24px;
	}

	@media (max-width: 560px) {
		.stats {
			grid-template-columns: 1fr;
		}
	}

	.stat {
		background: #0a0c10;
		border: 1px solid #1f2937;
		border-radius: 5px;
		padding: 12px 14px;
	}

	.stat.highlight {
		border-color: #065f46;
		background: rgba(6, 95, 70, 0.14);
	}

	.stat .label {
		display: block;
		font-size: 11px;
		color: #6b7280;
		margin-bottom: 4px;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.stat .value {
		font-size: 16px;
		font-weight: 700;
		color: #f9fafb;
		font-variant-numeric: tabular-nums;
	}

	.stat.highlight .value {
		color: #34d399;
	}

	.stat .sub {
		font-size: 12px;
		font-weight: 400;
		color: #9ca3af;
	}

	.actions {
		display: flex;
		gap: 12px;
		flex-wrap: wrap;
	}

	.btn {
		background: #1b2432;
		color: #e5e7eb;
		border: 1px solid #334155;
		padding: 10px 18px;
		border-radius: 5px;
		font-family: inherit;
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;
		text-decoration: none;
		display: inline-flex;
		align-items: center;
	}

	.btn:hover:not(:disabled) {
		background: #253144;
	}

	.btn.primary {
		background: #065f46;
		border-color: #10b981;
		color: #ecfdf5;
	}

	.btn.primary:hover:not(:disabled) {
		background: #047857;
	}

	.board-link {
		color: #34d399;
		text-decoration: none;
		font-size: 12px;
	}

	.board-link:hover {
		text-decoration: underline;
	}
</style>
