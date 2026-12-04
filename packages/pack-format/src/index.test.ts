import { describe, expect, it } from 'vitest';
import {
	answerOf,
	checkTargets,
	sentenceParts,
	layerNames,
	listenText,
	listenUrl,
	localizeUnit,
	offeredFor,
	validateChecks,
	validatePack,
	type Cell,
	type ContentCheck,
	type Layer,
	type Layers,
	type ListenService,
	type PackManifest,
	type Unit
} from './index.js';

const STRESS = '́';
const sources = [{ title: 'A source', url: 'https://example.org/' }];

const pack: PackManifest = {
	id: 'test',
	language: 'uk',
	scripts: ['Cyrl'],
	licence: 'CC-BY-SA-4.0',
	formatVersion: 3,
	version: '1.0.0',
	comparisons: ['ru', 'pl'],
	explanations: ['en'],
	overlays: ['ru-en'],
	sections: ['main'],
	lessons: [{ id: 'l1', section: 'main', units: ['table', 'grid'], study: [] }],
	forbiddenLetters: 'ёъыэ',
	displayMarks: STRESS
};

const table: Unit = {
	id: 'table',
	sources,
	layout: { type: 'table', rows: ['r1'], columns: ['c1', 'c2'] },
	cells: [
		{
			id: 'a',
			item: 'i:a',
			text: 'кімнаті',
			display: `кімна${STRESS}ті`,
			ipa: '/kimˈnati/',
			row: 'r1',
			col: 'c1'
		},
		{ id: 'b', item: 'i:b', text: 'кімнату', row: 'r1', col: 'c2' }
	]
};

const grid: Unit = {
	id: 'grid',
	sources,
	layout: { type: 'grid', size: 2 },
	cells: [
		{ id: 'x', item: 'i:x', text: 'брат', concepts: ['c1'] },
		{ id: 'y', item: 'i:y', text: 'син', clue: '/sɪn/' }
	]
};

const baseLayer = (): Layer => ({
	course: {
		sections: { main: { title: 'Main' } },
		lessons: { l1: { title: 'Lesson one' } },
		concepts: { c1: { title: 'A concept', body: 'What it means.' } }
	},
	units: {
		table: { title: 'A table', summary: 'Sum', headers: { r1: 'One', c1: 'A', c2: 'B' } },
		grid: { title: 'A grid', summary: 'Sum', cells: { x: { clue: 'brother', note: 'A note.' } } }
	}
});

const overlayLayer = (): Layer => ({
	course: { concepts: { c1: { title: 'A concept', body: 'As a Russian speaker sees it.' } } },
	units: {
		grid: {
			cells: {
				x: { contrast: 'The same in Russian.' },
				y: { falseFriend: { kind: 'homograph', form: 'син', means: 'blue' } }
			}
		}
	}
});

const layers = (): Layers => ({ en: baseLayer(), 'ru-en': overlayLayer() });

const problems = (units: Unit[], manifest = pack, set = layers()) =>
	validatePack(manifest, units, set).map((issue) => issue.problem);

function withCell(unit: Unit, id: string, change: Partial<Cell>): Unit {
	return {
		...unit,
		cells: unit.cells.map((cell) => (cell.id === id ? { ...cell, ...change } : cell))
	};
}

