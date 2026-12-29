# Public Route Contract

Status: active routing and SEO contract.

This matrix keeps SPA routes, generated SEO routes, redirects of old addresses,
admin routes, and hard `404`s from drifting into each other. Permanent redirects
say `Cache-Control: no-cache`: a search engine hears "for good", and a browser
asks again, because the next version of the game can have another answer.

| Route | Owner | Behavior |
| --- | --- | --- |
| `/` | SPA shell | Forwards to `index.html`. |
| `/factions` | SPA shell | Forwards to `factions.html`: all factions that a player can choose, `sort` stays frontend-owned. The minor factions (`view=minor`), the treaties (`view=treaties`) and a custom faction (`view=custom`) are other views of the same page. `open={key}` opens a minor faction or a treaty under its row, and `q`, `temper` (of the minor factions) and `when` (of the treaties) stay frontend-owned. |
| `/factions?view=custom` | SPA shell | Every part of a custom faction, with its points: affinities, Units, Battle Affinities and traits. `open={key}` opens a part under its row (an affinity has the key of its faction), `q` is the search, `group` one group of parts, and `sort=points` or `sort=-points` one list by the points. `affinity={factionKey}`, `units={factionKey}`, `battle={factionKey}` for the Battle Affinity, and `take={traitKeys}`, with commas between them, are the faction that a player puts together there; `show=mine` leaves only its parts and `show=fitting` those that can still be taken. The page says when one of the keys is gone. |
| `/factions/{factionKey}` | SPA shell | Forwards to `factions.html`. One faction, a major or a minor one; `#traits`, `#actions`, `#gauge`, `#units`, `#buildings`, `#gets` and the other parts are places on its page, and `level` and `stance` stay frontend-owned. The page says when there is no such faction; anything below it is a hard `404`. |
| `/tech` | SPA shell | Forwards to `tech.html`; `open={technologyKey}` opens a technology, `#era-{1..6}` is an Era on the page, and `view=plan`, `list=improvements`, `districts` or `units` for what a plan opens, `faction`, `field`, `helps` (what a City is short of: `dust`, `food`, `industry`, `science`, `influence` or `approval`) and `q` stay frontend-owned. A reader's plans are kept in the browser, not in the address. |
| `/tech?share={uuid}` | SPA shell | Opens a saved build, to read and to keep. With `known={number}` it begins in the middle of a game, with so many technologies known; without it, with the game. The saved build itself does not have that number. On any other address `share` leads here. Links are never taken back: old and new builds both open. |
| `/tech?order={keys}` | SPA shell | Opens the order of a game report in the same way: technology keys with a space between them, for the faction key in `faction`. |
| `/tech?faction={word}&tech={key or name}` | old link | The server answers `302` to `/tech?faction={key}&open={key}`, or to `/tech?faction={key}&q={name}` when the game has no such technology. A faction can be its key or an old word such as `kin`, a name can have `_` or `-` for a space. Links with `share`, and `/tech` without `tech`, are not redirected. |
| `/units` | SPA shell | Forwards to `units.html`; `open={unitKey}` opens a unit under its row, `veterancy={level}` shows the whole table at that level, `against={classKey}` or `against=hero` keeps the units that are good against it, and `compare` (unit keys with a comma between them), `levels` (the veterancy of each of them in the same order; without it all have that of the table), `at` (the Era of the prices), the other filters and `sort` stay frontend-owned. `explain=fight` opens "How a fight works", and the search can lead there. The page was four lists once: an address with `view` leads to the one table, and keeps its filters. The old `faction` with `unitKey`, and `unit={name}`, lead to that unit. |
| `/heroes` | SPA shell | Forwards to `heroes.html`; `open={heroKey}` opens a hero, `open={skillKey}` leads to the skill in `view=skills`, `view=equipment` with `open={itemKey}` opens an item, and `faction`, `class`, `helps`, the other filters, `hero` and `sort` stay frontend-owned. `/heroes/{name}` is an old address of the encyclopedia. |
| `/cities` | SPA shell | Forwards to `cities.html`; `open={key}` of a District, an improvement, a resource or an Extractor opens it, whichever list it is in, and `view=districts`, `view=neighbours` (with `district={key}` for the one that a phone shows), `view=resources`, `view=approval` (the levels, and its parts as `#lowers`, `#raises` and `#too-many-cities`), `faction` (a key, or `minor` for what the minor factions bring), `era` (a number, or `none` for what has no fixed one), `helps`, `sort`, `explain` (`districts`, `boosters` or `resources`) and `q` stay frontend-owned. The search leads to `view=approval`. |
| `/summary` | SPA shell | Forwards to `summary.html`. |
| `/codex` | SPA shell | The contents of the Codex. `q` is a search over everything, by names, words and the game's keys; `kind` is a kind of the game (as the answers write it, such as `trait`), and both together the search in that kind. `kind` alone is the table of that kind, where `open={key}` opens a row and `faction`, `councilor` and `sort` stay frontend-owned; a kind with a page of its own leads there. `own=1`, once the traits for a faction of one's own, leads to `/factions?view=custom`. `all=1` shows more than the first hundred hits. `view=contents`, which these addresses once had, changes nothing. |
| `/codex?old=1` | SPA shell | The Codex from before the rebuild, with its own `category` and `entry`. No link leads to it, and it goes when the owner says so. |
| `/codex?category={name}` | old link | The SPA leads to the list that has these things today: `traits` to `/codex?kind=trait`, `units` to `/units`, and so on. |
| `/codex?entry={key}`, with or without `category` | old link | The codex deep-link contract. The server answers `302` to the page that the thing has today, or to `/codex?view=entry&entry={key}`; a key of before leads to the thing of today. For what is gone it is `/codex?q={name}`. The rows below say it for the kinds with a page of their own. |
| `/codex?view=words` | SPA shell | The words that the game explains, from A to Z, each with its first sentence. `q` is a search in their names and sentences, `#letter-{A}` a place, and `open={key}` opens a word under its row. `/codex?kind=term` leads here. |
| `/codex?view=effects` | SPA shell | All abilities and statuses in groups. `show=icons` shows them as icons. `q` is a search in names and lines, `kind=ability` or `status`, `does` (such as `heal`, of abilities), `who` (a kind of the game that has or brings it) and `negative=1` are filters. `open={key}` opens a row. `/codex?kind=ability` and `kind=status` lead here. |
| `/codex?view=winning` | SPA shell | Every way to win, the Deeds, the difficulties and the speeds, on a page of its own. Each thing has a place: `#path-{key}`, `#condition-{key}`, `#deed-{key}`, `#difficulty-{key}`, `#speed-{key}`, and the parts `#paths`, `#other-ways`, `#deeds`, `#difficulty`, `#speed`. A condition that the standard game does not use goes on to `/codex?view=entry&entry={key}`. `territories` and `empires` are the map that a reader has given. |
| `/codex?view=entry&entry={key}` | SPA shell | The entry of a thing, a page to read. Every link of the site to a thing without a page of its own leads here. The page itself sends an old key on to what took its place, and a thing with a page of its own, such as a unit, to that page. The server sends nothing on from here. |
| `/codex?entry={key}` of a District, an improvement, a resource or an Extractor, with or without `category` | old link | The server answers `302` to `/cities?open={key}`; for a higher level the key is that of the first one, and for what has no page any more that of the only one with its name. Without one it leads to `/cities?open={old key}`, where the page says that it leads to nothing and offers a search. The SPA sends links of the site itself, and the categories without an entry, to `/cities?open={old key}`; the page asks the server for today's key. |
| `/codex?entry={key}` of a hero, a skill or a tree of skills, or an item, with or without `category` | old link | The server answers `302` to `/heroes?open={key}`, and for an item to `/heroes?view=equipment&open={key}`. A hero, a skill or an item that no list has opens with what is known of it and why it is not in the list; for a hero that is internal to the game the page says that the address leads to nothing and offers a search. The SPA sends links of the site itself, and the categories without an entry, to the same places. |
| `/codex?entry={key}` of a faction, with or without `category=factions` | old link | The server answers `302` to `/factions/{key}`. The entry can also be an old name or a name of today, such as `Tahuk` or `Sand Shaper`. The SPA sends links of the site itself to the same place, `category=factions` alone to `/factions`, and a key that no faction has to `/factions/{key}`, where the page says so and shows them all. |
| `/codex?entry={key}` of a minor faction, with or without `category=minorfactions` | old link | The same, to `/factions/{key}`; `category=minorfactions` alone leads to `/factions?view=minor`. |
| `/codex?entry={key}` of a treaty or a declaration, with or without `category=diplomatictreaties` | old link | The server answers `302` to `/factions?view=treaties&open={key}`, and the page scrolls to its row. The SPA sends links of the site itself there too, and `category=diplomatictreaties` alone to `/factions?view=treaties`. For a key that is gone the page says so above the whole list. |
| `/codex?entry={key}` of an Elder of a minor faction, as a hero or as a councilor, with or without `category` | old link | The server answers `302` to `/factions/{key of the minor faction}#gets`, where he stands with what the faction brings. |
| `/codex?entry={key}` of a quest, with or without `category=quests` | old link | The server answers `302` to `/quests/{key}`. For a quest that no player can reach the key is that of the one that the old page showed for it. The SPA sends links of the site itself there too, and `category=quests` alone to `/quests`. |
| `/codex/{entryKey}` | hard `404` | Not a public route; crawlable codex/entity pages live under `/encyclopedia/...`. |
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
| `/admin/import` | SPA shell | Forwards to `index.html`; API access is protected separately. |
| `/encyclopedia`, `/encyclopedia/{kind}` | page of the server | The front with all lists, and one list from A to Z. Written from the game data into `encyclopedia.html`, a page without a script. |
| `/encyclopedia/factions`, `/encyclopedia/minorfactions`, `/encyclopedia/quests` | permanent redirect | `301` to `/factions`, `/factions?view=minor` and `/quests`, which have these lists. |
| `/encyclopedia/{kind}/{name}`, `/encyclopedia/{kind}/{name}/{key}` | page of the server | The one address of a thing for search engines, with what the Codex says about it and a button that opens it on the site. What had one on the old site keeps it, everything else gets the form with the key, also the words of the game below `/encyclopedia/words`. A page that says next to nothing, or is about something that nobody can get, has `noindex` and is not in the sitemap. |
| The same, of a faction, a minor faction or a quest | permanent redirect | `301` to `/factions/{key}` or `/quests/{key}`: they have a page of their own on the site. An Elder as a hero leads to `/factions/{key}#gets`, a quest that nobody can reach to the one that the old site showed for it. |
| The same, for another key or name of a thing | permanent redirect | `301` to its one address, in one step: a higher level leads to its District or Extractor, an old key to the thing that has its place now, and a name to the only thing of its kind that has it. Never to a list, and never to something that is only similar. For 12 old addresses the saved list names today's key: `districts/camp` for example is now the word Camp. |
| The same, of what has no page any more | `410` | A page that says why, with the old name if the game had one, and the best thing to read instead: a quest, a word or the list of its kind. The 2,491 addresses of the old sitemap are saved in `old-encyclopedia-addresses.properties`, with the name, the reason and the goal of the 33 that had a real one. |
| Any other address below `/encyclopedia` | `404` | A page with a search, which has the name in the address if that finds something. |
| Every address that is not in this table | `404` | The same page, for whoever asks for `text/html`. Whatever else asks, such as a script or a picture, and everything below `/api`, gets the words `Not found.` |
| `/sitemap.xml` | page of the server | Every address that a search engine should show, written from the game data. Each answers `200`, and none leads on. |
| `/abilities/{name}`, `/heroes/{name}`, `/tech/{name}`, `/units/{name}` | permanent redirect | The same as below `/encyclopedia`, at once: `301` to the last address, `410` or `404`. |
| Any of these with `/` at its end | permanent redirect | `301` to the last address, also in one step. |
| `/api/**` | backend API | Never captured by SPA or generated SEO forwarding. |
| `/__generated-seo/encyclopedia/**` | static generated resource | Files that the old generator has left. No page of the site leads there. |
| `/__generated-seo/codex-missing-references-audit.*` | hard `404` | Audit artifacts are generated for admins/tooling, not public SEO resources. |

