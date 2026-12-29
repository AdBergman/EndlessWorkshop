# Architecture of the frontend

React, React Router, TypeScript, Vite and CSS modules. No library for state, for data or for tables. What a visitor sees is described in
[DESIGN.md](../../DESIGN.md), what the server answers in [the architecture](../backend/architecture.md#the-answers).

## Folders

| Folder in `frontend/src` | What is in it | May import |
| --- | --- | --- |
| `factions`, `units`, `heroes`, `technologies`, `cities`, `quests`, `codex`, `report`, `mods`, `info` | One page of the menu each, with all that only it needs. `report` is Summary | `game`, `parts`, `app`, `components` |
| `search` | The search window of the header | the same |
| `game` | The answers of the server: asking for them, their types, and how a text, a price, a link or an opened row looks everywhere | `parts`, `app`, `components` |
| `parts` | What knows nothing of the answers: table, filter bar, tabs, chart, hint | `app`, `components` |
| `app` | The frame around every page (`App`, `Shell`, `pages`, `sections`), and the tools for addresses that all use (`useAddress`, `addresses`, `place`) | not checked |
| `components/Seo` | Title and description of a page | not checked |
| `tests` | The test of these borders | |

- **No page imports another page.** What a second page needs moves to `game` or `parts`, as it is, not made more general.
- `src/tests/folders.test.ts` checks the table. A test file may open another page.

What is not strict yet:

- `app` is a frame and a toolbox in one folder. So `parts` and `game` import `app`, and `app` imports `game`. Import only its tools, never the frame.
- The test reads imports that begin with `@/` or a dot. `baseUrl` in `tsconfig.json` also allows `src/units/...`, which it does not see. Write `@/`.
- `parts/useListPlace.ts` knows the names of some filters.

## What a reader has chosen is in the address

Filters, the order of a table and the opened row stand in the address, so every view can be shared and Back works. `useAddress` reads and
changes them. There are no stores.

- `go` is a new step of the history, for opening something. `filterBy` makes one step for all filters together. `adjust` makes none, for an order.
- `useStep` keeps a choice in the step and not in the address, for what is nobody else's business, such as a reader's own report.
- What stays for the next visit, such as the faction that a reader plays, goes through `useKept` in `parts`. When the browser does not take it, the frame says so.
- Where a thing opens is known only by `addressOf` in `app/addresses.ts`. The server has the same in `Addresses.java`, and a test on each side.
  A key is compared, never read.

## Data

`game/load.ts` asks for every answer once and keeps it until the page is loaded again: the data does not change while one version of the site runs.

| Call | For |
| --- | --- |
| `use(load<UnitsAnswer>("/units"))` | What the page cannot be without. The `Answer` around it shows waiting and failing |
| `useAnswer` | A page that is of use before its answer comes, as most are |
| `useExtra` | What the page can do without. A failure is not shown |
| `useExtraOrFailure` | The same, for a page that says when it has failed |

- `app/pages.tsx` loads the code of a page and its data together, already when the pointer is on its link.
- A failed answer is kept until somebody presses "Try again" (`tryAgain`) or needs it anew (`forgetFailed`).
- An answer from another version of the site is not drawn: the page offers to reload.
- A list is searched in the browser with `game/sentences.ts`. Only the search of the header, that of the Codex and that of the quests ask the server.

## Types and sample answers

The types are written by hand: `game/types.ts` for what several pages share, `game/unitTypes.ts` and its neighbors for one page.
`game/answers/*.ts` are the server's answers for an invented game, written by the tests of the backend with `-Danswers.update=true`. Never edit or merge
them. The type check fails when an answer no longer fits its type.

Two gaps. An optional field that no sample fills can be renamed or go without a type error, so give the invented game a value for a new field. And the
path and the type in `load<UnitsAnswer>("/units")` are paired by hand.

## Style sheets

- One CSS module beside each component. Colours, sizes and the look of what can be pressed come only from `app/theme.css`.
- Write px. The build turns them into rem (`scripts/pxToRem.mjs`), breakpoints too, so a page grows with the letters of the browser. Up to 3 px, and
  `PX` in capitals, stay. A script takes its sizes from `parts/inRem.ts` and `parts/useMedia.ts`.

## How much script a page may load

`npm run sizes` after `npm run build` weighs what a first look at each page loads, packed: at most 110 KB for what every page needs, 142 KB with the page
itself, and 20 files. The limits stand in `scripts/checkSizes.mjs`, and CI stops above them. Some pages are close to the limit: load what few readers
open with `import()`. What at least six pages share of `parts` and `game` is one file (`vite.config.ts`).

## Tests

Vitest and Testing Library, beside the code. A test opens a page with the sample answers and does what a reader does. No snapshots, seldom a mock,
no coverage target. jsdom has no layout: look at scrolling, focus and narrow windows in a browser.

## A new page

It can be reached only when all of these know it: `SitePages.java` (or loading it again gives 404), `<name>.html` and its line in `vite.config.ts`,
`pages.tsx`, `App.tsx`, `sections.ts`, `addresses.ts`, `routeSeo.ts` and the [public route contract](public-route-contract.md). Its old addresses lead to it.
