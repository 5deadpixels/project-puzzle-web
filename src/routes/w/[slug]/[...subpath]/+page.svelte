<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

{#if data.kind === 'WIKI'}
	<div class="wiki-container">
		<div class="wiki-header">
			<h1>HIDDEN WIKI // LEVEL {data.level}</h1>
			<p>
				{data.links.length} indexed nodes discovered.{#if data.level < 3}
					One node links deeper.{/if} All 3 key fragments are scattered across the wikis.
			</p>
		</div>

		<ul class="wiki-list">
			{#each data.links as link, idx (link.slug)}
				<li class="wiki-item">
					<span class="node-idx">{String(idx + 1).padStart(2, '0')}</span>
					<div class="node-body">
						<a href={resolve('/w/[slug]/[...subpath]', { slug: link.slug, subpath: '' })}>
							{link.title}
						</a>
						<p>{link.description}</p>
					</div>
				</li>
			{/each}
		</ul>
	</div>
{:else}
	<iframe src={data.iframeSrc} title="In-game hidden site" class="site-frame"></iframe>
{/if}

<style>
	.wiki-container {
		max-width: 820px;
		margin: 0 auto;
		padding: 28px 20px 48px;
	}

	.wiki-header {
		border-bottom: 1px solid #263042;
		padding-bottom: 14px;
		margin-bottom: 20px;
	}

	.wiki-header h1 {
		margin: 0 0 6px 0;
		font-size: 22px;
		color: #34d399;
		letter-spacing: 0.05em;
	}

	.wiki-header p {
		margin: 0;
		font-size: 13px;
		color: #9ca3af;
	}

	.wiki-list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 10px;
	}

	.wiki-item {
		display: flex;
		gap: 14px;
		padding: 12px 14px;
		background: #11161f;
		border: 1px solid #222b3a;
		border-radius: 5px;
	}

	.wiki-item:hover {
		border-color: #34d399;
	}

	.node-idx {
		color: #6b7280;
		font-size: 13px;
		padding-top: 2px;
	}

	.node-body a {
		color: #60a5fa;
		font-size: 15px;
		font-weight: 700;
		text-decoration: none;
	}

	.node-body a:hover {
		text-decoration: underline;
	}

	.node-body p {
		margin: 4px 0 0 0;
		font-size: 13px;
		color: #9ca3af;
	}

	.site-frame {
		display: block;
		width: 100%;
		height: 100%;
		border: none;
		background: #ffffff;
	}
</style>