describe('validatePack: sentences', () => {
	const cell = (id: string, text: string, sentence?: string): Cell => ({
		id,
		item: `s:${id}`,
		text,
		sentence
	});
	const unit = (cells: Cell[]): Unit => ({
		id: 'grid',
		sources: [{ title: 'A source', url: 'https://example.org/' }],
		layout: { type: 'sentences', size: cells.length },
		cells
	});
	const glossed = (ids: string[]) => {
		const set = layers();
		delete set['ru-en'].units.grid;
		set.en.units.grid = {
			title: 'Sentences',
			summary: 'In use.',
			cells: Object.fromEntries(ids.map((id) => [id, { sentenceGloss: 'A meaning.' }]))
		};
		return set;
	};

	it('passes a good one', () => {
		const good = unit([
			cell('a', 'кімнату', 'Я бачу цю ___.'),
			cell('b', 'кімнати', 'Ці ___ тут.')
		]);
		expect(problems([table, good], pack, glossed(['a', 'b']))).toEqual([]);
	});

	it.each([
		['no sentence', undefined],
		['no gap', 'Я бачу кімнату.'],
		['two gaps', '___ бачу ___.']
	])('fails %s', (_what, sentence) => {
		expect(
			problems([table, unit([cell('a', 'кімнату', sentence)])], pack, glossed(['a']))
		).toContain('cell a needs a sentence with one gap');
	});

	it('fails a sentence that contains its answer', () => {
		const bad = unit([cell('a', 'кімнату', 'Цю кімна\u0301ту ___ бачу.')]);
		expect(problems([table, bad], pack, glossed(['a']))).toContain(
			'sentence "Цю кімна\u0301ту ___ бачу." gives away the answer'
		);
	});

	it('leaves a longer word that only starts with the answer', () => {
		const good = unit([cell('a', 'кімнат', "Я бачу кімнату і ще п'ять ___.")]);
		expect(problems([table, good], pack, glossed(['a']))).toEqual([]);
	});

	it('fails one sentence with two answers', () => {
		const bad = unit([cell('a', 'кімнату', 'Я бачу ___.'), cell('b', 'кімнати', 'Я бачу ___.')]);
		expect(problems([table, bad], pack, glossed(['a', 'b']))).toContain(
			'sentence "Я бачу ___." fits both кімнату and кімнати'
		);
	});

	it('fails a forbidden letter in a sentence', () => {
		const bad = unit([cell('a', 'кімнату', 'Мы бачу ___.')]);
		expect(problems([table, bad], pack, glossed(['a']))).toContain(
			'cell a contains the forbidden letter ы'
		);
	});

	it("needs a gloss in a language other than the pack's own", () => {
		const good = unit([cell('a', 'кімнату', 'Я бачу цю ___.')]);
		expect(problems([table, good], pack, glossed([]))).toContain('sentence a has no gloss');
	});
});

describe('validatePack: typing', () => {
	it('passes other accepted forms', () => {
		const good = withCell(grid, 'x', { alsoAccepted: ['брата'] });
		expect(problems([table, good])).toEqual([]);
	});

	it.each([
		['repeats the answer', (text: string) => [text], 'repeats the answer'],
		['has a mark', () => ['бра\u0301та'], 'contains a display mark'],
		['has another script', () => ['brata'], "outside the pack's scripts"],
		['has a forbidden letter', () => ['браты'], 'forbidden letter ы']
	])('fails an accepted form that %s', (_what, forms, problem) => {
		const cell = grid.cells.find((c) => c.id === 'x')!;
		const bad = withCell(grid, 'x', { alsoAccepted: forms(cell.text) });
		expect(problems([table, bad]).join()).toContain(problem);
	});

	it('fails typing a unit whose answer is its marks', () => {
		const bad = {
			...grid,
			typing: true,
			compareDisplay: true,
			cells: grid.cells.map((cell) => ({ ...cell, display: cell.display ?? cell.text }))
		};
		expect(problems([table, bad])).toContain('typing ignores marks, so it cannot ask for them');
	});
});

describe('sentenceParts', () => {
	it('splits around the gap', () => {
		expect(sentenceParts('Я бачу ___!')).toEqual(['Я бачу ', '!']);
	});

	it('keeps a sentence without a gap whole', () => {
		expect(sentenceParts('Я бачу')).toEqual(['Я бачу', '']);
	});
});

