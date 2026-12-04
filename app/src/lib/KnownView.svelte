<script lang="ts">
	// Only what the player has earned: an answer appears at its first clean answer and
	// strengthens up to Known. Nothing here gives away what isn't earned. Placing on the
	// tray and typing are earned apart (#21), so a typing unit shows either (#74).
	import {
		shownText,
		type LocalCell,
		type LocalUnit,
		type PackManifest
	} from '@langclick/pack-format';
	import { resolve } from '$app/paths';
	import Board from './Board.svelte';
	import CellFace from './CellFace.svelte';
	import CellNote from './CellNote.svelte';
	import ListenButton from './ListenButton.svelte';
	import { KNOWN_CLEAN_STREAK } from './difficulty';
	import { t } from './language.svelte';
	import { levelOf, unitStarted } from './progress.svelte';
	import type { Skill } from './progressRepository';

	interface Props {
		pack: PackManifest;
		unit: LocalUnit;
		skill?: Skill;
	}

	let { pack, unit, skill = 'recognise' }: Props = $props();
	const here = $derived(resolve('/unit/[pack]/[unit]', { pack: pack.id, unit: unit.id }));
	let chosen = $state<LocalCell>();
	const current = $derived(unit.cells.find((cell) => cell.id === chosen?.id));

	const level = (cell: LocalCell) => levelOf(pack.id, cell, skill);
	const earned = (cell: LocalCell) => level(cell) > 0;
	const empty = $derived(skill === 'produce' ? t('known.emptyTyped') : t('known.empty'));
</script>

{#if unit.typing}
	<nav class="skill" aria-label={t('unit.known')}>
		<a href={here} aria-current={skill === 'recognise' ? 'true' : undefined}>{t('known.placed')}</a>
		<a href="{here}?skill=produce" aria-current={skill === 'produce' ? 'true' : undefined}
			>{t('known.typed')}</a
		>
	</nav>
{/if}

<p>
	{unitStarted(pack.id, unit, skill) ? t('known.hint', { count: KNOWN_CLEAN_STREAK }) : empty}
</p>

<Board
	{unit}
	spoken={(cell) => (earned(cell) ? shownText(cell) : t('cell.notEarned'))}
	classOf={(cell) => {
		if (!earned(cell)) return 'empty';
		const known = level(cell) >= KNOWN_CLEAN_STREAK;
		return `pickable ${known ? 'correct' : ''} ${cell.id === chosen?.id ? 'selected' : ''}`;
	}}
	onpick={(cell) => {
		if (earned(cell)) chosen = cell;
	}}
>
	{#snippet face(cell)}
		<CellFace {cell} lang={pack.language} showAnswer={earned(cell)} level={level(cell)} />
	{/snippet}
	{#snippet corner(cell)}
		{#if earned(cell)}<ListenButton {pack} {cell} />{/if}
	{/snippet}
</Board>

{#if current}
	<CellNote cell={current} lang={pack.language} />
{/if}

<style>
	p {
		margin: 0 0 0.75rem;
	}

	.skill {
		display: flex;
		gap: 0.75rem;
		margin-bottom: 0.5rem;
		font-size: 0.9rem;
	}

	.skill a[aria-current] {
		font-weight: 600;
		text-decoration: none;
	}
</style>
