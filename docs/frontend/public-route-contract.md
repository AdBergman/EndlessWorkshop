# Public Route Contract

Status: active contract of the addresses.

This matrix keeps SPA routes, redirects of old addresses and hard `404`s from
drifting into each other. Permanent redirects say `Cache-Control: no-cache`: a search engine hears "for good", and a browser
asks again, because the next version of the game can have another answer.

| Route | Owner | Behavior |
| --- | --- | --- |
| `/` | SPA shell | Forwards to `index.html`. |
| `/factions` | SPA shell | Forwards to `factions.html`: all factions that a player can choose, `sort` stays frontend-owned. The minor factions (`view=minor`), the treaties (`view=treaties`) and a custom faction (`view=custom`) are other views of the same page. `open={key}` opens a minor faction or a treaty under its row, and `q`, `temper` (of the minor factions) and `when` (of the treaties) stay frontend-owned. |
| `/factions?view=custom` | SPA shell | Every part of a custom faction, with its points: affinities, Units, Battle Affinities and traits. `open={key}` opens a part under its row (an affinity has the key of its faction), `q` is the search, `group` one group of parts, and `sort=points` or `sort=-points` one list by the points. `affinity={factionKey}`, `units={factionKey}`, `battle={factionKey}` for the Battle Affinity, and `take={traitKeys}`, with commas between them, are the faction that a player puts together there; `show=mine` leaves only its parts and `show=fitting` those that can still be taken. The page says when one of the keys is gone. |
| `/factions/{factionKey}` | SPA shell | Forwards to `factions.html`. One faction, a major or a minor one; `#traits`, `#actions`, `#gauge`, `#units`, `#buildings`, `#gets` and the other parts are places on its page, and `level` and `stance` stay frontend-owned. The page says when there is no such faction; anything below it is a hard `404`. |
| `/tech` | SPA shell | Forwards to `tech.html`; `open={technologyKey}` opens a technology, `#era-{1..6}` is an Era on the page, and `faction`, `own`, `era`, `field`, `needs`, `helps` (what a City is short of: `dust`, `food`, `industry`, `science`, `influence` or `approval`), `q` and `sort` stay frontend-owned. |
| `/tech?share={uuid}` | old link | Opens the technologies, of the faction in `faction` if there is one, and says that saved plans are gone since version 2.0. On any other address `share` leads here. |
| `/tech?view=plan`, `/tech?order={keys}` | old link | Were the plan of a reader and the order of a game. They open the technologies, of the faction in `faction`. |
| `/tech?faction={word}&tech={key or name}` | old link | The server answers `302` to `/tech?faction={key}&open={key}`, or to `/tech?faction={key}&q={name}` when the game has no such technology. A faction can be its key or an old word such as `kin`, a name can have `_` or `-` for a space. Links with `share`, and `/tech` without `tech`, are not redirected. |
| `/units` | SPA shell | Forwards to `units.html`; `open={unitKey}` opens a unit under its row, `veterancy={level}` shows the whole table at that level, `against={classKey}` or `against=hero` keeps the units that are good against it, and `compare` (unit keys with a comma between them), `levels` (the veterancy of each of them in the same order; without it all have that of the table), `at` (the Era of the prices), the other filters and `sort` stay frontend-owned. `explain=fight` opens "How a fight works", and the search can lead there. The page was four lists once: an address with `view` leads to the one table, and keeps its filters. The old `faction` with `unitKey`, and `unit={name}`, lead to that unit. |
| `/heroes` | SPA shell | Forwards to `heroes.html`; `open={heroKey}` opens a hero, `open={skillKey}` leads to the skill in `view=skills`, `view=equipment` with `open={itemKey}` opens an item, and `faction`, `class`, `helps`, the other filters, `hero` and `sort` stay frontend-owned. `/heroes/{name}` is an old address of the encyclopedia. |
| `/cities` | SPA shell | Forwards to `cities.html`; `open={key}` of a District, an improvement, a resource or an Extractor opens it, whichever list it is in, and `view=districts`, `view=neighbours` (with `district={key}` for the one that a phone shows), `view=resources`, `view=approval` (the levels, and its parts as `#lowers`, `#raises` and `#too-many-cities`), `faction` (a key, or `minor` for what the minor factions bring), `era` (a number, or `none` for what has no fixed one), `helps`, `sort`, `explain` (`districts`, `boosters` or `resources`) and `q` stay frontend-owned. The search leads to `view=approval`. |
| `/summary` | SPA shell | Forwards to `summary.html`. |
| `/codex` | SPA shell | The contents of the Codex. `q` is a search over everything, by names, words and the game's keys; `kind` is a kind of the game (as the answers write it, such as `trait`), and both together the search in that kind. `kind` alone is the table of that kind, where `open={key}` opens a row and `faction`, `councilor` and `sort` stay frontend-owned; a kind with a page of its own leads there. `own=1`, once the traits for a faction of one's own, leads to `/factions?view=custom`. `all=1` shows more than the first hundred hits. `view=contents`, which these addresses once had, changes nothing. |
| `/codex?category={name}` | old link | The SPA leads to the list that has these things today: `traits` to `/codex?kind=trait`, `units` to `/units`, and so on. |
| `/codex?entry={key}`, with or without `category` | old link | The codex deep-link contract. The server answers `302` to the page that the thing has today, or to `/codex?view=entry&entry={key}`; a key of before leads to the thing of today. For what is gone it is `/codex?q={name}`. The rows below say it for the kinds with a page of their own. |
| `/codex?view=words` | SPA shell | The words that the game explains, from A to Z, each with its first sentence. `q` is a search in their names and sentences, `#letter-{A}` a place, and `open={key}` opens a word under its row. `/codex?kind=term` leads here. |
| `/codex?view=effects` | SPA shell | All abilities and statuses in groups. `show=icons` shows them as icons. `q` is a search in names and lines, `kind=ability` or `status`, `does` (such as `heal`, of abilities), `who` (a kind of the game that has or brings it) and `negative=1` are filters. `open={key}` opens a row. `/codex?kind=ability` and `kind=status` lead here. |
| `/codex?view=winning` | SPA shell | Every way to win, the Deeds, the difficulties and the speeds, on a page of its own. Each thing has a place: `#path-{key}`, `#condition-{key}`, `#deed-{key}`, `#difficulty-{key}`, `#speed-{key}`, and the parts `#paths`, `#other-ways`, `#deeds`, `#difficulty`, `#speed`. A condition that the standard game does not use goes on to `/codex?view=entry&entry={key}`. `territories` and `empires` are the map that a reader has given. |
| `/codex?view=entry&entry={key}` | SPA shell | The entry of a thing, a page to read. Every link of the site to a thing without a page of its own leads here. The page itself sends an old key on to what took its place, and a thing with a page of its own, such as a unit, to that page. The server sends nothing on from here, and answers `404` for a key that nothing has. |
| `/codex?entry={key}` of a District, an improvement, a resource or an Extractor, with or without `category` | old link | The server answers `302` to `/cities?open={key}`; for a higher level the key is that of the first one, and for what has no page any more that of the only one with its name. Without one it leads to `/cities?open={old key}`, where the page says that it leads to nothing and offers a search. The SPA sends links of the site itself, and the categories without an entry, to `/cities?open={old key}`; the page asks the server for today's key. |
| `/codex?entry={key}` of a hero, a skill or a tree of skills, or an item, with or without `category` | old link | The server answers `302` to `/heroes?open={key}`, and for an item to `/heroes?view=equipment&open={key}`. A hero, a skill or an item that no list has opens with what is known of it and why it is not in the list; for a hero that is internal to the game the page says that the address leads to nothing and offers a search. The SPA sends links of the site itself, and the categories without an entry, to the same places. |
| `/codex?entry={key}` of a faction, with or without `category=factions` | old link | The server answers `302` to `/factions/{key}`. The entry can also be an old name or a name of today, such as `Tahuk` or `Sand Shaper`. The SPA sends links of the site itself to the same place, `category=factions` alone to `/factions`, and a key that no faction has to `/factions/{key}`, where the page says so and shows them all. |
| `/codex?entry={key}` of a minor faction, with or without `category=minorfactions` | old link | The same, to `/factions/{key}`; `category=minorfactions` alone leads to `/factions?view=minor`. |
| `/codex?entry={key}` of a treaty or a declaration, with or without `category=diplomatictreaties` | old link | The server answers `302` to `/factions?view=treaties&open={key}`, and the page scrolls to its row. The SPA sends links of the site itself there too, and `category=diplomatictreaties` alone to `/factions?view=treaties`. For a key that is gone the page says so above the whole list. |
| `/codex?entry={key}` of an Elder of a minor faction, as a hero or as a councilor, with or without `category` | old link | The server answers `302` to `/factions/{key of the minor faction}#gets`, where he stands with what the faction brings. |
| `/codex?entry={key}` of a quest, with or without `category=quests` | old link | The server answers `302` to `/quests/{key}`. For a quest that no player can reach the key is that of the one that the old page showed for it. The SPA sends links of the site itself there too, and `category=quests` alone to `/quests`. |
| `/codex/{entryKey}` | hard `404` | Not a public route; an entry is `/codex?view=entry&entry={key}`. |
| `/quests` | SPA shell | The stories of all factions, and the quests that belong to none in three groups. `#{questKey}` is a place on it. |
| `/quests?faction={factionKey}` | SPA shell | The story of a faction as a map, and its canonical address. `#chapter-{number}` and `#{questKey}` are places on it. |
| `/quests?q={words}` | SPA shell | The quests and events with these words, from two letters on. With `view=events` the events stand first. `faction={factionKey}` hides nothing: those that it can get come first. Its canonical address is `/quests`. |
| `/quests/{key}` | SPA shell | One quest: its answers with tasks and rewards, and where each leads. The canonical address of a quest. |
| `/quests/{key}?mode=lore` | SPA shell | What is said in the quest and in all that follow it. The address goes along with what the reader opens. Other modes are the quest itself. |
| `/quests?view=events` | SPA shell | All events, by what lets them come. `faction={factionKey}` puts away those that it never gets, `stays` and `takes` keep those that give something that stays or take something, and `#{eventKey}` is a place on it. |
| `/quests/events/{key}` | SPA shell | One event: what its answers do and when it can come. Its canonical address, also with `mode=lore`, which shows what is said in it. `/quests/events` leads to the list. |
| `/quests/{key}/...` | redirect | Copied branch/step URLs of the old page. Temporary redirect to `/quests/{key}`; `mode=lore` stays. `/quests/events/{key}` is an event and stays. |
| `/quests?quest={key}` | redirect | Temporary redirect to `/quests/{key}`; `mode=lore` stays. |
| `/mods` | SPA shell | Forwards to `mods.html`. |
| `/info` | SPA shell | Forwards to `info.html`. |
| Any of these with `old=1` | old link | Was the page from before the rebuild. It opens the page of today. |
| `/encyclopedia`, `/encyclopedia/{kind}` | permanent redirect | `301` to `/codex`, and of a kind to the list that has it today: `units` to `/units`, `districts` to `/cities?view=districts`, `traits` to `/codex?kind=trait` and so on. The bonuses are in several lists, so they lead to `/codex`. The server made pages for search engines there until the end of 2026. |
| `/encyclopedia/{kind}/{name}`, `/encyclopedia/{kind}/{name}/{key}` | permanent redirect | `301` in one step to where the thing opens today, as a link of the site does: `/factions/{key}`, `/quests/{key}`, `/units?open={key}` and so on, otherwise `/codex?view=entry&entry={key}`. A higher level leads to its District or Extractor, an old key to the thing that has its place now, an Elder as a hero to `/factions/{key}#gets`, a quest that nobody can reach to the one that the old site showed for it. The 2,491 addresses of the old sitemap are saved with their keys in `old-encyclopedia-addresses.properties`. For 25 of them the list names the key of today: `districts/camp` for example is now the word Camp. |
| `/abilities/{name}`, `/heroes/{name}`, `/tech/{name}`, `/units/{name}` | permanent redirect | The same as below `/encyclopedia`, at once. |
| Any of these with `/` at its end | permanent redirect | The same, also in one step. |
| Any of these whose thing is gone | `404` | Never a list and never something that is only similar. |
| Every address that is not in this table | `404` | Whoever asks for `text/html` gets the React app, which says "Page not found" (`NoSuchPage`) under the menu with its search. Whatever else asks, such as a script or a picture, gets the words `Not found.`, and everything below `/api` a `ProblemDetail`. |
| `/sitemap.xml` | page of the server | The pages of the menu and their lists, and every faction, quest and event. No entry of the Codex. |
| `/api/game/**` | backend API | Never captured by the pages, and only to read. |
| Any other address below `/api` | `404` | The old site had `/api/techs`, `/api/units`, `/api/codex`, `/api/admin/import` and more. The rebuilt site has none of them. |

