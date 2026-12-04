// Outside sites where the learner can hear a revealed word or sentence. Langclick ships
// no audio and holds no keys: each entry is an address template, opened in a new tab
// only when the learner chooses it. A site for one language only belongs in that pack's
// `listen` list, never here.

import {
	listenText,
	listenUrl,
	type ListenKind,
	type ListenService,
	type LocalCell,
	type PackManifest
} from '@langclick/pack-format';

/** Sites that serve many languages, in the order the menu shows them. */
export const LISTEN_SERVICES: readonly ListenService[] = [
	{
		id: 'forvo',
		name: 'Forvo',
		url: 'https://forvo.com/word/{text}/#{lang}',
		kinds: ['word']
	},
	{
		id: 'wiktionary',
		name: 'Wiktionary',
		url: 'https://en.wiktionary.org/wiki/{text}#{langName}',
		kinds: ['word']
	},
	{
		id: 'google',
		name: 'Google Translate',
		url: 'https://translate.google.com/?sl={lang}&tl={to}&text={text}&op=translate',
		kinds: ['word', 'sentence']
	},
	{
		id: 'bing',
		name: 'Microsoft Translator',
		url: 'https://www.bing.com/translator?from={lang}&to={to}&text={text}',
		kinds: ['word', 'sentence']
	},
	{
		id: 'reverso',
		name: 'Reverso Context',
		url: 'https://context.reverso.net/translation/{langname}-english/{text}',
		kinds: ['word', 'sentence']
	},
	{
		id: 'youglish',
		name: 'YouGlish',
		url: 'https://youglish.com/pronounce/{text}/{langname}',
		kinds: ['word']
	}
];

// The language the translators translate into when the learner reads explanations in
// the language being learnt itself.
const FALLBACK_TARGET = 'en';
const STORAGE_KEY = 'langclick:listen:v1';

/** Whether a cell is heard as a word or as a sentence. */
export function listenKind(cell: Pick<LocalCell, 'sentence'>): ListenKind {
	return cell.sentence ? 'sentence' : 'word';
}

/** The services for this pack and kind of text, the one last chosen for it first. */
export function listenServices(
	pack: Pick<PackManifest, 'language' | 'listen'>,
	kind: ListenKind,
	preferred = lastChosen(pack.language)
): ListenService[] {
	const all = [...LISTEN_SERVICES, ...(pack.listen ?? [])].filter((service) =>
		service.kinds.includes(kind)
	);
	const first = all.findIndex((service) => service.id === preferred);
	return first > 0 ? [all[first], ...all.slice(0, first), ...all.slice(first + 1)] : all;
}

function englishName(code: string): string {
	try {
		return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code;
	} catch {
		return code;
	}
}

/** The address that opens `service` on this cell's text. */
export function listenAddress(
	service: ListenService,
	cell: LocalCell,
	pack: Pick<PackManifest, 'language' | 'displayMarks'>,
	explainIn: string
): string {
	const lang = pack.language.split('-')[0];
	const langName = englishName(lang);
	const to = explainIn.split('-')[0];
	return listenUrl(service.url, {
		text: listenText(cell, pack.displayMarks),
		lang,
		langName,
		langname: langName.toLowerCase(),
		to: to === lang ? FALLBACK_TARGET : to
	});
}

function readChoices(): Record<string, string> {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
		return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, string>) : {};
	} catch {
		return {};
	}
}

/** The service last chosen for this language, if any. */
export function lastChosen(language: string): string | undefined {
	const choice = readChoices()[language];
	return typeof choice === 'string' ? choice : undefined;
}

/** Remembers the service chosen, so it comes first next time. */
export function rememberChoice(language: string, serviceId: string): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readChoices(), [language]: serviceId }));
	} catch {
		// Storage can be full or blocked; the menu just keeps its usual order.
	}
}
