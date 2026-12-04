# Langclick — Decisions

The _why_ behind product and design choices. When a later decision supersedes an
earlier one, amend the entry.

## A board plays the part of the map (2026-10-31, #1)

Geoclick works because one screen shows everything to learn and fills in as you
earn it. A list of exercises would lose that. A grammar table already has the shape
of a map, so a unit is a table or grid of cells, and Geoclick's Overview, Known and
Quiz carry over. Whether this works is what v0.1.0's play-through is there to find
out.

## A cell accepts a slip by text, not by id (2026-10-31, #1)

Geoclick marks a drop correct when the slip's id equals the target's. On a grammar
table that would score a correct answer as a mistake, because one form can fill
several cells. Slips with equal text are therefore interchangeable.

## A slip dropped off the board, or on a filled cell, is not an answer (2026-10-31)

Geoclick counts a drop outside any region as a miss. A board has gaps, and a filled
cell already shows its answer, so here those drops are slips of the hand: the slip
goes back to the tray and nothing is lost.

## Copy from Geoclick; don't fork it or share a package (2026-10-31, #1)

About half of Geoclick's app code is bound to the map, so a fork would mostly mean
deleting. A shared package would be premature for one owner with two apps. Copied
files name their origin commit (9b449cc). A fix in one doesn't reach the other by
itself.

## Language rules live in the pack (2026-10-31, #1)

The stress mark and the letters Ukrainian must not contain are fields in its
manifest, not code, and a test keeps engine code free of any language. That is what
lets a later language's pack test whether packs are really pluggable.
Wide verb tables are split or transposed in pack data to keep whole answers legible
on a phone; a document-width check alone cannot detect text overlapping adjacent cells.

## `display` is shown, `text` is compared (2026-10-31, #1)

Ukrainian stress moves and isn't normally written. A learner needs to see it, but a
slip or a typed answer shouldn't be wrong over it. Slips show `text`, so a stress
mark on a slip can't give anything away, and an answer shows `display` once it is
visible.

## Two recorded checks per item, tied to its text (2026-10-31, #1, #17)

A cell's record also covers its `item` and its `concepts`: a concept note on the wrong
tile is a content error, and a renamed item forks learners' progress.

The owner is learning these languages and can't be the correctness check, and a
code reviewer won't catch a wrong form. Every item needs two independent AI checks,
kept in `packs/<id>/checks/`. A check stores the answer, clue and note it saw, so
editing any of them voids it, and a gate fails until it is checked again. For Ukrainian the
checks look specifically for Russian forms, a known risk with AI tools and some
sources, and the manifest's `forbiddenLetters` catches the crudest case. A paid
native review is optional. These checks are less than a native speaker's: two
Claude models, working separately from outside dictionaries, can share a blind spot.

## Comparing with and explaining in are separate settings (2026-10-31, #3)

