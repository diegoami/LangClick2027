<script lang="ts">
	// 🔊 beside a revealed answer: opens an outside site, in a new tab, on the word or
	// sentence. Nothing leaves the page until the learner picks a site. Board puts it
	// beside the cell's button rather than in it, since a button can't hold another.
	import { listenText, type LocalCell, type PackManifest } from '@langclick/pack-format';
	import { explanationLanguage, t } from './language.svelte';
	import { listenAddress, listenKind, listenServices, rememberChoice } from './listen';

	interface Props {
		pack: PackManifest;
		cell: LocalCell;
	}

	let { pack, cell }: Props = $props();
	let open = $state(false);
	let root = $state<HTMLElement>();
	let speaker = $state<HTMLElement>();

	// Read again on each opening, so the last choice made anywhere comes first.
	let openings = $state(0);
	const services = $derived.by(() => {
		void openings;
		return listenServices(pack, listenKind(cell));
	});
	const label = $derived(t('listen.label', { text: listenText(cell, pack.displayMarks) }));
	const address = (index: number) =>
		listenAddress(services[index], cell, pack, explanationLanguage());

	function toggle() {
		if (!open) openings += 1;
		open = !open;
	}

	function chose(index: number) {
		rememberChoice(pack.language, services[index].id);
		open = false;
	}
</script>

<svelte:window
	onclick={(event) => {
		if (open && !root?.contains(event.target as Node)) open = false;
	}}
	onkeydown={(event) => {
		if (open && event.key === 'Escape') {
			open = false;
			// Focus goes back to the badge, so keyboard use carries on where it was.
			if (root?.contains(document.activeElement)) speaker?.focus();
		}
	}}
/>

{#if services.length === 1}
	<span class="listen">
		<!-- eslint-disable svelte/no-navigation-without-resolve -- an outside address -->
		<a
			href={address(0)}
			class="speaker"
			target="_blank"
			rel="noopener noreferrer"
			aria-label="{label} ({services[0].name})"
			title="{label} ({services[0].name})"
			onclick={() => chose(0)}>🔊</a
		>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</span>
{:else if services.length > 1}
	<span class="listen" class:open bind:this={root}>
		<button
			type="button"
			class="speaker"
			aria-label={label}
			title={label}
			aria-haspopup="true"
			aria-expanded={open}
			bind:this={speaker}
			onclick={toggle}>🔊</button
		>
		{#if open}
			<ul class="menu">
				{#each services as service, i (service.id)}
					<li>
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an outside address -->
						<a href={address(i)} target="_blank" rel="noopener noreferrer" onclick={() => chose(i)}
							>{service.name}</a
						>
					</li>
				{/each}
			</ul>
		{/if}
	</span>
{/if}

<style>
	/* A badge on the cell's corner, half over the gap between cells, so it keeps off
	   the answer even in a crowded table. */
	.listen {
		position: absolute;
		top: -0.3rem;
		right: -0.3rem;
		z-index: 1;
	}

	/* Above every other cell's badge, so they don't show through the menu. */
	.listen.open {
		z-index: 3;
	}

	.speaker {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 1.3rem;
		height: 1.3rem;
		padding: 0;
		border: 1px solid var(--line);
		border-radius: 50%;
		background: var(--card);
		font-size: 0.65rem;
		line-height: 1;
		text-decoration: none;
		cursor: pointer;
	}

	.speaker:hover,
	.speaker:focus-visible,
	.speaker[aria-expanded='true'] {
		border-color: var(--accent);
		background: var(--accent-soft);
	}

	.menu {
		position: absolute;
		top: 100%;
		right: 0;
		z-index: 2;
		min-width: 11rem;
		margin: 0.2rem 0 0;
		padding: 0.25rem 0;
		border: 1px solid var(--line);
		border-radius: 0.4rem;
		background: var(--card);
		box-shadow: 0 2px 8px rgb(0 0 0 / 15%);
		list-style: none;
		text-align: left;
	}

	.menu a {
		display: block;
		padding: 0.4rem 0.75rem;
		font-size: 0.9rem;
		white-space: nowrap;
	}

	.menu a:hover,
	.menu a:focus-visible {
		background: var(--accent-soft);
	}
</style>