describe('validatePack: the pack', () => {
	it('passes a good pack', () => {
		expect(validatePack(pack, [table, grid], layers())).toEqual([]);
	});

	it('fails a unit that is listed but missing', () => {
		expect(problems([table])).toContain('unit grid is listed but missing');
	});

	it('fails a unit in no lesson', () => {
		const stray = { ...grid, id: 'stray' };
		expect(problems([table, grid, stray])).toContain('unit stray is not in any lesson');
	});

	it('fails a lesson in an unknown section', () => {
		const bad = { ...pack, lessons: [{ ...pack.lessons[0], section: 'other' }] };
		expect(problems([table, grid], bad)).toContain('lesson l1 is in unknown section other');
	});

	it('fails a section with no title', () => {
		const set = layers();
		delete set.en.course.sections?.main;
		expect(problems([table, grid], pack, set)).toContain('section main has no title');
	});

	it('fails a unit in two lessons', () => {
		const twice = {
			...pack,
			lessons: [...pack.lessons, { id: 'l2', section: 'main', units: ['grid'], study: [] }]
		};
		expect(problems([table, grid], twice)).toContain('a unit is listed in more than one lesson');
	});

	it('fails a wrong format version or version', () => {
		expect(problems([table, grid], { ...pack, formatVersion: 1 })).toContain(
			'format version 1, expected 3'
		);
		expect(problems([table, grid], { ...pack, version: 'one' })).toContain(
			'version "one" is not X.Y.Z'
		);
	});

	it('fails a manifest with no licence or scripts', () => {
		expect(problems([table, grid], { ...pack, licence: '' })).toContain('manifest has no licence');
		expect(problems([table, grid], { ...pack, scripts: [] })).toContain('manifest has no scripts');
	});

	it('reports a bad script name once, instead of throwing or repeating it per cell', () => {
		const found = problems([table, grid], { ...pack, scripts: ['NotAScript'] });
		expect(found.filter((problem) => problem.includes('not valid script names'))).toHaveLength(1);
	});

	it.each([
		['javascript:alert(1)', 'no title or web address'],
		['somewhere', 'no title or web address']
	])('fails a study link to %s', (url, problem) => {
		const bad = {
			...pack,
			lessons: [
				{
					id: 'l1',
					units: ['table', 'grid'],
					section: 'main',
					study: [{ kind: 'video' as const, title: 'A video', url }]
				}
			]
		};
		expect(problems([table, grid], bad).join()).toContain(problem);
	});

	it('fails an unknown study kind', () => {
		const bad = {
			...pack,
			lessons: [
				{
					id: 'l1',
					section: 'main',
					units: ['table', 'grid'],
					study: [{ kind: 'podcast' as 'video', title: 'A', url: 'https://example.org/' }]
				}
			]
		};
		expect(problems([table, grid], bad).join()).toContain('unknown study kind podcast');
	});

	it('fails an overlay that is not a known comparison and explanation', () => {
		const bad = { ...pack, overlays: ['de-en'] };
		const set = { ...layers(), 'de-en': overlayLayer() };
		expect(problems([table, grid], bad, set).join()).toContain('overlay de-en is not');
	});

	it('fails a layer the manifest does not list', () => {
		const set = { ...layers(), fr: baseLayer() };
		expect(problems([table, grid], pack, set)).toContain('layer fr is not in the manifest');
	});

	it('fails a listed layer that is missing', () => {
		const set = layers();
		delete set['ru-en'];
		expect(problems([table, grid], pack, set)).toContain('is listed but missing');
	});
});

describe('listenText', () => {
	it('drops the stress mark and composes the text', () => {
		const text = listenText({ text: 'понеділок', display: 'понеді\u0301лок' }, STRESS);
		expect(text).toBe('понеділок');
		expect(text).toBe(text.normalize('NFC'));
	});

	it('fills a sentence with its answer', () => {
		const cell = { text: 'сплю', display: 'сплю\u0301', sentence: 'Я ___ вночі.' };
		expect(listenText(cell, STRESS)).toBe('Я сплю вночі.');
	});

	it('keeps an accent that belongs to a letter', () => {
		expect(listenText({ text: 'ide\u0301' })).toBe('idé');
		expect(listenText({ text: 'idé' })).toBe('idé');
	});

	it('removes any other display mark the pack declares', () => {
		expect(listenText({ text: 'ab', display: 'a*b' }, '*')).toBe('ab');
	});
});

