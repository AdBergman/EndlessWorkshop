# Codex Lab | Page types and the faction entry

Owner direction, 27 December 2026, after the first look at the seven-section prototype. Part of the
[Codex Lab roadmap](codex-lab-roadmap.md). This is a first version and is meant to change: see
[Later versions](#later-versions).

## Decision

The design direction is right. Two kinds of page carry it:

| Page type | Used for | Why |
| --- | --- | --- |
| **Encyclopedia entry** | Major and minor factions | A faction is read, not sorted. The entry starts from today's Codex entry and is more complete, with the data in place |
| **Table with inspector** | Units, heroes, skills, equipment, technologies, districts, improvements, resources | The player compares and filters. The owner is happy with these spreadsheet-like views as they are |

Two pages keep their own form. The owner did not name them, so this is how the direction is read here:

- **Quests** stay a reading experience, as the roadmap already says.
- **Codex** stays the directory and search across everything.

## What changes in the prototype

The Factions section opens on a table with a side panel. It becomes:

1. **A short index.** All major and minor factions with crest, name and one line. This is a way in, not a comparison
   table.
2. **One full-width entry per faction,** with its own address, a list of contents that stays in view, and Previous and
   Next. On a phone the list of contents folds into a menu.

Treaties stay a table.

## The entry, top to bottom

Text first, numbers beside it. Every name of a unit, technology, district, hero or quest links to that thing.

| Part | What the reader gets | Major | Minor |
| --- | --- | --- | --- |
| 1. Head | Crest, name, the game's own introduction, and a facts box: affinity, and how many units, heroes and technologies of its own | Yes | Yes |
| 2. How it plays | What makes this faction different, in the game's words, before any list | Yes | Yes |
| 3. Traits | Every trait with its text and its effects in numbers | Yes | Yes |
| 4. Its own systems | Gauges, stances, powers and special actions, with what each costs and does | Where it has any | No |
| 5. Units | A small table: era, class, main numbers, upgrade path. A button opens the full unit table filtered to the faction | Yes | Yes |
| 6. Heroes | Its heroes with class and starting skills | Yes | Yes |
| 7. Technologies | Its own technologies by era, with what each unlocks | Yes | No |
| 8. Districts and improvements | Its own buildings, with placement and cost | Yes | Where it has any |
| 9. Population and council | What its people give, and which council seats it opens | Yes | Yes |
| 10. Joining an empire | What the player gets from it, and what that costs | No | Yes |
| 11. Story | When its quests start and the chapters in order, without giving away outcomes. The Quests section tells the rest | Yes | Yes |
| 12. Versions | Variants of the faction and what differs | Where there are any | No |

## Rules

- **Complete, but not a wall of links.** A part shows its most useful rows first and opens to the full list on the page.
  This replaces the cap on related links of the
  [earlier faction decision](codex-faction-strategy-profile-decision.md) for the new design only.
- **Tables inside an entry look like the big tables:** same columns, icons and number format, only shorter.
- **The game's words and names.** No text of our own that sounds like the game.
- **Nothing is guessed.** An unknown value says so. It is never zero and never left out silently.
- **No strategy advice** unless the owner asks for it. The entry says what is, not what to play.
- **Story outcomes stay hidden** until the reader opens them.
- The live Codex keeps its present faction pages until a new slice is approved.

## Data

The parts above are what Atelier's private export is meant to answer. They were not checked part by part for every
faction. That check comes before the first real entry, and a part without a source is named here, not filled in. For the prototype, use the repository's fixtures and mark what is made up. The
[questions a page can answer](https://github.com/AdBergman/ew-data/blob/main/knowledge/11-questions-a-page-can-answer.md)
and the [tips for page builders](https://github.com/AdBergman/ew-data/blob/main/knowledge/10-tips-for-page-builders.md)
name the fields (both in the private data repository). The export and its values never go into this repository.

## Review

Build one major and one minor faction first, then stop for the owner. The entry passes when a player can answer these
without leaving it:

1. What makes this faction different from the others?
2. What does this trait do, in numbers?
3. Which units does it have, and what do they become?
4. For a minor faction: what do I get, and what does it cost?

Check it at desktop and phone width, by keyboard, and with the longest names. Back from a linked page must return to the
same place in the entry.

## Later versions

Each round adds one dated line here: what was tried, what the owner said, and what changed. A decision that is replaced
is marked as replaced and stays readable.

| Date | Round | Outcome |
| --- | --- | --- |
| 2026-12-27 | Seven-section prototype | Good direction. Factions become encyclopedia entries, the tables stay |

Ideas for later, not decided: heroes as entries as well, two factions side by side, artwork per faction.
