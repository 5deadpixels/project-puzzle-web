<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LeaderboardEntry } from '#lib/leaderboard.ts';
	import LeaderboardCard from './LeaderboardCard.svelte';
	import LeaderboardTable from './LeaderboardTable.svelte';

	type Props = {
		entries?: LeaderboardEntry[];
		userId?: string;
		title?: string;
		eyebrow?: string;
		highlightId?: string;
		currentUserId?: string;
		showPlayer?: boolean;
		showMs?: boolean;
		emptyMessage?: string;
		headerAction?: Snippet;
		footer?: Snippet;
	};

	let {
		entries: providedEntries,
		userId,
		title,
		eyebrow,
		highlightId,
		currentUserId,
		showPlayer = true,
		showMs = false,
		emptyMessage,
		headerAction,
		footer
	}: Props = $props();

	let fetchedEntries = $state<LeaderboardEntry[]>([]);
	let loading = $state(false);
	let error = $state<string | null>(null);

	const isControlled = $derived(providedEntries !== undefined);
	const entries = $derived(providedEntries ?? fetchedEntries);

	const url = $derived(
		userId ? `/api/leaderboard/${encodeURIComponent(userId)}` : '/api/leaderboard'
	);

	const heading = $derived(title ?? (userId ? 'Your best games' : 'Global leaderboard'));

	$effect(() => {
		if (isControlled) {
			loading = false;
			error = null;
			return;
		}

		let cancelled = false;
		loading = true;
		error = null;

		fetch(url)
			.then(async (res) => {
				if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
				return (await res.json()) as LeaderboardEntry[];
			})
			.then((data) => {
				if (!cancelled) fetchedEntries = data;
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
</script>

<LeaderboardCard
	title={heading}
	{eyebrow}
	loading={!isControlled && loading}
	error={isControlled ? null : error}
	empty={entries.length === 0}
	{emptyMessage}
	{headerAction}
	{footer}
>
	<LeaderboardTable {entries} {highlightId} {currentUserId} {showPlayer} {showMs} />
</LeaderboardCard>
