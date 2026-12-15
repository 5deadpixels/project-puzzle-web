<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		title: string;
		eyebrow?: string;
		loading?: boolean;
		error?: string | null;
		empty?: boolean;
		emptyMessage?: string;
		headerAction?: Snippet;
		footer?: Snippet;
		children: Snippet;
	};

	let {
		title,
		eyebrow = '// LEADERBOARD',
		loading = false,
		error = null,
		empty = false,
		emptyMessage = 'No completed games yet.',
		headerAction,
		footer,
		children
	}: Props = $props();
</script>

<div class="card leaderboard-card">
	<div class="card-header">
		<div>
			<p class="eyebrow">{eyebrow}</p>
			<h2>{title}</h2>
		</div>
		{#if headerAction}
			<div class="header-action">
				{@render headerAction()}
			</div>
		{/if}
	</div>

	{#if loading}
		<p class="muted">Loading…</p>
	{:else if error}
		<p class="warn" role="alert">Could not load leaderboard: {error}</p>
	{:else if empty}
		<p class="muted">{emptyMessage}</p>
	{:else}
		{@render children()}
	{/if}

	{#if footer}
		<div class="card-footer">
			{@render footer()}
		</div>
	{/if}
</div>

<style>
	.card {
		background: #11161f;
		border: 1px solid #263042;
		border-radius: 8px;
		padding: 24px;
		box-sizing: border-box;
	}

	.card-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 16px;
	}

	.eyebrow {
		margin: 0 0 6px 0;
		font-size: 12px;
		color: #34d399;
		letter-spacing: 0.08em;
	}

	h2 {
		margin: 0;
		font-size: 18px;
		color: #f9fafb;
	}

	.header-action {
		font-size: 12px;
		padding-top: 2px;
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

	.card-footer {
		margin-top: 16px;
		padding-top: 12px;
		border-top: 1px solid #1f2937;
		display: flex;
		justify-content: flex-end;
		font-size: 13px;
	}
</style>
