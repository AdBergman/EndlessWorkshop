# Codex Lab | Prototype record and roadmap

**Superseded on 2026-12-28.** The owner did not want this look released. The design is described in [DESIGN.md](../../../DESIGN.md); this page is a record.

Owner direction, 27 December 2026. This is the design track for the Endless Legend II rewrite. The [live Codex baseline](codex-premium-ui-design-baseline.md) still describes production. The earlier plan to keep all UI and CSS no longer applies to the rewrite. The [data handoff](https://github.com/AdBergman/ew-data/blob/main/HANDOFF.md) governs data readiness and cutover.

## Product decisions

Help an experienced player answer a campaign question, inspect the tradeoff and return to the same place. Keep Codex search, direct category discovery and readable details. Replace the unit carousel with a comparison table and the technology tree with searchable unlocks and prerequisites. Keep Quest Explorer's artwork, faction cues, fine gold linework and chapter typography while redesigning navigation. A quest needs a reading experience.

After the first look at the seven sections the owner confirmed the direction and split the page types: a **faction is an encyclopedia entry**, fuller than today's Codex entry and with its data in place, and the other sections keep their spreadsheet-like tables. The layout and rules are in [page types and the faction entry](codex-lab-faction-entry.md).

## Private prototypes

The owner-only Sites project is **Endless Workshop · Codex Lab**. The [runnable prototype and layout guide](../../../prototypes/codex-lab/README.md) are in this repository. Sites hosts the private review copy. No production route depends on these links. Opening another version starts a fresh session.

| Prototype | What to evaluate |
| --- | --- |
| [01 · Original](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/classic.html) | The owner liked this direction. Combat, Recruitment and Abilities share one roster. Sort, search, filter by faction, class or tier, switch density and compare two to four units. Select a name to open details. The first selection is the baseline. Click a comparison heading to change it. |
| [02 · Inspector](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/) | The active unit and comparison shortlist are independent. Follow same-faction evolution links, inspect shared requirements and abilities, and combine minimum health, defense and movement with maximum upkeep. Close the inspector to reclaim table width. Narrow screens open it on demand. |
| [03 · Necrophage paths](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/#necrophages) | Follow the whole lineage, inspect any stage and compare final forms without a carousel. |
| [04 · Navigation and sections](https://ew-codex-lab-ab27.cozy-larch-8510.chatgpt.site/#factions) | Compare seven destinations on desktop and phone. Global search spans sample categories. Factions, Heroes, Technologies and Cities use tables with inspectors. Quests has a chapter reader and Codex has a directory. |

**Data boundary.** The unit views use 189 entries from [legacy units.json](https://github.com/AdBergman/EndlessWorkshop/blob/old-world/app/src/main/resources/data/units.json) at EWShop commit `227fb06`, excluding Chosen. Names and statistics are interaction fixtures. The game export is not connected. Evolution links match legacy names within a faction. Shared requirements match text. Neither is evidence of current game rules. Class icons come from EWShop. The landscape is original concept art.

### Necrophages need a separate test

The [current tier convention](https://github.com/AdBergman/EndlessWorkshop/blob/old-world/frontend/src/lib/units/deriveUnit.ts) places Larva at **0**. [The old root selector](https://github.com/AdBergman/EndlessWorkshop/blob/old-world/frontend/src/lib/units/necrophageRoots.ts) also keeps the shared root distinct from the first branches. Preserve that distinction without bringing the carousel back. The frozen original shows raw fixture tiers 1–4. The new roster, filters, inspector and comparison use 0–3 for this sample, calculated by walking parent links from Larva.

The fixture contains 16 forms and seven complete paths. Test all three first choices (Necrodrone, Spitter, Feeder), then both later forks at Corrupter and Behemoth. Compare Savage Behemoth with Lurking Behemoth and return to the roster with both selected. Keep full ancestry visible even when the roster has filters. The path sheet uses the entire sample.

These counts describe the fixture only. For verified data, walk proven IDs per faction variant, check for cycles, ambiguous parents and missing links, and keep unavailable steps explicit. Never infer ancestry from tier numbers. Show costs per transition with resources separate. The schema 1.54 guidance flags missing Corpse prices. Never silently fill gaps from this sample, report zero or calculate a complete route total with missing steps.

### Repeatable review

1. Open 02, inspect Sentinel and follow Explorer. Add Explorer to comparison.
2. Select Sheredyn's Crest. A related search replaces search and filters across the roster, retaining the shortlist. Expect four rows in this sample.
3. Set **Stats → Move ≥ 4**. Expect Explorer and Harrier. Select Harrier and compare. Check resource types separately. Never sort mixed prices as one number.
4. Use the inspector's Back button. It changes the inspected unit only. A unit outside the filtered set must be identified. Reset clears filters, while Clear all empties the shortlist.
5. Repeat the comparison in 01 using search. Record time, wrong selections, scroll distance and whether the player finds their original row again. Test keyboard operation, narrow screens and long names. No comparative usability win has been established yet.

## Roadmap in review order

| Stage | Player question and acceptance test | Status |
| --- | --- | --- |
| 01 · Codex table | Can I compare units across factions without losing selections when searching? Preserve this reference during experiments. | Available |
| 02 · Inspector | Can I follow an upgrade and find alternatives without leaving the roster? Run the review above. | Available for review |
| 03 · Necrophage paths | Can I trace both Behemoth forms back to Larva and compare them without losing selections? | Available for review |
| 04 · Navigation and sections | Can I open a district from search, follow its research and return? Check all seven sections at phone width. | Available for review |
| 04b · Faction entry | Can I learn what makes one major and one minor faction different, in words and numbers, without leaving the entry? Build the two, then stop for the owner. See [the faction entry](codex-lab-faction-entry.md). | Owner decision 27 December. Next to build |
| 05 · Analyst | Can I hide, reorder and pin columns, then reopen the same filtered view? Save locally, offer a reset and verify keyboard access. Compare density against 01 and 02 at identical widths. | Next design experiment |
| 06 · Verified units | What can I build or upgrade at this era and speed? Verify against a pinned release and the game. Distinguish Industry, instant and resource costs, missing stats, same-name variants and multiple sources. | Requires verified export access |
| 07 · Technologies | Which research unlocks this unit? Follow effects, prerequisites and reverse links with faction and era context, then return to the original selection. | After verified relationships |
| 08 · Quests | What must I do now and which outcomes can I reveal? Capture the existing art treatment first. Test four choices, failure, convergence and an unknown path using proven quest flow. | Separate visual review |
| 09 · Reuse and delivery | Validate a second dense category, then extend to heroes, factions and improvements. Document approved components, spacing, colors and responsive states. Port one reviewed slice at a time into React. | After design review |

For 06 onward, Atelier owns semantics. Consult [page-builder guidance](https://github.com/AdBergman/ew-data/blob/main/knowledge/10-tips-for-page-builders.md) and the matching schema. Use stable IDs, `sources`, `evolvesFrom`, `attackRange` and era prices. Missing is not zero. Keep the private SQLite export server-side. The 27 December handoff describes schema 1.54. Recheck the version before implementation.

Each review should record the question, fixture or release, matching viewport, observations and owner decision here. Preserve direct links and browser history in the production design. Prototype approval does not authorize the database switch, [PR #115](https://github.com/AdBergman/EndlessWorkshop/pull/115) or a production release.