Title and description of the pages, for the tab, a search and whoever gets a link:

- Every html file has the title and description of its section from `routeSeo.ts`.
- For a faction, a quest, an event, an entry of the Codex and the views `minor`, `treaties`, `custom`, `events`, `words`, `effects` and `winning`, the
  server writes the head of that page into the file: `SitePages` and `QuestPages`. The browser writes the same words later.
- An entry of the Codex says what the game says about it, then what it does, else its tale, else what the Codex is: `EntryHeading` and `EntrySeo`.
- In the head a page replaces only what is its own: title, description, robots, canonical address and their copies for shared links. The picture, the name of the site
  and the icons are the same everywhere and stay as the html file has them.
- What is open in a table (`/units?open={key}`) names the tab (`TabTitle`). On Units, Heroes, Tech, Cities and Treaties the server writes that title too, and what the
  thing does, for whoever gets a link to it. The canonical address stays that of the page: the row is only a view of it, and all rows stand on it.

Current tests:

- Which file an address gets, and what the server writes into it: `SitePagesTest` and `HeadWriterTest`; the titles of quests and events: `QuestHeadingsTest`.
- What answers an address that is not there: `UnknownAddressesTest`.
- Quests and their old links: `QuestPagesTest`. Old links to a technology: `OldTechnologyLinksTest`. Old links to the Codex, `/codex?entry=`: `OldCodexLinksTest`.
- Addresses of the old encyclopedia: `OldEncyclopediaLinksTest` and `AddressesTest`; all 2,491 with the real file of the game, on a developer's machine:
  `RealOldAddressesTest`.
- The sitemap: `SitemapTest`.
- Where a thing opens, the same on the server and in the browser: `AddressesTest` and `src/app/addresses.test.ts`.
- Frontend lazy route tree: `src/app/App.routes.test.tsx`.
- SPA route metadata scope: `routeSeo.test.ts`.