describe('listenUrl', () => {
	const values = {
		text: 'Я сплю вночі.',
		lang: 'uk',
		langName: 'Ukrainian',
		langname: 'ukrainian',
		to: 'en'
	};

	it('fills and encodes every placeholder', () => {
		expect(listenUrl('https://example.org/{langname}-{to}/{text}#{langName}', values)).toBe(
			'https://example.org/ukrainian-en/%D0%AF%20%D1%81%D0%BF%D0%BB%D1%8E%20%D0%B2%D0%BD%D0%BE%D1%87%D1%96.#Ukrainian'
		);
	});

	it('encodes characters that would end the address early', () => {
		expect(listenUrl('https://example.org/?q={text}', { ...values, text: 'a&b#c?d/e' })).toBe(
			'https://example.org/?q=a%26b%23c%3Fd%2Fe'
		);
	});

	it('leaves an unknown placeholder alone', () => {
		expect(listenUrl('https://example.org/{other}/{text}', values)).toContain('{other}');
	});
});

describe('validatePack: listen services', () => {
	const service: ListenService = {
		id: 'site',
		name: 'Site',
		url: 'https://example.org/{lang}/{text}',
		kinds: ['word']
	};
	const withListen = (...listen: ListenService[]) => problems([table, grid], { ...pack, listen });

	it('passes a good service', () => {
		expect(withListen(service)).toEqual([]);
	});

	it('fails an address that is not https', () => {
		expect(withListen({ ...service, url: 'http://example.org/{text}' })).toContain(
			'listen service site: address must be https'
		);
		expect(withListen({ ...service, url: 'javascript:{text}' })).toContain(
			'listen service site: address must be https'
		);
	});

	it('fails an unknown placeholder', () => {
		expect(withListen({ ...service, url: 'https://example.org/{word}/{text}' })).toContain(
			'listen service site: unknown placeholder {word}'
		);
	});

	it('fails an address with no text', () => {
		expect(withListen({ ...service, url: 'https://example.org/{lang}' })).toContain(
			'listen service site: address has no {text}'
		);
	});

	it('fails an unknown kind of text', () => {
		const bad = { ...service, kinds: ['letter'] } as unknown as ListenService;
		expect(withListen(bad)).toContain('listen service site: kinds must be some of word, sentence');
	});

	it('names a service with no id by its name', () => {
		const nameless = { ...service, id: undefined } as unknown as ListenService;
		expect(withListen(nameless)).toContain('listen service "Site" needs an id and name');
	});

	it('fails a service listed twice', () => {
		expect(withListen(service, service)).toContain('listen service site is listed twice');
	});
});

