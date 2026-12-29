# Architecture of the rebuild

Decided 2026-12-27. New code follows this page, backend and frontend; the older guidelines describe the code it replaces.

## The idea

A hexagon without ceremony. The game data never changes while the site runs, so it is **read once at the start** into a
plain Java core. Everything else uses that core.

```
game-data.sqlite --> atelier --> core <-- web            JSON for the pages
                                      <-- encyclopedia   HTML for search engines
site.sqlite <------------------> build -> core           saved builds
```

| Package in `app` | What is in it | May use |
| --- | --- | --- |
| `ewshop.core` | Records, game rules, search. Plain Java: no Spring, SQL or Jackson | only itself |
| `ewshop.atelier` | Reads the export into the core. The only place that knows its tables and fields | `core` |
| `ewshop.web` | Controllers, and the shapes only a page needs | `core` |
| `ewshop.encyclopedia` | Pages for search engines, sitemap, old addresses | `core` |
| `ewshop.build` | Saved builds, with their own SQL | `core` |
| `ewshop.platform` | Databases, errors, cache headers, start | all |

A test reads the imports and fails when a border is crossed.

**The port to the game data is a value, `GameData`, not an interface.** There is one implementation and nothing to swap.
What matters is that the export's names stay inside `atelier`: when Atelier renames a field, one reader changes.

## Rules

1. No interface with one implementation, no layer that only passes on, no mapper class. A record may have a static `of`.
2. A controller asks the core and answers with a record. A separate answer record exists only where its shape differs.
3. SQL is a text block with named columns and parameters, in `atelier`, `build` and `platform` only. No query in a loop.
4. A game rule is written once, in the core, and tested without a database. Similar shapes may repeat.
5. **"Not known" and "none" are two different things,** and neither is ever 0. See "The answers" below.
6. A key is compared, never read: no meaning is taken from its letters.
7. **New data never stops the site.** One bad record is left out, logged and counted. So is a row that lacks something or has a
   word where a number belongs, a question that SQLite cannot answer, and, as an error, a whole field that has nothing to read or
   a sentence of Atelier that we look for and that is gone: Atelier has probably renamed it. `Query` does this for every
   question, so a reader asks through `Export`, and what it takes from the catalogue by a fixed key it takes inside
   `leaveOutIfBad`. `/api/game/info` tells how much is left out, and a release looks at it. Only a missing file or table stops
   the start.
8. Records, constructor injection, methods under 30 lines. Names before comments; a comment says why. No JPA. Of Lombok only
   `@Builder`, on records with many parts, so that a reader names every part it fills.
9. Do not catch what you cannot repair. One handler turns errors into `ProblemDetail`; an unexpected error is a 500
   without details.
10. Replaced code is deleted in the same commit.

## The answers

**A page asks for what it shows.** Nothing is loaded for the whole site at the start.

- **One complete list per tab** for units, heroes, equipment, technologies, cities and treaties, at most 36 KB compressed
  (`RealAnswerSizesTest` weighs every list and every faction). The list holds everything its inspector shows, so opening,
  comparing and filtering ask for nothing. A text or a skill tree that many rows share is sent once. `/api/game/heroes`
  serves two tabs, Heroes and Skills; `/api/game/equipment` is separate, because the two together are too large.
  `/api/game/treaties` has the rules and prices in parts, each with its words, because they depend on more than a number can
  say. What the game file leaves open stands there in a sentence of its own.
- **What the page and the encyclopedia both say is written once, on the server.** That holds for a new sentence about the game,
  such as "How much is not clear from the data." (`TreatyReader`): it stands where its facts are read, a test of the backend
  sees it, and both show it. On 2026-12-29 147 phrases still stood in both; whoever changes one makes it one. Titles, columns,
  buttons and sentences that only a page has ("You cannot propose 3 of the 22 treaties") belong to the page. When a page
  would have to recognize something by its words, the answer lacks a field.
- **One document for winning,** `/api/game/winning`: the paths, the deeds, the difficulties and the speeds. What differs from
  game to game is there as a rule with its numbers, and the page works it out for the reader's own map.
- **One document per faction, per quest and per Codex entry.** Major and minor factions are two types.
  `/api/game/factions` is the list to choose from, with the table of the minor factions and the rules that hold for all of them;
  `/api/game/factions/{key}` is the document. A faction's units,
  technologies and buildings are short rows there, made from the same records as their own answers. At most 10 KB compressed
  (the largest, the Tahuks, has 9): one page shows all of it, with what each building costs and does, so that a reader does not
  have to open three others.
  `/api/game/factions/forms` is for the comparison: what factions have under the same name, but in another Era or doing something else.
  `/api/game/quests` has the eight stories with their counts, and all quests that belong to none as rows.
  `/api/game/quests/{key}` is one quest with everything it says, brings and leads to, also one that no player can reach any more.
  `/api/game/quests/stories/{faction}` is the map of a story: its steps in order, the roads that part and meet again, and what
  each row prints, without the talk. What an answer brings is an `Outcome` in both. Whether that is a gain or a loss stands in
  `gain` and is never read from a sign; what happens although the game does not show it stands apart, in `notShown`.
  A condition that the game never looks at is in no answer. A road without steps, where nothing comes next, is the end of the story.
  `/api/game/events` has every event that a player can get, with what each answer brings, and `/api/game/events/{key}` adds the
  talk. An event without a window has no page: the game answers it itself, and what it brings stands with the answer that sets it off.
