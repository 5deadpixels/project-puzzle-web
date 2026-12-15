<script lang="ts">
	import { resolve } from '$app/paths';
	import Leaderboard from '#lib/components/Leaderboard.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Leaderboard</title></svelte:head>

<main class="leaderboard-page">
	<Leaderboard currentUserId={data.user?.id}>
		{#snippet headerAction()}
			<a class="nav-link" href={resolve('/')}>← Lobby</a>
		{/snippet}
	</Leaderboard>
</main>

<style>
	:global(html, body) {
		margin: 0;
		padding: 0;
		background: #0a0c10;
		color: #e5e7eb;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
	}

	.leaderboard-page {
		min-height: 100vh;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding: 24px;
		background: #0a0c10;
	}

	.leaderboard-page :global(.card) {
		width: min(720px, 100%);
	}

	.nav-link {
		color: #34d399;
		text-decoration: none;
		font-size: 12px;
	}

	.nav-link:hover {
		text-decoration: underline;
	}
</style>
