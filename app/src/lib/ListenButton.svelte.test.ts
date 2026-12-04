import { beforeEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { userEvent } from 'vitest/browser';
import { localizeUnit, type PackManifest, type Unit, type UnitText } from '@langclick/pack-format';
import pack from '../../../packs/uk/pack.json';
import days from '../../../packs/uk/units/days.json';
import daysText from '../../../packs/uk/layers/en/units/days.json';
import brat from '../../../packs/uk/units/brat-sentences.json';
import bratText from '../../../packs/uk/layers/en/units/brat-sentences.json';
import { resetLanguages } from './language.svelte';
import { loadProgress, resetProgressMirror } from './progress.svelte';
import { forgetRound } from './quizRound';
import OverviewView from './OverviewView.svelte';
import QuizView from './QuizView.svelte';

const manifest = pack as unknown as PackManifest;
const daysUnit = localizeUnit(days as unknown as Unit, daysText as UnitText, undefined, {});
const bratUnit = localizeUnit(brat as unknown as Unit, bratText as UnitText, undefined, {});

const speakerOf = (id: string) =>
	document
		.querySelector(`[data-cell-id="${id}"]`)
		?.parentElement?.querySelector<HTMLElement>('.listen .speaker');
const menuLinks = () => [...document.querySelectorAll<HTMLAnchorElement>('.listen .menu a')];

beforeEach(async () => {
	localStorage.clear();
	resetLanguages({ compareWith: null, explainIn: 'en' });
	resetProgressMirror();
	await loadProgress(manifest.id);
});

describe('the listen menu', () => {
	it('lists every word site in Overview, each opening on the word without its stress', async () => {
		render(OverviewView, { pack: manifest, unit: daysUnit });
		await userEvent.click(speakerOf('ponedilok')!);
		const links = menuLinks();
		expect(links.map((link) => link.textContent)).toEqual([
			'Forvo',
			'Wiktionary',
			'Google Translate',
			'Microsoft Translator',
			'Reverso Context',
			'YouGlish'
		]);
		for (const link of links) {
			expect(link.target).toBe('_blank');
			expect(link.rel).toBe('noopener noreferrer');
			expect(link.href.startsWith('https://')).toBe(true);
			expect(decodeURIComponent(link.href)).toContain('понеділок');
		}
	});

	it('does not open the cell when pressed, and closes on Escape with focus back on it', async () => {
		render(OverviewView, { pack: manifest, unit: daysUnit });
		await userEvent.click(speakerOf('ponedilok')!);
		expect(document.querySelector('.note')).toBeNull();
		menuLinks()[0].focus();
		await userEvent.keyboard('{Escape}');
		expect(menuLinks()).toEqual([]);
		expect(document.activeElement).toBe(speakerOf('ponedilok'));
	});

	it('offers a sentence only the sites that take sentences, filled in', async () => {
		render(OverviewView, { pack: manifest, unit: bratUnit });
		await userEvent.click(speakerOf('gen.sg')!);
		const links = menuLinks();
		expect(links.map((link) => link.textContent)).toEqual([
			'Google Translate',
			'Microsoft Translator',
			'Reverso Context'
		]);
		expect(decodeURIComponent(links[0].href)).toContain('text=У мене немає старшого брата.');
	});

	it('puts the site chosen last first', async () => {
		render(OverviewView, { pack: manifest, unit: daysUnit });
		await userEvent.click(speakerOf('ponedilok')!);
		const reverso = menuLinks().find((link) => link.textContent === 'Reverso Context')!;
		// Opening a new tab is the browser's business: only the choice matters here.
		reverso.addEventListener('click', (event) => event.preventDefault());
		await userEvent.click(reverso);
		await userEvent.click(speakerOf('vivtorok')!);
		expect(menuLinks()[0].textContent).toBe('Reverso Context');
	});

	it('appears in Quiz only once an answer is shown', async () => {
		forgetRound(manifest.id, daysUnit.id);
		render(QuizView, { pack: manifest, unit: daysUnit });
		expect(document.querySelectorAll('.listen')).toHaveLength(0);
	});
});