- **A line that never happens** by the rules of the game stands apart from the effects of an ability or a skill, in `never`, and the page
  says so.
- **A tooltip** is one small request, `/api/game/things/{key}/preview`, and an answer in itself: kind, effect, source (`core/hint`). It never
  tells the story. Where the export knows only the name, it says only the kind; `RealByHandTest` holds how many those are.
- **What this site says otherwise than the game's texts** is one short list by hand, `ByHand` in the reader: an old name of a thing, an
  explanation that the rest of the data contradicts, a story that the export does not mark as one. The entry of the thing still tells
  what the game says (`alsoCalled`, `outOfDate`). A test with the real file fails when a line does not fit any more.
- **The Codex** has one answer for everything with a key, `/api/game/things/{key}`: what it is and does, who has it, what gives it, needs
  it and takes it away. Only a field that means such a relation counts; that something names another thing is none. `askedForBy` has
  what is different when it is there: the conditions of effects, quests, events and treaties, each with its words. `notWith` has what
  cannot be had or done with it. A mark that exactly one thing carries stands for that thing; one that many carry has no page. Where
  nothing gives an ability, a status or a change of a price, `origin` says whether the file is silent or names it without saying how a
  player gets it. What brings a status can also say how long it stays: a quest gives for good what an ability gives for three turns.
  Things with a page of their own have only their basics here. `/api/game/codex` is its front: how many rows the list of each kind has, wherever it
  stands. A test holds every number against its list. `/api/game/words` has all words with their whole texts. A row of a list says with
  `saysAll` that its entry has nothing besides, so the page has nothing to open under it.
  `/api/game/effects` has all abilities and statuses in one list, because a player who sees an icon cannot know which of the two it is.
  The export knows a picture only by a number of the game's own, so the browser finds the icon by the key, as it does for unit classes.
- **For who makes mods** there is `/api/game/things/{key}/files`, asked for only when somebody opens it: all that the
  thing changes, plain numbers too, and the rule behind a price or a reward, with the names and the numbers of the file (0.2 for 20%). Of
  a thing with a page of its own also `askedForBy`. What the game hides from players is in it. A unit is the exception: its row has its
  numbers already, so only those are here that the words say in another way. It is not the raw record. A thing for which there
  is something says so with `inFiles` in its own answer (`Filed`), and only then does its page offer it.
- **Search is on the server,** `/api/game/search?q=`. The browser holds no list of keys. The answer repeats `q`, so an old
  answer never replaces a newer one. It says how many hits there are, in all and by kind, and sends the part that `from=` and `most=`
  ask for. With `kind=` and no question it is the list of a kind: whatever has no page of its own has its list there. What the file has
  twice, such as one action of the player, is one hit. Two statuses with one name are two hits, and `on` and `inBattle` tell them
  apart. Where no name has what was typed and it is no word of the game either, the names that it may be with a slip come first.
  What no player can meet is in no list and in no search: skills that no hero learns, the tutorial, rules of battle that never happen.
  `/api/game/search/quests?q=` looks in all that stands on a player's screen in a quest or an event: names, buttons, tasks, what an
  answer gives, and the talk. Its hits are the rows of the lists, with the place of the words, so that nothing has to be opened. The
  search of the whole site knows the words on the buttons.

**A link is always `{kind, key, name}`,** a `Ref`. The browser makes the address from it and never reads a key. Something
without a page of its own is a plain name.

**Text arrives ready to print:** a list of pieces with text, icon, link and weight. No game markup reaches the browser.

**Where the game's tooltip is wrong,** the line keeps the game's words in `text` and has the right amount in `really`, with
what it is an amount of. A line with a hole says the amount that stood there.

**A price that rises evenly** has the game's rule in words and the same rule in numbers, `rises`: a base, and an amount for each
thing that it counts. What the whole sum is multiplied by is named in `times`. A rule of any other form has only its words.

**A rule that is the same for everything stands once, as numbers,** and the page adds it up: what a level of veterancy gives a unit, what a
Mercenary costs more at each level. Five sets of values for each unit would be larger and say no more.

**One field, one meaning:**

| In JSON | Means | In Java |
| --- | --- | --- |
| `"combat": null` | the game file does not say; the page prints "Not known" | `@Nullable Combat combat` |
| the field is absent | there is none, or it does not apply; the page prints nothing or its own words | `Optional<Ref> evolvesFrom` |
| `[]` | none | an empty list, never null |

A check walks through everything that was read and reports a null where the record does not allow one.

