<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	let now = $state(Date.now());
	let modalOpen = $state(false);
	let keyInput = $state('');
	let submitting = $state(false);
	let submitError = $state('');
	let wonDurationMs = $state<number | null>(null);
	let abandoning = $state(false);
	let bookmark = $derived(data.bookmark);
	let bookmarking = $state(false);
	let bookmarkSaved = $state(false);

	let remainingMs = $derived(Math.max(0, data.expiresAt - now));
	let isExpired = $derived(remainingMs <= 0 && wonDurationMs === null);

	function parseGamePath(path: string): { slug: string; subpath: string } {
		const qIdx = path.search(/[?#]/);
		const cleanPath = qIdx === -1 ? path : path.slice(0, qIdx);
		const trimmed = cleanPath.slice(3);
		const slashIdx = trimmed.indexOf('/');
		return {
			slug: slashIdx === -1 ? trimmed : trimmed.slice(0, slashIdx),
			subpath: slashIdx === -1 ? '' : trimmed.slice(slashIdx + 1)
		};
	}

	let formattedTimer = $derived.by(() => {
		const totalSec = Math.ceil(remainingMs / 1000);
		const mins = Math.floor(totalSec / 60);
		const secs = totalSec % 60;
		return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
	});

	function formatDuration(ms: number): string {
		const totalSec = Math.floor(ms / 1000);
		const mins = Math.floor(totalSec / 60);
		const secs = totalSec % 60;
		const remMs = ms % 1000;
		return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(remMs).padStart(3, '0')}`;
	}

	$effect(() => {
		now = Date.now();
		const interval = setInterval(() => {
			now = Date.now();
		}, 1000);
		return () => clearInterval(interval);
	});

	$effect(() => {
		function onMessage(event: MessageEvent) {
			if (event.origin !== window.location.origin) return;
			const payload = event.data as { type?: unknown; path?: unknown } | null;
			if (
				payload &&
				payload.type === 'PUZZLE_NAV' &&
				typeof payload.path === 'string' &&
				payload.path.startsWith('/w/')
			) {
				const { slug, subpath } = parseGamePath(payload.path);
				if (slug) {
					void goto(resolve('/w/[slug]/[...subpath]', { slug, subpath }));
				}
			}
		}

		window.addEventListener('message', onMessage);
		return () => window.removeEventListener('message', onMessage);
	});

	async function handleSubmitKey(event: SubmitEvent) {
		event.preventDefault();
		if (submitting || !keyInput.trim()) return;
		submitting = true;
		submitError = '';

		try {
			const res = await fetch('/api/game/submit-key', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ key: keyInput })
			});
			const result = (await res.json()) as {
				ok: boolean;
				durationMs?: number;
				reason?: string;
			};

			if (result.ok && typeof result.durationMs === 'number') {
				wonDurationMs = result.durationMs;
			} else if (result.reason === 'EXPIRED') {
				submitError = 'Session expired! Time ran out.';
			} else {
				submitError = 'Invalid key. Keep searching the wikis.';
			}
		} catch {
			submitError = 'Network error while verifying key.';
		} finally {
			submitting = false;
		}
	}

	async function handleBookmark() {
		if (bookmarking || isExpired) return;
		bookmarking = true;
		bookmarkSaved = false;
		try {
			const res = await fetch('/api/game/bookmark', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ path: page.url.pathname })
			});
			const result = (await res.json()) as {
				ok: boolean;
				bookmark?: { path: string; label: string };
			};
			if (result.ok && result.bookmark) {
				bookmark = result.bookmark;
				bookmarkSaved = true;
				setTimeout(() => {
					bookmarkSaved = false;
				}, 1500);
			}
		} finally {
			bookmarking = false;
		}
	}

	async function handleAbandon() {
		if (abandoning) return;
		abandoning = true;
		try {
			await fetch('/api/game/abandon', { method: 'POST' });
		} finally {
			await goto(resolve('/'));
		}
	}
</script>

<div class="shell">
	<header class="hud">
		<div class="hud-left">
			<span class="brand">SHADOWNET // POC</span>
			<a
				class="hud-btn"
				href={resolve('/w/[slug]/[...subpath]', { slug: data.wiki1Slug, subpath: '' })}
			>
				Wiki 1
			</a>
			{#if bookmark}
				{@const bmParts = parseGamePath(bookmark.path)}
				<a
					class="hud-btn bookmark-link"
					href={resolve('/w/[slug]/[...subpath]', bmParts)}
					title={bookmark.path}
				>
					★ {bookmark.label}
				</a>
			{/if}
		</div>

		<div class="hud-center">
			<span class="timer" class:danger={remainingMs <= 60_000}>
				{formattedTimer}
			</span>
		</div>

		<div class="hud-right">
			<button
				type="button"
				class="hud-btn"
				onclick={handleBookmark}
				disabled={isExpired || bookmarking}
				title="Save current page as your single bookmark (replaces previous)"
			>
				{bookmarkSaved ? 'Saved!' : '☆ Bookmark'}
			</button>
			<button
				type="button"
				class="hud-btn primary"
				onclick={() => {
					submitError = '';
					modalOpen = true;
				}}
				disabled={isExpired}
			>
				Submit Key
			</button>
			<button type="button" class="hud-btn danger" onclick={handleAbandon} disabled={abandoning}>
				{abandoning ? 'Abandoning...' : 'Abandon'}
			</button>
		</div>
	</header>

	{#if isExpired}
		<div class="expired-banner">
			<span>Session expired. All node slugs for this run have been invalidated.</span>
			<a href={resolve('/')}>Return to Lobby</a>
		</div>
	{/if}

	<main class="viewport">
		{@render children()}
	</main>
</div>

{#if modalOpen || wonDurationMs !== null}
	<div
		class="modal-backdrop"
		role="dialog"
		aria-modal="true"
		aria-label="Submit Secret Key"
	>
		<div class="modal">
			{#if wonDurationMs !== null}
				<h2>ACCESS GRANTED</h2>
				<p class="win-copy">You assembled and verified the full session key.</p>
				<p class="win-time">Completion time: <strong>{formatDuration(wonDurationMs)}</strong></p>
				<div class="modal-actions">
					<a class="hud-btn primary" href={resolve('/')}>Back to Lobby</a>
				</div>
			{:else}
				<h2>Submit Session Key</h2>
				<p class="modal-hint">Concatenate the 3 hex chunks found across Wiki 1, 2, and 3 (24 chars).</p>
				<form onsubmit={handleSubmitKey}>
					<input
						type="text"
						class="key-input"
						placeholder="e.g. a1b2c3d4e5f60718293a4b5c"
						bind:value={keyInput}
						autocomplete="off"
						spellcheck="false"
					/>
					{#if submitError}
						<p class="error-text">{submitError}</p>
					{/if}
					<div class="modal-actions">
						<button type="button" class="hud-btn" onclick={() => (modalOpen = false)}>
							Cancel
						</button>
						<button type="submit" class="hud-btn primary" disabled={submitting}>
							{submitting ? 'Verifying...' : 'Verify Key'}
						</button>
					</div>
				</form>
			{/if}
		</div>
	</div>
{/if}

<style>
	:global(html, body) {
		margin: 0;
		padding: 0;
		height: 100%;
		background: #0a0c10;
		color: #e5e7eb;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
	}

	.shell {
		display: flex;
		flex-direction: column;
		height: 100vh;
		width: 100vw;
		overflow: hidden;
	}

	.hud {
		height: 52px;
		flex: 0 0 52px;
		background: #11161f;
		border-bottom: 1px solid #263042;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 16px;
		gap: 12px;
	}

	.hud-left,
	.hud-right {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.brand {
		font-weight: 700;
		color: #34d399;
		letter-spacing: 0.06em;
		font-size: 13px;
	}

	.timer {
		font-size: 18px;
		font-weight: 700;
		color: #f9fafb;
		background: #18202c;
		border: 1px solid #2c384e;
		padding: 4px 14px;
		border-radius: 4px;
	}

	.timer.danger {
		color: #f87171;
		border-color: #7f1d1d;
	}

	.hud-btn {
		background: #1b2432;
		color: #e5e7eb;
		border: 1px solid #334155;
		padding: 6px 12px;
		border-radius: 4px;
		font-family: inherit;
		font-size: 13px;
		cursor: pointer;
		text-decoration: none;
		display: inline-flex;
		align-items: center;
	}

	.hud-btn:hover:not(:disabled) {
		background: #253144;
	}

	.hud-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.hud-btn.primary {
		background: #065f46;
		border-color: #10b981;
		color: #ecfdf5;
	}

	.hud-btn.primary:hover:not(:disabled) {
		background: #047857;
	}

	.hud-btn.danger {
		border-color: #7f1d1d;
		color: #fca5a5;
	}

	.hud-btn.bookmark-link {
		border-color: #b45309;
		color: #fcd34d;
	}

	.expired-banner {
		background: #450a0a;
		color: #fecaca;
		padding: 8px 16px;
		font-size: 13px;
		display: flex;
		justify-content: space-between;
		align-items: center;
		border-bottom: 1px solid #991b1b;
	}

	.expired-banner a {
		color: #fff;
		font-weight: 700;
	}

	.viewport {
		flex: 1 1 auto;
		min-height: 0;
		overflow: auto;
		background: #0a0c10;
	}

	.modal-backdrop {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.72);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 50;
	}

	.modal {
		width: min(460px, 92vw);
		background: #11161f;
		border: 1px solid #334155;
		border-radius: 6px;
		padding: 20px;
	}

	.modal h2 {
		margin: 0 0 8px 0;
		font-size: 17px;
		color: #34d399;
	}

	.modal-hint,
	.win-copy {
		margin: 0 0 14px 0;
		font-size: 13px;
		color: #9ca3af;
	}

	.win-time {
		font-size: 15px;
		margin: 0 0 18px 0;
		color: #f9fafb;
	}

	.key-input {
		width: 100%;
		box-sizing: border-box;
		padding: 10px;
		background: #0a0c10;
		border: 1px solid #334155;
		border-radius: 4px;
		color: #f9fafb;
		font-family: inherit;
		font-size: 14px;
		margin-bottom: 10px;
	}

	.error-text {
		color: #f87171;
		font-size: 13px;
		margin: 0 0 10px 0;
	}

	.modal-actions {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
		margin-top: 8px;
	}
</style>