Title, description and text of the pages that a script draws:

- Every html file has the title and description of its section from `routeSeo.ts`.
- For a faction, a quest, an event and the views `minor`, `treaties`, `custom`, `events`, `words`, `effects` and `winning`, the server writes the head of that page into the
  file, and beside `#root` a `#sent` with what the page is about, in words and links (`SitePages`, `SiteTexts`). A page takes `#sent` away
  when it has as much to say itself: `PageSeo`, or `PageIsThere` where the page waits for its answer. A new page of this kind needs one of them.
- In the head a page replaces only what is its own: title, description, robots, canonical address and their copies for shared links. The picture, the name of the site
  and the icons are the same everywhere and stay as the html file has them.
- What is open in a table names the tab (`TabTitle`). The address for search engines stays that of the page.

Current tests:

- Backend route forwarding and `404` behavior: `FrontendControllerRouteTest` and `FrontendControllerProductionFallbackTest`.
- Old links to a technology: `OldTechnologyLinksTest`.
- Old links to what has left the Codex, `/codex?entry=`: `OldCodexLinksTest`.
- Old links to a quest: `OldQuestLinksTest`.
- Addresses of the encyclopedia, old and new: `EncyclopediaTest`, `AddressesTest` and `EncyclopediaOnTheSiteTest`; with the real file of the
  game, on a developer's machine, `RealEncyclopediaTest` and `RealEncyclopediaPagesTest`.
- What stands on a page of the encyclopedia: `EntryPageTest`; its head: `HeadWriterTest`; the sitemap: `SitemapTest`.
- What the server writes into the pages of the site: `SitePagesTest`; the titles of quests and events: `QuestHeadingsTest`.
- Where a thing opens, the same on the server and in the browser: `AddressesTest` and `src/app/addresses.test.ts`.
- Frontend lazy route tree: `src/app/App.routes.test.tsx`.
- Quest URL hydration: `QuestExplorerPage.test.tsx` and `QuestExplorerPage.strategyPlanner.test.tsx`.
- SPA route metadata scope: `routeSeo.test.ts`.

Related docs:

- `docs/backend/seo-architecture.md` is the active SEO backend architecture.
- `docs/frontend/routing-diagnosis.md` is historical incident context, not the
  active route backlog.
- `docs/backend/seo-backend-review.md` is historical SEO cleanup context, not
  the active SEO backlog.