describe('validatePack: units and cells', () => {
	it('fails a table with a missing cell', () => {
		const holed = { ...table, cells: [table.cells[0]] };
		expect(problems([holed, grid])).toContain('r1/c2 has 0 cells, expected 1');
	});

	it('accepts a gap a table declares, and fails a cell in it', () => {
		const layout = { ...table.layout, gaps: ['r1/c2'] } as Unit['layout'];
		const holed = { ...table, layout, cells: [table.cells[0]] };
		expect(problems([holed, grid])).toEqual([]);
		expect(problems([{ ...table, layout }, grid])).toContain('r1/c2 has 1 cells, expected 0');
	});

	it('fails a cell outside the board', () => {
		expect(problems([withCell(table, 'b', { row: 'nowhere' }), grid])).toContain(
			'cell b is outside the board'
		);
	});

	it('fails a grid of the wrong size', () => {
		expect(problems([table, { ...grid, cells: [grid.cells[0]] }])).toContain('1 cells, expected 2');
	});

	it('fails a forbidden letter in the answer or the example', () => {
		expect(problems([table, withCell(grid, 'x', { text: 'брыт' })])).toContain(
			'contains the forbidden letter ы'
		);
		expect(problems([table, withCell(grid, 'x', { example: 'РЫБА' })])).toContain(
			'contains the forbidden letter ы'
		);
	});

	it('allows those letters in a cognate, which is another language', () => {
		const cognates = { ru: { form: 'сын', ipa: '/sɨn/' } };
		expect(problems([table, withCell(grid, 'x', { cognates })])).toEqual([]);
	});

	it('fails a Latin lookalike hidden in Cyrillic text', () => {
		const homoglyph = withCell(grid, 'x', { text: 'брaт' }); // Latin a
		expect(problems([table, homoglyph]).join()).toContain("outside the pack's scripts");
	});

	it('accepts an apostrophe inside a word', () => {
		expect(problems([table, withCell(grid, 'x', { text: 'імʼя' })])).toEqual([]);
	});

	it('fails display differing from text by more than the stress mark', () => {
		const wrong = withCell(table, 'a', { display: `кімна${STRESS}ту` });
		expect(problems([wrong, grid]).join()).toContain('by more than marks');
	});

	it('fails a stress mark in a pack that declares no marks', () => {
		const manifest = { ...pack, displayMarks: undefined };
		expect(problems([table, grid], manifest).join()).toContain('by more than marks');
	});

	it('fails a display mark inside text, where a slip would show it', () => {
		const marked = withCell(table, 'b', { text: `кімна${STRESS}ту` });
		expect(problems([marked, grid]).join()).toContain('contains a display mark');
	});

	it('accepts combining marks in text when they are not declared as display marks', () => {
		const devanagari: PackManifest = { ...pack, scripts: ['Deva'], forbiddenLetters: undefined };
		const word = withCell(grid, 'x', { text: 'हिन्दी' });
		const other = withCell(word, 'y', { text: 'हिन्द' });
		const plain = {
			...table,
			cells: table.cells.map((cell, i) => ({
				...cell,
				text: i ? 'कमरा' : 'कमरे',
				display: undefined,
				ipa: undefined
			}))
		};
		expect(problems([plain, other], devanagari)).toEqual([]);
	});

	it.each(['кот', '/kit', '[кот]', 'kit'])('fails %s as a transcription', (ipa) => {
		expect(problems([withCell(table, 'b', { ipa }), grid]).join()).toContain('not a transcription');
	});

	it.each(['/ɦ/', '/t͡ʃ/', '[β̞]', '/kimˈnata/', '[lʲ]'])('accepts %s as a transcription', (ipa) => {
		expect(problems([withCell(table, 'b', { ipa }), grid])).toEqual([]);
	});

	it('fails marked stress that the transcription leaves out', () => {
		expect(problems([withCell(table, 'a', { ipa: '/kimnati/' }), grid]).join()).toContain(
			'marks stress'
		);
	});

	it('fails duplicate cell ids and items', () => {
		const twice = withCell(grid, 'y', { id: 'x', item: 'i:x', text: 'брат', clue: undefined });
		const found = problems([table, twice]);
		expect(found).toContain('duplicate cell id x');
		expect(found).toContain('duplicate item i:x');
	});

	it('fails one item with two different answers across units', () => {
		const clash = withCell(grid, 'x', { item: 'i:b' });
		expect(problems([table, clash]).join()).toContain('item i:b is');
	});

	it('fails a unit with no source, or a source with no web address', () => {
		expect(problems([{ ...table, sources: [] }, grid])).toContain('has no source');
		const bad = { ...table, sources: [{ title: 'Book', url: 'javascript:alert(1)' }] };
		expect(problems([bad, grid]).join()).toContain('no title or web address');
	});

	it('fails a cell with no text', () => {
		expect(problems([table, withCell(grid, 'y', { text: '' })])).toContain('has no text');
	});

	it('fails a unit that compares display on a cell with none', () => {
		expect(problems([{ ...table, compareDisplay: true }, grid])).toContain(
			'cell b needs a display to compare'
		);
	});

	it('fails a unit offered for an unknown comparison', () => {
		expect(problems([{ ...table, compareWith: ['de'] }, grid])).toContain(
			'offered for unknown comparison de'
		);
	});
});

