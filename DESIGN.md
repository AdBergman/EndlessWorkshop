---
name: Endless Workshop
description: A companion site for Endless Legend 2, for 4X veterans and modders. Dense tables, the game's own art, and room to read.
colors:
  ground: "#0c0a08"
  raised: "#151210"
  well: "#201c19"
  rule: "#37322e"
  ink: "#e6e0d7"
  head: "#f7efe0"
  muted: "#b3ada4"
  orange: "#ff7f32"
  orange-soft: "#ffa468"
  on-orange: "#140b06"
  food: "#88c03f"
  industry: "#f27a60"
  dust: "#e3b847"
  science: "#53beec"
  influence: "#b974fd"
  approval: "#f0529d"
  fortification: "#dc5361"
  legendary: "#edbe4f"
  rare: "#5fa8f5"
  uncommon: "#7bcf86"
  common: "#b9c4cd"
typography:
  title: { fontFamily: Georgia, fontSize: 40px, fontWeight: 700, lineHeight: 1.12 }
  part: { fontFamily: Georgia, fontSize: 24px, fontWeight: 700, lineHeight: 1.25 }
  name: { fontFamily: Georgia, fontSize: 18px, fontWeight: 700, lineHeight: 1.25 }
  text: { fontFamily: system-ui, fontSize: 16px, lineHeight: 1.5 }
  small: { fontFamily: system-ui, fontSize: 14px, lineHeight: 1.4 }
  wordmark: { fontFamily: Audiowide, fontSize: 24px }
rounded: { sm: 5px }
spacing: { xs: 4px, sm: 8px, md: 16px, lg: 24px, xl: 32px, xxl: 48px }
---

# The design of Endless Workshop

The owner chose this direction on 28 December 2026, after comparing six working prototypes. **The Units page is the measure**: he
rated it ten out of ten. When this page leaves something open, do as Units does. **It is the only guide for how the
site looks**; every older design document is history. The site is being moved to it part by part: where a page still looks
different, this page is right. The values in use are in `frontend/src/app/theme.css`. Change both together.

