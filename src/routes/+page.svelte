<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import Leaderboard from '#lib/components/Leaderboard.svelte';

	let { data }: PageProps = $props();
	let loggingOut = $state(false);

	async function handleLogout() {
		if (loggingOut) return;
		loggingOut = true;
		try {
			await fetch('/api/auth/logout', { method: 'POST' });
			await invalidateAll();
		} finally {
			loggingOut = false;
		}
	}
</script>

<main class="lobby">
	<div class="stack">
		<div class="card">
			<div class="top-row">
				<p class="eyebrow">PROOF OF CONCEPT // SLUG ROUTER</p>
				{#if data.user}
					<div class="user-bar">
						<span class="user-handle">@{data.user.username}</span>
						<button
							type="button"
							class="btn-link"
							onclick={handleLogout}
							disabled={loggingOut}
						>
							{loggingOut ? 'Signing out...' : 'Sign out'}
						</button>
					</div>
				{/if}
			</div>

			<h1>SHADOWNET PUZZLE</h1>
			<p class="lead">
				Explore randomly encrypted darknet nodes across 3 progressive Wikis to recover all 3
				fragments of your session key within 30 minutes.
			</p>

			<div class="stats">
				<div class="stat">
					<span class="label">Discovered Sites</span>
					<span class="value">{data.siteCount}</span>
				</div>
				<div class="stat">
					<span class="label">Time Limit</span>
					<span class="value">30:00</span>
				</div>
				<div class="stat">
					<span class="label">Session Storage</span>
					<span class="value">In-Memory POC</span>
				</div>
			</div>

			<div class="actions">
				{#if data.user}
					{#if data.hasActiveSession && data.wiki1Slug}
						<a
							class="btn primary"
							href={resolve('/w/[slug]/[...subpath]', {
								slug: data.wiki1Slug,
								subpath: ''
							})}
						>
							Resume Active Run
						</a>
					{/if}

					<form method="POST" action="/api/game/start">
						<button
							type="submit"
							class="btn"
							class:primary={!data.hasActiveSession}
							disabled={data.payloadSiteCount < 5}
						>
							{data.hasActiveSession ? 'Start Fresh Run' : 'Start POC Run'}
						</button>
					</form>
				{:else}
					<a class="btn primary" href={resolve('/login')}>Sign In</a>
					<a class="btn" href={resolve('/register')}>Register</a>
				{/if}
			</div>

			{#if data.payloadSiteCount < 5}
				<p class="warn">
					Add at least 5 online site folders containing <code>{`{{GAME_PAYLOAD}}`}</code> into
					<code>sites/</code> to start.
				</p>
			{/if}
		</div>

		<Leaderboard title="Top players" currentUserId={data.user?.id}>
			{#snippet headerAction()}
				<a class="leaderboard-link" href={resolve('/leaderboard')}>Full board →</a>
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

	.lobby {
		min-height: 100vh;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding: 24px;
	}

	.stack {
		width: min(720px, 100%);
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.card {
		width: 100%;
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

	.user-bar {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 12px;
	}

	.user-handle {
		color: #e5e7eb;
		font-weight: 700;
	}

	.btn-link {
		background: none;
		border: none;
		padding: 0;
		color: #9ca3af;
		font-family: inherit;
		font-size: 12px;
		cursor: pointer;
		text-decoration: underline;
	}

	.btn-link:hover:not(:disabled) {
		color: #f9fafb;
	}

	h1 {
		margin: 0 0 12px 0;
		font-size: 26px;
		color: #f9fafb;
	}

	.lead {
		margin: 0 0 20px 0;
		font-size: 14px;
		line-height: 1.6;
		color: #9ca3af;
	}

	.stats {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 10px;
		margin-bottom: 24px;
	}

	.stat {
		background: #0a0c10;
		border: 1px solid #1f2937;
		border-radius: 5px;
		padding: 10px 12px;
	}

	.stat .label {
		display: block;
		font-size: 11px;
		color: #6b7280;
		margin-bottom: 4px;
	}

	.stat .value {
		font-size: 14px;
		font-weight: 700;
		color: #e5e7eb;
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

	.btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.warn {
		margin: 16px 0 0 0;
		color: #fbbf24;
		font-size: 13px;
	}

	.leaderboard-link {
		color: #34d399;
		text-decoration: none;
		font-size: 12px;
	}

	.leaderboard-link:hover {
		text-decoration: underline;
	}
</style>