describe('validatePack: layers', () => {
	function changeBase(change: (layer: Layer) => void): Layers {
		const set = layers();
		change(set.en);
		return set;
	}

	it('fails a base with no lesson title, unit title or summary', () => {
		expect(
			problems(
				[table, grid],
				pack,
				changeBase((l) => delete l.course.lessons?.l1)
			).join()
		).toContain('lesson l1 has no title');
		expect(
			problems(
				[table, grid],
				pack,
				changeBase((l) => delete l.units.table.title)
			)
		).toContain('has no title');
		expect(
			problems(
				[table, grid],
				pack,
				changeBase((l) => delete l.units.table.summary)
			)
		).toContain('has no summary');
	});

	it('fails a table header with no label', () => {
		const set = changeBase((l) => delete l.units.table.headers?.c1);
		expect(problems([table, grid], pack, set)).toContain('header c1 has no label');
	});

	it('fails a grid cell with no clue in either the core or the base', () => {
		const set = changeBase((l) => delete l.units.grid.cells?.x.clue);
		expect(problems([table, grid], pack, set)).toContain('grid cell x has no clue');
	});

	it('takes a clue from the core, which needs no translation', () => {
		expect(problems([table, grid])).toEqual([]);
	});

	it('fails two equal clues with different answers', () => {
		const set = changeBase((l) => {
			l.units.grid.cells = { x: { clue: 'same' }, y: { clue: 'same' } };
		});
		expect(problems([table, grid], pack, set)).toContain('clue "same" fits both брат and син');
	});

	it("fails a clue in the pack's own language that gives the answer away", () => {
		const own: PackManifest = { ...pack, explanations: ['uk'], overlays: [] };
		const uk = baseLayer();
		uk.units.grid.cells = { x: { clue: 'це Брат' } };
		expect(problems([table, grid], own, { uk }).join()).toContain('gives away the answer');
	});

	it('allows a translation that equals the answer, as a cognate does', () => {
		const set = changeBase((l) => {
			l.units.grid.cells = { x: { clue: 'брат' } };
		});
		expect(problems([table, grid], pack, set)).toEqual([]);
	});

	it('fails text for an unknown unit or cell', () => {
		expect(
			problems(
				[table, grid],
				pack,
				changeBase((l) => (l.units.nope = { title: 'x' }))
			).join()
		).toContain('text for unknown unit nope');
		const set = changeBase((l) => {
			l.units.grid.cells = { x: { clue: 'a' }, nope: { note: 'n' } };
		});
		expect(problems([table, grid], pack, set)).toContain('text for unknown cell nope');
	});

	it('fails a concept a cell uses but the base does not explain', () => {
		const set = changeBase((l) => delete l.course.concepts?.c1);
		expect(problems([table, grid], pack, set)).toContain('concept c1 has no text');
	});

	it('fails a concept with no body, or a bad source', () => {
		const empty = changeBase((l) => {
			l.course.concepts = { c1: { title: 'T', body: '' } };
		});
		expect(problems([table, grid], pack, empty)).toContain('needs a title and a body');
		const bad = changeBase((l) => {
			l.course.concepts = {
				c1: { title: 'T', body: 'B', sources: [{ title: 'S', url: 'nope' }] }
			};
		});
		expect(problems([table, grid], pack, bad).join()).toContain('no title or web address');
	});

	it('fails a bad false friend', () => {
		const set = layers();
		set['ru-en'].units.grid.cells = {
			y: { falseFriend: { kind: 'odd' as 'partial', form: '', means: '' } }
		};
		const found = problems([table, grid], pack, set);
		expect(found).toContain('unknown false-friend kind odd');
		expect(found).toContain('false friend needs a form and a meaning');
	});

	it('fails an example gloss on a cell with no example', () => {
		const set = changeBase((l) => {
			l.units.grid.cells = { x: { clue: 'a', exampleGloss: 'meaning' } };
		});
		expect(problems([table, grid], pack, set).join()).toContain('no example');
	});

	it("holds the pack's own language's base layer to the letter rule, but not overlays", () => {
		const own: PackManifest = { ...pack, explanations: ['uk'], overlays: ['ru-uk'] };
		const set: Layers = {
			uk: baseLayer(),
			'ru-uk': {
				course: { lessons: {} },
				units: { grid: { cells: { x: { contrast: 'Російське ы' } } } }
			}
		};
		expect(problems([table, grid], own, set)).toEqual([]);
		set.uk.units.grid.cells = { x: { clue: 'a', note: 'ы' } };
		expect(problems([table, grid], own, set)).toContain('contains the forbidden letter ы');
	});
});