It is our own design. [Hallmark](https://github.com/Nutlope/hallmark) (MIT) shaped the prototype it grew from and stays a useful
checklist, together with Anthropic's
[frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md). Where they disagree with this
page, this page wins.

## Who it is for

4X veterans who look something up in the middle of a turn, and modders who need exact values and the game's own keys. They want
many things at once, sorted and compared. Dense is good. Crowded is not: the difference is alignment, few sizes and room between
the rows.

## The rules

1. **The table is the page.** Full width, all columns, sortable by its heads, numbers aligned right. No box around it.
   The major factions are the exception, because the site begins there: a list of eight lines, each of them one link with emblem, name,
   type, difficulty and one sentence. Their table is one press away ("As a table").
2. **A press on a row opens its details directly under that row.** No detail panel at the side. One row is open at a time, its
   address can be shared, and the row that was pressed does not move, except
   near the top of a page, where nothing above it is left to scroll back; then it moves up with its details in view.
   A row that already says everything does not open (Skills); one that opens never repeats what the row says.
   A row that opens has a small quiet arrow at its right end, and in the open row the cross stands there. A row that leads to another
   page, or does nothing, has none. It is for the eye alone. Up to 1240 px it stands in the margin
   beside the row, so it takes no room from the values.
3. **Space belongs to the data.** One small bar at the top that scrolls away, about 53 px high. No bar at the bottom, not even for a
   message. Between the bar and the table stands one line: the title line, see below. The first row (or the heading
   of the first group) begins within 175 px of the top at 1440 x 900.
4. **The left side is for filters**, and it is closed at first. Closed it takes no room. What is on also stands beside the count, with an
   x to take it off, so nobody wonders where the rows went. On pages made for reading and in the Codex the contents
   stand there instead, open at first; they can be closed too. The Codex lists have their filters as a fold in the contents.
   **Its button stands at the left edge of every page that has one, right over what it opens** (`Side`): "Filters" or "Contents". It is a
   box without a fill, with a small sign, and never orange: it is no way to another page. Open it is the head of the side, with an x,
   and stays in view. Nothing in the title line moves when it opens or closes. Escape in the side closes it. It counts only what takes rows away.
   A list with one question of a few answers has it in the title line and no button (`isAtEdge`): Minor factions, "Peaceful" and "Hostile".
   In a window without room for that it has the button like the others.
   In a small window the parts of a page to read are behind one button in a line that stays in view (`PagePartsLine`), so that every
   part is two touches away.
5. **The factions are a dropdown in the bar**, in the same style as its buttons. It says first which pages open with the choice, then come
   the Era and the factions. It closes with every choice. A press outside only closes it and does not open the row below.
6. **What changes every row belongs to the table**, such as veterancy, and never to a single unit.
7. **"Good against" is a filter and a line in the opened row**, never a row of icons at the top.
8. **The game's own art carries the page**: its icons, faction emblems, unit pictures. Where the game files have no picture, show the name
   alone and say so.
9. **Modders:** the key is hidden until "Show keys" is on, and stands in every opened row with a copy button. Every table can be copied
   and saved as CSV. Tables are real HTML tables.
10. **Never invent.** A missing value is shown as missing. No calculated result whose rule is not confirmed.

## Colour

Warm near-black and cream, with one orange. Orange means "here you are" and "this one is better", and nothing else; at most one thing in
view is filled with it. The colours of Food, Industry, Dust, Science, Influence, Approval and Fortification belong to the icons and
the numbers of those resources. The colour of a faction appears on its emblem and its upgrade lines. The rarity of an item colours
its icon, and the word stands beside it. Never colour alone: a
better value is also said in words for a screen reader. A loss has no colour of its own: its minus sign says it.

**What can be pressed shows it, and only `theme.css` says how.** No movement, no shadow, no other colour:

| State | An area (button, row, head) | Only words (link) |
| --- | --- | --- |
| at rest | its own ground | a quiet line under it |
| under the pointer | a light veil (`--pointed`) | light orange |
| pressed | twice that veil (`--pressed`) | the same veil |
| chosen or open | orange words on `--here` | the same |
| off | muted, and no answer to the pointer | the same |

A page gives a thing its ground with `background-color`, never with `background`: that would wipe the veil. The edge of a field is
stronger than that of a button (`--field-line`, 3:1), so that one sees where to write.

## Type

Georgia for titles and names, the system face for everything that is read or compared, Audiowide for the wordmark only,
in the bar and as the title of Info. **Five sizes and no
others:** 40, 24, 18, 16 and 14 px. The title of a page is 24, so that it fits on one line with its controls; 40 is for the name of the one
thing that a page is about, such as a faction or an entry of the Codex, and for the two names in Compare. Text and table cells are 16;
14 is for column heads, notes and the game's keys, which are set in monospace. Lines of text are at most 75 characters long:
a paragraph (`p`) is so by itself, anything else asks for `--reading`. A whole sentence is never 14.
One calm column is for long texts, such as dialogue, lore and explanations. An entry of the Codex has two columns in a wide window, as an
opened row has them: at the left what the thing says and does, at the right what else has to do with it, its key and its data.
Text that is spoken in a quest stands upright, not in italics.
A sentence has one size to its end: a condition in it is muted, not smaller. 14 px in a text is only for a note on a line of its own.

## Words

The site speaks as a 4X player does, and Units is the measure here too: Health, Upkeep, Era, Price, Abilities.

- A heading, a column and a label is a noun or a term, one or two words: Effect, Source, Requires, Limit, Adjacency. No question, no
  "what", "how", "its" or "you". A few say more, because readers stopped at the short word: "How you get it" on an opened unit, where "Needs"
  read as if all of it were needed, "What it gets from neighbors" on Districts, "With 5 of its Population in your empire" on Minor factions,
  and on Approval by what an effect goes.
- The game's term first, then that of the genre, never one of our own. One word for one thing on every page, in the game's spelling
  (neighbor, defense, color).
- A sentence says one thing, as a player would write it to a friend.
- A dash or an empty cell instead of a sentence about nothing: "Free", "Needs nothing".
- A shorter word never drops a fact. The line below the heading says the rest.
- **A hint answers:** what kind of thing it is, what it does, where it comes from. Never the story. Of what the game's files do not say there is
  no sentence. A word of the game that stands alone in a table has the game's own explanation as its hint (`gameWords.json`).
- One thing has one name, its title, in the game's sentences too. Its page says how the game also calls it, so the search finds that name.
- Not ours to change: the texts of the game, the owner's own words on Mods and Info, addresses and keys.

## Parts

- **Bar:** gear and wordmark, small dark buttons, the current page in orange, a thin orange line under it, the search and the faction
  dropdown at the right. It stays on one line: beside a long faction the search gets narrower. Below 1100 px the menu is one button.
  That this is a fan project, and of which game version the data is, stands on Info alone. No page has a footer.
- **Message:** a button that was pressed shows what it did, and a second press takes it back. Only what nobody would see otherwise, such as
  a row that is gone, has a small message with Undo at the right end of the table's head. It goes after 8 seconds, but not while the
  pointer or the keyboard is on it. Ctrl+Z works all the same.
- **Links:** a name that leads somewhere has a quiet line in its own colour, on every page: many of them stand together. Only what does something
  for the whole page ("Copy", "CSV") has an orange one. No page sets this itself; `theme.css` does.
- **Title line** (`TitleLine`), from left to right: the button of the left side, the subpages as small buttons, then a gap and what the
  table holds: the count and what limits it side by side ("79 technologies", "Kin of Sheredyn" with an x). At the right what belongs
  to the whole table, then keys, copy and CSV as quiet text links.
  The place of the button stays empty where only some subpages have one, so the subpages stand still from page to page. They begin at the
  edge where none has one (Factions).
  A faction, and the words of a search, stand at 16 px. Where a faction takes no row away its mark says what it does: "Kin of Sheredyn first".
  Only Units, without subpages, says the faction in the title.
  The title of a list carries its count ("282 traits", "37 of 282 traits"). A search field in the line stands before the title or at the
  right end, so that it does not move while somebody types.
- **Nothing at an address:** "Page not found" or "Entry not found", one line, and "Search for ..." with the words of the address where that
  finds something. It leads to the search of all sections. No second search field (`EntryNotFound`).
- **Nothing found:** one sentence where the first row would be, "Nothing found for “moss” with these filters.", then what helps: the tab that has
  it, "Clear the search", "Without filters". The same on every page, in the Codex and in the search window (`NothingFound`).
- **While the data is on its way** no filter says a number and none is off (`isWaiting`): "0" would be an answer.
- **A jump within the page** ("Losses, Gains, City Cap") has the line of a link (`.jumps`). Without it, it reads as text.
- **Heading of a group** (an Era, a faction): its name in Georgia 18, count and price muted beside it, never orange.
- **Parts that open** (the page of a major faction): what most readers want is open, and every later part is one line with its name, its
  count and what is in it, with an arrow at the right end. It opens in its place, also for a link that leads into it, and stays open for the
  next faction. "Open all parts" stands over the first of them.
- **Explanations** ("How research works") stand closed at the foot of the page, not above the table.
- **Table:** hairlines between groups, or between rows that are several lines high. An upgrade line is drawn in the name column. A number that stayed the same
  from one step to the next is muted.
- **Opened row:** what it does at the left, price, source and uses at the right. A picture of the game (a unit, a technology) stands
  before it, no larger than it is. **An icon is never enlarged**: it stands beside the name already. The row says nothing again that stands
  in the one above it, the name least of all; the left may then hold only the game's own words about it. It is as low as what it says: where
  the left has room, the values of the game's files unfold there as a small table, not in the narrow place at the right.
  In a wide window the text in the middle begins at the same line on every page that has a picture or facts at the left.
- **Round pictures of technologies** (`game/technologies/pictures.ts`): 36 px before the name, reaching into the air of the row so that none
  is higher for them, 84 px in the opened row. Without one the small sign of its field stands there.
- **How it works:** what is the same for all rows stands closed under the table and costs no line above it. The opened row leads there,
  and so does the search.
- **Steps with choices** (a story): a muted line begins the step and says when it comes ("Step 2, if you chose Search in step 1"), then each
  choice with what to do. What every choice brings stands once beside them ("Either choice: ..."), and in a row only what it brings besides
  ("Also: ..."). The thing comes first, then its condition.
- **A head that sorts** has a small double triangle beside it, the sorted one its arrow. Not on Units, before the owner has seen it, and not where
  the table is narrow (`--sort-sign`).
- **Column titles** of a long page stay in view. Where the columns stand under each other, each line says what it is ("Objective: ...").
- **A label for several lines** stands once in its cell, muted before them ("Each", "First"), or over them where the column is narrow
  (`Lines`).
- **A cell in a narrow column** says two or three words ("Army with a Hero", "Not known"). The rest of the sentence stands muted under what the thing
  gives, or only in the opened row. No row is taller than its effects because of another column.
- **What kind of effect it is** stands in front of it in the same line: "Economic: +15 Industry on Capital", "Haven: +2 Science per Hero Level".
  A line that only names a kind makes every row higher. Several short facts of one kind share a line: "Mercenary, Hero Draft".
- **Rows on a phone** that stand in lines have everything under the name, not under its icon, with a line height of 1.5. A name cell with
  an icon says so with `data-hangs`.
- **Numbers on a phone** have their name beside them where nobody knows them by their size: "Might 4" (`isNamed`). The head of the table
  then does not say them again, so the filters offer the order.
- **Price:** the column is "Price" on every page, at the right: number and sign, not bold, all currencies in the one column, "from 24" where it
  rises. The sign says its name to the mouse, the keyboard and a screen reader, on a phone beside it; the opened row says it in words (`ShortPrice`).
- **Subpages on a phone:** "Filters" stands first there too. Where the subpages do not fit beside it, they are one button with the name of
  the open one (`isMenuOnPhone`). Two that fit stay side by side. The title and what limits it follow under them.
- **Compare:** two large pictures with the numbers between them, the prices last, the better one in orange.

## Never

These made an earlier version look generated, and it was thrown away for it.

- Painted banners or any generated picture.
- A small line of capitals over a title, or labels in spaced capitals.
- A box around everything, a box in a box, rows of cards of the same size.
- Diamonds, dots or drawn symbols in place of the real emblems and icons; generic line icons. The one
  exception are the two signs of the left side, "Filters" and "Contents": the game has none for them.
- Facts strung together with middle dots; arrows glued to links.
- Rows of dropdowns and pills above a table.
- Text below 14 px, or table text at 14 px other than the game's keys.

## Before a page is done

- Look at it beside the old site at 1440 and 390 px. If the old one is better at anything, repair that first.
- Every size and colour comes from `theme.css`. Contrast is at least 4.5:1.
- Write sizes in px, as they are with the usual letter of 16 px: the build turns them into rem, breakpoints too, so all of a page grows
  with the letter size of the browser (`scripts/pxToRem.mjs`). Only lines up to 3 px and `PX` in capitals stay, and a script takes its
  sizes from `parts/inRem.ts` and `parts/useMedia.ts`.
- The keyboard reaches everything and the focus is seen; Esc closes what is open. No sideways scrolling of the page on a phone.
- A press never loses the keyboard. Where it takes its own button away, or leads to another page, the focus goes on at what came: the
  opened row, the count or the title. In a box that scrolls the mark of the focus lies inside the thing it is on. The mark is for the
  keyboard: after a press with the mouse nothing has it but a field (`--ring`, `usePressed`).
- What a press changes elsewhere is said in a `role="status"` that is always on the page. One that comes with its words is not heard.
- What only a hint says is also said in the opened row: a finger cannot rest on a word.
- On a phone a button is at least 44 px high (`--finger`), and a link in a row at least 24 px: a miss opens the row. An opened row that is
  nearly as high as the window has a "Close" at its foot too.
- The owner has seen it. No reviewer, person or agent, replaces that.