**Version.** Every answer under `/api/game` carries `X-Site-Version`, made from the game version, the export's content hash and the time
of our build. The page has it as `<html data-version>` and adds it to its requests as `?v=`. An answer to the current version may be
kept for a year; everything else is `no-store`, errors included. A saved build under `/api/builds` is never kept, also not with the current
version: it is what a visitor saved, answered with today's technologies. An answer of another version than the page is not drawn: the
page offers to reload. The page itself is `no-cache`: the browser asks every time and gets a 304 while nothing has changed. That
question is answered from the content, never from the date of the file, or new game data would leave browsers with an old version.
A proxy in front, such as Cloudflare, must keep the query string in its key.

**Contract test.** For each answer, a backend test writes the answer for the invented game file to
`frontend/src/game/answers/*.ts` as a typed constant. TypeScript then fails when the types and the answer differ, and the
frontend tests use the same files.

## Tests

- The normal test is a request in, a real SQLite file, JSON out. The file is made from readable SQL with invented names.
- Core rules get plain unit tests. No mocks of our own classes, no coverage target.
- A local check runs all readers against the real export. It never runs on the public build server.

## The new frontend

New pages are built beside the old ones, without stores, facades or a `features/` folder.

| Folder in `frontend/src` | What is in it |
| --- | --- |
| `app` | The frame around every page, the menu, which page has which address (`pages.tsx`, `sections.ts`), where a thing opens (`addresses.ts`) |
| `game` | The answers of the server: asking for them (`load.ts`), their types, and how a text, a price, a faction, a link or an opened row looks everywhere. What several pages show of units, technologies or the search has a folder in it |
| `parts` | What is not about the game, and imports nothing of `game`: table, filter bar, tabs, chart, hint |
| one folder per page (`units`, ...) | That page only. No page imports from another page: `src/tests/folders.test.ts` |

- A page reads its answer with `use(load<UnitsAnswer>("/units"))`. What a reader has chosen is in the address, so that every view can be shared.
- A page searches in its own answer with `search` from `game/sentences.ts`: in names, and in what the game says in one sentence.
  Only the search in the header asks the server.
- What a reader keeps in this browser goes through `useKept` in `parts`. When the browser does not take it, the frame says so on every page.
- Types that one page needs are in their own file in `game`; `types.ts` has what several pages share.
- `game/answers/*.ts` is written by the backend's tests with `-Danswers.update=true`. Never edit or merge it by hand.
- What a second page needs is moved to `game` or `parts` in the first commit of that page. It is moved as it is, not made more general.

**A new page is reachable only when all of these know it:** `FrontendController` (or a reload gives 404), `<name>.html` and its line in
`vite.config.ts`, `pages.tsx`, `sections.ts`, `addresses.ts`, `routeSeo.ts`, `SeoRoutes` and
[public-route-contract.md](../frontend/public-route-contract.md). Its old addresses lead to it.

## The two files

| | Game data | `site.sqlite` |
| --- | --- | --- |
| Property | `ewshop.game-data-file` | `ewshop.site-data-file` |
| Changed by | Atelier's export only | this site, one writer |
| Schema | Atelier's | Flyway, `db/site` |
| Opened | once at the start, read-only, then closed | while the site runs, WAL, one connection |

Things that bite with SQLite, all tested:

- Give the read-only file as `jdbc:sqlite:file:...`; without `file:` the driver quietly creates an empty one.
- Never overwrite the game file under a running site. Give a new file a new name and restart.
- The driver reports no SQL states, so Spring needs our small translator.
- A query timeout does not stop a query. A forgotten parameter becomes `NULL` without an error.
- A connection that failed to start a transaction must leave the pool, or later writes are kept without one.
- Back up with `VACUUM INTO` or `.backup`. A plain copy can miss the newest rows.
- A migration that rebuilds a table deletes its child rows through `ON DELETE CASCADE`.

**The nightly backup.** `NightlyBackup` copies `site.sqlite` at 03:30 UTC into `backups/` beside it, checks the copy, and only then gives it
its name: `site-<day>-<number of builds>-builds.sqlite`. The newest 30 stay. An older one goes only when tonight's copy has at least as many
builds, because the site never deletes one: fewer means a loss. Each night is one line in the log, a warning as long as a copy with more builds
is there. Nobody is told when a night fails: the error is in the log, and the date of the newest file shows it.

**Moving the visitors' builds.** `ewshop.build.CopyBuilds <from> <to>` copies them between the old site's Postgres (`neon`) and a
`site.sqlite`, in both directions, or between two files. How to start it is written at the class. It adds only builds whose link the other
side does not have, never changes or deletes one, then compares every build and fails on a single difference. A build that the other side
refuses does not hold up the others; a locked or broken place ends the copy at once. It prints numbers and kinds of errors only, because the log
of a release is public: the links of refused builds are in `<file>.refused`. `CopyBuildsTest` tests the ways from and to Postgres only where
`TEST_POSTGRES` is set. On GitHub it has a job of its own, which fails when a test is skipped.

## While old and new live side by side

The old database (H2 locally, Postgres on the live site) stays Spring's default until it is deleted. The SQLite beans are
marked `defaultCandidate = false`, and the site file has its own transaction manager, `siteTransactions`.
New answers live under `/api/game`.