describe('answerOf', () => {
	const cell = { text: 'замок', display: `за${STRESS}мок` };

	it('is the bare text by default', () => {
		expect(answerOf({}, cell)).toBe('замок');
	});

	it('is the marked form when the marks are the point', () => {
		expect(answerOf({ compareDisplay: true }, cell)).toBe(`за${STRESS}мок`);
	});
});

describe('layerNames', () => {
	it('finds the base and the overlay', () => {
		expect(layerNames(pack, 'ru', 'en')).toEqual({ base: 'en', overlay: 'ru-en' });
	});

	it('has no overlay for a comparison it does not offer in that language', () => {
		expect(layerNames(pack, 'pl', 'en')).toEqual({ base: 'en', overlay: undefined });
	});

	it('falls back to the first base for a language the pack is not explained in', () => {
		expect(layerNames(pack, 'ru', 'sv')).toEqual({ base: 'en', overlay: 'ru-en' });
	});

	it('works with no comparison chosen', () => {
		expect(layerNames(pack, undefined, 'en')).toEqual({ base: 'en', overlay: undefined });
	});
});

describe('offeredFor', () => {
	it('offers to everyone what names no comparison', () => {
		expect(offeredFor({}, 'ru')).toBe(true);
		expect(offeredFor({}, undefined)).toBe(true);
	});

	it('offers a limited thing only for its comparison', () => {
		expect(offeredFor({ compareWith: ['pl'] }, 'pl')).toBe(true);
		expect(offeredFor({ compareWith: ['pl'] }, 'ru')).toBe(false);
		expect(offeredFor({ compareWith: ['pl'] }, undefined)).toBe(false);
	});
});

describe('localizeUnit', () => {
	const set = layers();
	const course = { ...set.en.course, concepts: set['ru-en'].course.concepts };

	it('labels a table from the base', () => {
		const unit = localizeUnit(table, set.en.units.table, undefined, set.en.course);
		expect(unit.title).toBe('A table');
		expect(unit.layout).toEqual({
			type: 'table',
			rows: [{ id: 'r1', label: 'One' }],
			columns: [
				{ id: 'c1', label: 'A' },
				{ id: 'c2', label: 'B' }
			]
		});
	});

	it('merges core, base and overlay into a cell', () => {
		const unit = localizeUnit(grid, set.en.units.grid, set['ru-en'].units.grid, course);
		const x = unit.cells.find((cell) => cell.id === 'x');
		expect(x).toMatchObject({
			text: 'брат',
			clue: 'brother',
			note: 'A note.',
			contrast: 'The same in Russian.'
		});
		expect(unit.cells.find((cell) => cell.id === 'y')?.clue).toBe('/sɪn/');
	});

	it("gives a cell its concepts, with the overlay's explanation winning", () => {
		const unit = localizeUnit(grid, set.en.units.grid, set['ru-en'].units.grid, course);
		expect(unit.cells[0].conceptDetails).toEqual([
			{ id: 'c1', title: 'A concept', body: 'As a Russian speaker sees it.' }
		]);
	});
});

