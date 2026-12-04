// What a review asks, across many boards. Kept apart from the reactive mirror so the
// queue is a plain value, fixed when the review starts.

import type { LocalUnit } from '@langclick/pack-format';
import { dueCells } from './progress.svelte';
import { todayLocalDate, type Skill } from './progressRepository';

const SKILLS: Skill[] = ['recognise', 'produce'];

export interface ReviewBoard {
	unit: LocalUnit;
	skill: Skill;
	/** The items this board asks. */
	due: Set<string>;
}

/** A review across these units: one board per unit and skill with anything due. A card
 * belongs to an item, and one item can sit on several boards (the same word in two
 * lessons), so each due item is asked once per skill, on the first board that has it. */
export function reviewQueue(
	packId: string,
	units: readonly LocalUnit[],
	today = todayLocalDate()
): ReviewBoard[] {
	const claimed: Record<string, true> = {};
	return units.flatMap((unit) =>
		SKILLS.flatMap((skill) => {
			const items = dueCells(packId, unit, today, skill)
				.map((cell) => cell.item)
				.filter((item) => {
					const key = `${skill}:${item}`;
					if (claimed[key]) return false;
					claimed[key] = true;
					return true;
				});
			return items.length ? [{ unit, skill, due: new Set(items) }] : [];
		})
	);
}

/** How many items a review across these units asks: each due card counted once. */
export function dueTotal(
	packId: string,
	units: readonly LocalUnit[],
	today = todayLocalDate()
): number {
	return reviewQueue(packId, units, today).reduce((sum, board) => sum + board.due.size, 0);
}
