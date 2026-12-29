# Endless Workshop | Navigation and section layouts

[Open the private prototype](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/#factions)

This folder is an isolated design study for the rewrite. It has no production route, database dependency or deployment step. The private Sites copy is for review. The sources here can run independently.

## Try it locally

The files that the script reads are no longer on `main`. Check out the tag `old-world` first. From the repository root with Node 24, run `node prototypes/codex-lab/prepare.mjs`, then open `prototypes/codex-lab/dist/index.html` in a browser. The script reads repository fixtures and copies the existing icons and quest reference into the prototype directory. It only writes generated files listed in the local ignore file. Run it again if the fixtures change. No npm install is needed.

## Decisions to evaluate

The top navigation answers “where am I?” It keeps the same order everywhere. A gold line and diamond mark the current destination. Section tabs switch the subject, and toolbar controls change the visible rows. Global Search (or the slash key) crosses all subjects. A local search stays in the active table. At 1050 CSS pixels or narrower, Menu opens a two-column list. At 850 pixels or narrower, detail panels stack under tables. The unit inspector opens on demand at 1100 pixels or narrower.

| Destination | Layout and review task |
| --- | --- |
| [Factions](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/#factions) | Major factions, minor factions and treaties. Inspect a crest and its roster, then open a faction's units. Verify the unit filter and active tab. |
| [Units](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/#units) | Combat, recruitment, abilities and Necrophage paths. Shortlist two forms and compare, then return to the roster. The [original](dist/classic.html) remains available. |
| [Heroes](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/#heroes) | Heroes, skills and equipment. Toggle Agnesa's starting gear to distinguish base defense from equipped defense. Open Brezvez's test skills. |
| [Technologies](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/#technologies) | Research, unlocks and prerequisites. Find Keystones and follow Bridge into Cities. Look up Auxiliary Forces and its exclusion. No tree canvas. |
| [Cities](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/#cities) | Districts, improvements and resources. Inspect Farm for adjacency, then compare improvements by era and limit. |
| [Quests](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/#quests) | Faction selector and chapter rail beside a Lore or Strategy reader. Switch step, reveal outcomes and check that another step hides them again. The illustration uses the existing Lore reference (`docs/design-references/quest-explorer-target-lore.png` under the tag `old-world`). |
| [Codex](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/#codex) | Category directory and universal lookup. Search a unit, technology or quest. Each result opens its specialized view. |

For a keyboard test press `/`, enter Bridge and follow the district result to Keystones. Use browser Back to return. Check wide and phone widths, including long names and horizontal table scroll. Compare whether players can distinguish the global lookup, local filter and Codex. The placements of Heroes and Cities are design proposals.

## Source and limits

- `world.js` and `world.css` own navigation, the shared index, additional sections and artwork positioning. `app.js` and `lab.css` keep the unit experience. The two WebP files contain original concept art for the section headers. The six strips in the atlas run from Factions through Codex, skipping Units.
- The roster and construction data come from legacy repository JSON. Chapter labels and possible targets come from the branch continuity diagnostic, grouped by line, chapter and step. They do not prove choices or outcomes. Artwork is reused across chapters. Only the opening example has reference prose.
- Hero, skill, equipment and resource samples illustrate layout states. Sources include the [hero test fixture](https://github.com/AdBergman/EndlessWorkshop/blob/old-world/frontend/src/pages/CodexPage.richHeroEnrichment.test.tsx) and [EW Data examples](https://github.com/AdBergman/ew-data/blob/main/knowledge/10-tips-for-page-builders.md). The samples do not represent a complete roster. Neither the SQLite export nor credentials are included.
- Hash URLs for individual records use sample positions. Production requires stable IDs, verified relationships, full category coverage and existing public route compatibility. Filters and selections are temporary. Do not copy fixture derivations into production.