describe('content checks', () => {
	const units = [table, grid];
	const passing = (checker: string, set = layers()): ContentCheck => ({
		checker,
		entries: checkTargets(units, set).map((target) => ({ ...target, verdict: 'ok' }))
	});

	it('covers core facts and every layer', () => {
		const keys = checkTargets(units, layers()).map((target) => target.key);
		expect(keys).toContain('core/grid/x');
		expect(keys).toContain('en/lesson/l1');
		expect(keys).toContain('en/concept/c1');
		expect(keys).toContain('en/table');
		expect(keys).toContain('en/grid/x');
		expect(keys).toContain('ru-en/grid/y');
	});

	it('passes when two different checkers passed everything', () => {
		const targets = checkTargets(units, layers());
		expect(validateChecks(targets, [passing('one'), passing('two')])).toEqual([]);
	});

	it('fails with one check, or the same checker twice', () => {
		const targets = checkTargets(units, layers());
		expect(validateChecks(targets, [passing('one')])).toHaveLength(targets.length);
		expect(validateChecks(targets, [passing('one'), passing('one')])).toHaveLength(targets.length);
	});

	it.each(['problem', 'pending'] as const)('fails an item marked %s', (verdict) => {
		const targets = checkTargets(units, layers());
		const flagged = passing('two');
		const entry = flagged.entries.find((e) => e.key === 'core/grid/x');
		if (entry) entry.verdict = verdict;
		expect(validateChecks(targets, [passing('one'), flagged]).map((i) => i.where)).toEqual([
			'core/grid/x'
		]);
	});

	it('voids the check when a sentence is edited', () => {
		const checks = [passing('one'), passing('two')];
		const edited = [table, withCell(grid, 'x', { sentence: 'Новий ___.' })];
		expect(validateChecks(checkTargets(edited, layers()), checks).map((i) => i.where)).toEqual([
			'core/grid/x'
		]);
	});

	it.each([
		['an answer', 'core/grid/x', () => [table, withCell(grid, 'x', { text: 'сестра' })], layers()],
		['an IPA', 'core/grid/x', () => [table, withCell(grid, 'x', { ipa: '/brat/' })], layers()],
		['a cognate', 'core/grid/x', () => [table, withCell(grid, 'x', { cognates: {} })], layers()],
		[
			'an accepted form',
			'core/grid/x',
			() => [table, withCell(grid, 'x', { alsoAccepted: ['брата'] })],
			layers()
		],
		[
			'an item',
			'core/grid/x',
			() => [table, withCell(grid, 'x', { item: 'word:other' })],
			layers()
		],
		[
			'a concept',
			'core/grid/x',
			() => [table, withCell(grid, 'x', { concepts: ['other'] })],
			layers()
		]
	])('voids the check when %s is edited', (_what, key, edited, set) => {
		const checks = [passing('one'), passing('two')];
		const targets = checkTargets(edited(), set);
		expect(validateChecks(targets, checks).map((issue) => issue.where)).toEqual([key]);
	});

	it('voids the check when a layer text is edited', () => {
		const checks = [passing('one'), passing('two')];
		const set = layers();
		set['ru-en'].units.grid.cells = { x: { contrast: 'Different now.' } };
		const where = validateChecks(checkTargets(units, set), checks).map((issue) => issue.where);
		expect(where).toContain('ru-en/grid/x');
		expect(where).not.toContain('en/grid/x');
	});
});
