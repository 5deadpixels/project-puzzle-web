<script lang="ts">
	import Leaderboard from '#lib/components/Leaderboard.svelte';
</script>

<svelte:head><title>Leaderboard</title></svelte:head>

<main class="leaderboard-page">
	<Leaderboard />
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