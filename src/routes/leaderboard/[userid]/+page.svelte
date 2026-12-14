<script lang="ts">
	import Leaderboard from '#lib/components/Leaderboard.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Player leaderboard</title></svelte:head>

<main class="leaderboard-page">
	<Leaderboard userId={data.userid} title="Best games" />
</main>

<style>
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
</style>