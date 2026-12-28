# Public Route Contract

Status: active routing and SEO contract.

This matrix keeps SPA routes, generated SEO routes, legacy redirects, admin
routes, and hard `404`s from drifting into each other.

| Route | Owner | Behavior |
| --- | --- | --- |
| `/` | SPA shell | Forwards to `index.html`. |
| `/factions` | SPA shell | Forwards to `factions.html`: all factions that a player can choose. The minor factions and the treaties are other views of the same page. |
| `/factions/{factionKey}` | SPA shell | Forwards to `factions.html`. One faction; `#traits`, `#actions` and the other sections are places on its page, and `level` and `stance` stay frontend-owned. The page says when there is no such faction; anything below it is a hard `404`. |
| `/tech` | SPA shell | Forwards to `tech.html`; `open={technologyKey}` opens a technology, `#era-{1..6}` is an Era on the page, and `view=plan`, `list=improvements`, `districts` or `units` for what a plan opens, `faction`, `field`, `helps` (what a City is short of: `dust`, `food`, `industry`, `science`, `influence` or `approval`) and `q` stay frontend-owned. A reader's plans are kept in the browser, not in the address. |
| `/tech?share={uuid}` | SPA shell | Opens a saved build, to read and to keep. On any other address `share` leads here. Links are never taken back: old and new builds both open. |
| `/tech?order={keys}` | SPA shell | Opens the order of a game report in the same way: technology keys with a space between them, for the faction key in `faction`. |
| `/tech?faction={word}&tech={key or name}` | old link | The server answers `302` to `/tech?faction={key}&open={key}`, or to `/tech?faction={key}&q={name}` when the game has no such technology. A faction can be its key or an old word such as `kin`, a name can have `_` or `-` for a space. Links with `share`, and `/tech` without `tech`, are not redirected. |
| `/units` | SPA shell | Forwards to `units.html`; `open={unitKey}` opens a unit, and `view`, `compare`, the filters and `sort` stay frontend-owned. The old `faction` with `unitKey`, and `unit={name}`, lead to that unit. |
| `/heroes` | SPA shell | Forwards to `heroes.html`; `open={heroKey}` opens a hero, `open={skillKey}` leads to the skill in `view=skills`, `view=equipment` with `open={itemKey}` opens an item, and `faction`, `class`, `helps`, the other filters, `hero` and `sort` stay frontend-owned. `/heroes/{slug}` stays a legacy redirect. |
| `/cities` | SPA shell | Forwards to `cities.html`; `open={key}` of a District, an improvement, a resource or an Extractor opens it, whichever list it is in, and `view=districts`, `view=neighbours` (with `district={key}` for the one that a phone shows), `view=resources`, `faction`, `era`, `helps` and `q` stay frontend-owned. |
| `/summary` | SPA shell | Forwards to `summary.html`. |
| `/codex` | SPA shell | Interactive codex route. `/codex?entry={entryKey}` is the codex deep-link contract. |
| `/codex?view=winning` | SPA shell | Every way to win, the Deeds, the difficulties and the speeds, on a page of its own. Each thing has a place: `#path-{key}`, `#condition-{key}`, `#deed-{key}`, `#difficulty-{key}`, `#speed-{key}`, and the parts `#paths`, `#other-ways`, `#deeds`, `#difficulty`, `#speed`. A condition that the standard game does not use goes on to `/codex?view=entry&entry={key}`. `territories` and `empires` are the map that a reader has given. |
| `/codex?view=entry&entry={key}` | SPA shell | The new entry of a thing, beside the old Codex, which keeps all its addresses. The page itself sends an old key on to what took its place, and a thing with a page of its own, such as a unit, to that page. The server sends nothing on from here. |
| `/codex?entry={key}` of a District, an improvement, a resource or an Extractor, with or without `category` | old link | The server answers `302` to `/cities?open={key}`; for a higher level the key is that of the first one, and for what has no page any more that of the only one with its name. Without one it leads to `/cities?open={old key}`, where the page says that it leads to nothing and offers a search. The SPA sends links of the site itself, and the categories without an entry, to `/cities?open={old key}`; the page asks the server for today's key. |
| `/codex?entry={key}` of a hero, a skill or a tree of skills, or an item, with or without `category` | old link | The server answers `302` to `/heroes?open={key}`, and for an item to `/heroes?open={key}&view=equipment`. A hero, a skill or an item that no list has opens with what is known of it and why it is not in the list; for a hero that is internal to the game the page says that the address leads to nothing and offers a search. The SPA sends links of the site itself, and the categories without an entry, to the same places. |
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
| `/encyclopedia` | generated SEO | Forwards to generated encyclopedia root when present, otherwise `404`. |
| `/encyclopedia/{kind}` | generated SEO | Forwards to generated category page when present, otherwise `404`. |
| `/encyclopedia/{kind}/{slug}` | generated SEO | Forwards to generated canonical entity page when present, otherwise `404`. |
| `/encyclopedia/{kind}/{slug}/{entryKeySlug}` | generated SEO | Forwards to generated variant entity page when present, otherwise `404`. |
| `/tech/{slug}` | legacy redirect | Permanent redirect to `/encyclopedia/tech/{slug}`. |
| `/units/{slug}` | legacy redirect | Permanent redirect to `/encyclopedia/units/{slug}`. |
| `/heroes/{slug}` | legacy redirect | Permanent redirect to `/encyclopedia/heroes/{slug}`. |
| `/abilities/{slug}` | legacy redirect | Permanent redirect to `/encyclopedia/abilities/{slug}`. |
| `/api/**` | backend API | Never captured by SPA or generated SEO forwarding. |
| `/__generated-seo/encyclopedia/**` | static generated resource | Serves generated encyclopedia files only. |
| `/__generated-seo/codex-missing-references-audit.*` | hard `404` | Audit artifacts are generated for admins/tooling, not public SEO resources. |

Current tests:

- Backend route forwarding and `404` behavior: `FrontendControllerRouteTest` and `FrontendControllerProductionFallbackTest`.
- Old links to a technology: `OldTechnologyLinksTest`.
- Old links to what has left the Codex, `/codex?entry=`: `OldCodexLinksTest`.
- Old links to a quest: `OldQuestLinksTest`.
- Frontend lazy route tree: `src/app/App.routes.test.tsx`.
- Quest URL hydration: `QuestExplorerPage.test.tsx` and `QuestExplorerPage.strategyPlanner.test.tsx`.
- SPA route metadata scope: `routeSeo.test.ts`.

Related docs:

- `docs/backend/seo-architecture.md` is the active SEO backend architecture.
- `docs/frontend/routing-diagnosis.md` is historical incident context, not the
  active route backlog.
- `docs/backend/seo-backend-review.md` is historical SEO cleanup context, not
  the active SEO backlog.