What you compare with decides what is explained; what you explain in decides the
language it is written in. A learner may read English while comparing with Polish. In
a pack this is a base layer per language and an overlay per combination, so a learner
downloads only their own (#6), and the overlay only has to say what the comparison adds.

## Choose a target before showing lessons (2026-11-08, #70)

The landing page showed every language's full course, making it too crowded.
It now asks for the target, explanation and comparison languages, then Continue
opens the selected course at `/learn/[pack]`. Only that course's content and
progress are loaded there. Progress and review stay on the course page.

The last target is remembered alongside the existing settings, but returning to
`/` always shows the chooser rather than redirecting. Comparison choices belong
to the selected pack; changing to a pack that cannot support the current comparison
visibly selects no comparison before Continue. Existing settings without a target
remain valid, and existing lesson/exercise URLs and progress keys are preserved.

## False friends have kinds (2026-10-31, #3)

With Russian they are mostly same-script homographs; with Polish they cross the script
and only appear once transliterated. A learner should be told which it is, so the kind
is data, and the explanation of it comes from the interface.

## A clue may equal the answer in another language (2026-10-31, #3)

"брат" is the right Russian gloss for брат, and rejecting it would mean inventing a
worse one. Such a tile is easy for that reader, which is true of the language: cognates
are easy. Only a clue in the pack's own language gives the answer away by containing it.

## Ukrainian, then Swedish, before extras (2026-11-01, #27; updated 2026-11-02, #34)

The owner studies eMova and comes here to practise, so an uncovered lesson is one with nothing
to practise, and downloads serve no one else yet. All lesson batches now come before downloads and
audio. On 2026-11-02 the owner put Swedish immediately after completing the Ukrainian
course, ahead of voices, downloads and other extras; the old version slots and the wait until
v1.0.0 for another language no longer determine that order. Source research and the next
release design are in #34. The owner agreed the lessons 9–14 design on 2026-11-02, then extended the same source-first design through lesson 27. Parallel authors write original practice; two independent content checkers verify every new target against outside sources. The source notes and tasks for lessons 11–27 were read with explicit permission; temporary private reference copies stay outside the repository.
Coverage stays partial until the actual source lesson has been inspected; a topic match alone
does not establish that the whole lesson is covered.
A themed lesson has words, phrases and the grammar
only that theme needs, and what is general goes to Grammar. The lesson's scope comes from reading
eMova's, for reference, with none of its text reaching a pack. The notes establish scope,
not an unquestionable answer key: dictionary checks determine forms and stress, with
disagreements explained on the affected cells. In lessons 9–10 this matters for прадідусь,
for све́кор → све́кра, and for accepting colloquial доктор while showing the course's лікар.
A raw dictionary page can put a place-name homonym first: the body noun кри́жі,
the stove плита́ and the salt cellar сільни́ця must follow their common-noun entries,
not the capitalized geographic names on the same page. Broad vocabulary clues also
accept verified synonyms when typed.

## Typing is a separate skill, and speech waits (2026-10-31, #21)

A tray tests recognition: мамо can be picked because it looks right next to ма́ма. Typing
produces the form, so it writes a `produce` card, apart from `recognise`, and Review asks
each skill the way it was learned. The whole form is typed, since a blank after мам- would
show where the stem stops, and there is one attempt, so the scheduler gets an honest answer.
Stress marks, capitals and the apostrophe's spelling don't count. Nothing else is forgiven,
because one letter is the answer. That makes `alsoAccepted` necessary: a form that is equally
right has to be listed, or typing teaches that it is wrong.

Speech is not built. A recogniser corrects towards likely words, may not be fair to an
ending, may send audio off the device, and can't judge pronunciation. It gets a spike after
the verbs, and whether voice may leave the device is the owner's decision.

## The hand stays at ten, and grammar gets its own section (2026-10-31, #13)

Geoclick's hand shrinks as a map is learned. Here a unit doesn't need to get harder, since
new material is what moves a learner forward, so the hand stays at ten and `dealAll` units
show everything. Sections group the lessons, because following eMova's order alone would
scatter the grammar across its themed lessons.

A table tests whether you remember the forms; only a sentence tests whether you would pick
the right one. So a grammar lesson has both, with the sentence as a layout on the same slips
and scoring, not a new quiz engine. The glossed meaning stays visible on the tile: the
exercise tests the form, not whether the word is known.

## A unit can always deal every slip (2026-10-31, #3)

Geoclick's shrinking hand (10, 6, 3, 1) stops a map being finished by elimination, because
each place is its own fact. A declension is not like that: кімнату is the accusative only
against кімнати and кімнаті. The owner found that a subset of the forms didn't test what the
lesson teaches. A unit that sets `dealAll` keeps every slip in the tray. The last few can then
be worked out by elimination, which the owner doesn't count as a cost. It is set on `kimnata`, `stress-pairs` and `h-or-g`, where a lone slip
leaves no real choice.

## The vowel chart follows the sources, and says where they differ (2026-10-31, #3)

а sits in the back row, as Ukrainian descriptions have it, and is transcribed /a/ as in the
IPA illustration; its note names both, and Vakulenko's [ɑ]. и is near-close in the English and
Polish layers, after that illustration's [ɪ]. The Russian and Ukrainian layers use their
traditional label, high-mid, because the sources themselves disagree on the row and
Vakulenko rejects the lax terms. A native review should settle this one.

## A unit can make the stress mark the answer (2026-10-31, #3)

Slips normally show bare `text`, so a stress mark can't give anything away. But за́мок and
замо́к differ only by stress, and with bare text the two slips would be interchangeable,
so a quiz on them would test nothing. A unit that is about stress sets `compareDisplay`.

## Identical slips collapse (2026-10-31, #3)

They are interchangeable, so a tray of г г ґ г ґ г only adds noise. The tray shows each
text once, with a count.

## Review shows the board, not a list (2026-10-31, #3)

Repetition could have been a stream of single questions. It stays on the board, with the
due cells open and the rest visible, because a form is remembered by its place in the
table. The queue is fixed when a review starts, so an answer missed today waits for the
next review rather than keeping the board open.

## Checkers fill in verdicts and copy nothing (2026-10-31, #3)

Four languages and six overlays are too much to copy by hand without error, so
`scripts/pack-check.mjs` writes each checker's record with the exact content, and a
verdict is void as soon as that content changes.

## Code is MIT, packs are CC BY-SA 4.0 (2026-10-31, #1, #6)

Natural Earth was public domain, but language data mostly isn't. Share-alike
sources such as Wiktionary and JMdict can't be used in a more restrictive pack, so
packs take that licence from the start. Audio licences vary by contributor and have
to be checked separately when audio arrives. The code is MIT, the simplest licence
that lets anyone build on it.

## Letters are asked for by sound, with the example word held back (2026-10-31, #3)

There is no audio yet, so an alphabet tile gives the sound in IPA with the nearest
English comparison. The first version used comparisons alone, and "г: h, as in hat"
was wrong: Vakulenko (2025) finds English h closer to х. Both content checks passed
it, so checkers are now given phonetic sources to test against. The example word is
a `note`, shown only with the answer, because a word written in the alphabet being
learned would give the letter away.

## Langclick supplements its source material (2026-10-31, #3)

eMova teaches, and has graded tests, but offers no item-by-item tracking or scheduled
repetition. Langclick adds those: study the source first, then exercises, then
repetition. It links to eMova and doesn't copy its text, which has no open licence.

## One path, with different explanations (2026-10-31, #3)

A Russian and a Polish speaker need different explanations, including different
kinds of false friends, but they are learning the same language. So there is one
course and one record of progress, and the comparison changes what is explained.
Comparing with and explaining in are separate settings, since a learner may read
English while comparing with Polish.

## The reviewer's model is the owner's choice (2026-11-03)

The quota tracker and the rule that the milestone review must run in a model
family different from the implementer's are gone: they belonged to a setup the
owner no longer runs, and the quota rule made a model choice depend on a
service that may be absent. The owner picks the tool and the model for the
review and starts it in a fresh session. What the review must do is unchanged:
work in its own worktree, verify against the code rather than the description,
reproduce every finding, open one issue per finding, and post one verdict.

## Swedish follows Hej svenska, explained in English (2026-11-04, #43)

The Swedish pack follows the ten themes of Hej svenska level 1. Its lessons link
the themes and copy nothing, because the site states no reuse licence. Swedish is
explained in English, and it is compared with English and German, its closest
Germanic relatives. Engstrand (1990) is the pronunciation reference. The
transcription marks both vowel and consonant length, and the word accent sits on
the stressed vowel as ̌ or ̂, so an accent pair such as anden reads differently in
IPA. Lexin (CC BY 4.0) is used to check glosses, not imported in bulk. Swedish
merges after the v0.5.0 Ukrainian release.

## Swedish level 3 continues the source course (2026-11-04, #64)

The owner approved Hej svenska 3 as the next course section, with twelve lessons,
25–36, covering its ten themes. Ett land and Familj och fritid each get two lessons
to separate the larger grammar topics. Original vocabulary, verb tables and gap
sentences practise the perfect, modal infinitives, comparisons, and main- versus
subordinate-clause word order. English explanations, English/German comparisons,
typing, and the existing IPA convention continue unchanged.

The coverage ledger retains the source's labels, including Bas for work and Tid
for personal finances. Listening, source readings, charts and free writing remain
in the linked course; a board is not claimed as practice of those activities.
Political vocabulary avoids a changing list of parties; healthcare exercises teach
language rather than give medical advice. Downloads remain deferred, and v0.8.0
is proposed for the next content milestone. Independent content checks are still
required; authoring is not a passing verdict. The owner subsequently instructed
merging the material with checks pending for their own reviewers. This permits
merging the authored work; it does not certify content or create a milestone.
The last released milestone stays explicit in CHANGELOG under Unreleased.

## Listening opens outside sites first (2026-12-02, #80)

The first step of voices (#79) needs no audio files, keys or network calls from our
code: a revealed word or sentence links to sites that pronounce it, opened in a new tab
only when the learner chooses one. The open questions took their recommended answers:
Microsoft Translator and YouGlish join Forvo, Wiktionary, Google Translate and Reverso
Context; Lexin goes in the Swedish pack, since a site for one language is pack data; the site last chosen per language comes first, kept in local
storage as the menu's one setting; and a site is never hidden for lacking an entry,
because finding out would send the text away unasked. Yandex is left out for a
Ukrainian course. The badge sits beside the cell's button, not in `CellFace`, because a
button can't hold another.

OJAD was left out at review (owner, 2026-12-02): its word search has recordings for verbs
and adjectives only, and most of the Japanese starter words are nouns, while its sentence
reader, Suzuki-kun, takes text only through a form. It can return with the pitch-accent
work of #66. Reverso's address names the pair `<language>-english` whatever the language
of explanation, because its slugs need full names and `{to}` is a code; a `{toName}`
placeholder would lift that limit.

## Japanese begins with Irodori Starter (2026-11-04, #66)

The owner requested Japanese alongside continued Swedish material and instructed
merging authored work with checks left for their own reviewers. The first batch
is six lessons: hiragana, katakana, greetings/clarification, introductions,
residence, and numbers/age. Original exercises support the first four Irodori
Starter lessons; source dialogues, illustrations and audio are linked rather
than copied. Later themes and voiced/contracted kana tables remain future work.

English is the initial explanation and comparison language. Answers use Japanese
script, with listed kana/kanji alternatives. Romanisation is a reading aid, not an
answer substitute. Broad segmental IPA supports reading and mora length; pitch
accent is not claimed. No Japanese rule goes in the engine. Common-script
characters are declared in the pack for ー and numeric age spellings.

Independent checks are tracked in #67. Merging authored material does not create
a release: v0.7.0 remains the last milestone and new content stays under
Unreleased in CHANGELOG until the release process is explicitly invoked.
