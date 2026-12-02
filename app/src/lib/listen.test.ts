import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateListen, type LocalCell, type PackManifest } from '@langclick/pack-format';
import uk from '../../../packs/uk/pack.json';
import sv from '../../../packs/sv/pack.json';
import ja from '../../../packs/ja/pack.json';
import {
	LISTEN_SERVICES,
	lastChosen,
	listenAddress,
	listenKind,
	listenServices,
	rememberChoice
} from './listen';

const ukPack = uk as unknown as PackManifest;
const svPack = sv as unknown as PackManifest;
const jaPack = ja as unknown as PackManifest;
const ids = (pack: PackManifest, kind: 'word' | 'sentence', preferred?: string) =>
	listenServices(pack, kind, preferred).map((service) => service.id);
const service = (id: string) => LISTEN_SERVICES.find((entry) => entry.id === id)!;

const ponedilok = { text: 'понеділок', display: 'понеді́лок' } as LocalCell;
const sentence = {
	text: 'сплю',
	display: 'сплю́',
	sentence: 'Я ___ вночі.'
} as LocalCell;

function fakeStorage(): Storage {
	const data = new Map<string, string>();
	return {
		get length() {
			return data.size;
		},
		clear: () => data.clear(),
		getItem: (key) => data.get(key) ?? null,
		key: (index) => [...data.keys()][index] ?? null,
		removeItem: (key) => void data.delete(key),
		setItem: (key, value) => void data.set(key, value)
	};
}

beforeEach(() => {
	vi.stubGlobal('localStorage', fakeStorage());
});

describe('the app services', () => {
	it('pass the same checks as a pack', () => {
		const problems: string[] = [];
		validateListen(LISTEN_SERVICES, (problem) => problems.push(problem));
		expect(problems).toEqual([]);
	});
});

describe('listenKind', () => {
	it('hears a sentence cell as a sentence, any other as a word', () => {
		expect(listenKind(sentence)).toBe('sentence');
		expect(listenKind(ponedilok)).toBe('word');
	});
});

describe('listenServices', () => {
	it('offers every general site for a word', () => {
		expect(ids(ukPack, 'word')).toEqual([
			'forvo',
			'wiktionary',
			'google',
			'bing',
			'reverso',
			'youglish'
		]);
	});

	it('offers only the sites that take sentences for a sentence', () => {
		expect(ids(ukPack, 'sentence')).toEqual(['google', 'bing', 'reverso']);
	});

	it("adds a pack's own sites after the general ones", () => {
		expect(ids(jaPack, 'word').at(-1)).toBe('ojad');
		expect(ids(svPack, 'word').at(-1)).toBe('lexin');
		expect(ids(ukPack, 'word')).not.toContain('ojad');
		expect(ids(jaPack, 'sentence')).not.toContain('ojad');
	});

	it('puts the site chosen last first, and ignores one that does not fit', () => {
		expect(ids(ukPack, 'word', 'reverso')).toEqual([
			'reverso',
			'forvo',
			'wiktionary',
			'google',
			'bing',
			'youglish'
		]);
		expect(ids(ukPack, 'sentence', 'forvo')).toEqual(['google', 'bing', 'reverso']);
	});
});

describe('remembering the choice', () => {
	it('is kept per language', () => {
		rememberChoice('uk', 'bing');
		rememberChoice('sv', 'lexin');
		expect(lastChosen('uk')).toBe('bing');
		expect(lastChosen('sv')).toBe('lexin');
		expect(lastChosen('ja')).toBeUndefined();
		expect(ids(ukPack, 'word')[0]).toBe('bing');
	});

	it('survives storage that holds something else', () => {
		localStorage.setItem('langclick:listen:v1', '[not json');
		expect(lastChosen('uk')).toBeUndefined();
		rememberChoice('uk', 'google');
		expect(lastChosen('uk')).toBe('google');
	});
});

describe('listenAddress', () => {
	const at = (id: string, cell: LocalCell, pack = ukPack, explainIn = 'en') =>
		decodeURIComponent(listenAddress(service(id), cell, pack, explainIn));

	it('opens each site on the word, without its stress mark', () => {
		expect(at('forvo', ponedilok)).toBe('https://forvo.com/word/понеділок/#uk');
		expect(at('wiktionary', ponedilok)).toBe('https://en.wiktionary.org/wiki/понеділок#Ukrainian');
		expect(at('reverso', ponedilok)).toBe(
			'https://context.reverso.net/translation/ukrainian-english/понеділок'
		);
		expect(at('youglish', ponedilok)).toBe('https://youglish.com/pronounce/понеділок/ukrainian');
		expect(at('forvo', ponedilok)).not.toContain('́');
	});

	it('translates into the language of explanations', () => {
		expect(at('google', ponedilok, ukPack, 'pl')).toBe(
			'https://translate.google.com/?sl=uk&tl=pl&text=понеділок&op=translate'
		);
		expect(at('bing', ponedilok, ukPack, 'ru')).toBe(
			'https://www.bing.com/translator?from=uk&to=ru&text=понеділок'
		);
	});

	it('translates into English when explanations are in the language itself', () => {
		expect(at('google', ponedilok, ukPack, 'uk')).toContain('&tl=en&');
	});

	it('sends a sentence with its answer filled in', () => {
		expect(at('google', sentence)).toContain('text=Я сплю вночі.&');
	});

	it('names other languages too', () => {
		const word = { text: 'hund' } as LocalCell;
		expect(at('wiktionary', word, svPack)).toBe('https://en.wiktionary.org/wiki/hund#Swedish');
		expect(at('reverso', { text: '月曜日' } as LocalCell, jaPack)).toBe(
			'https://context.reverso.net/translation/japanese-english/月曜日'
		);
	});
});
