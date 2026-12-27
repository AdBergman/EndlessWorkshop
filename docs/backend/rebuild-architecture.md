# Backend architecture of the rebuild

Decided 2026-12-27. New backend code follows this page; the older backend guidelines describe the code it replaces.

## The idea

A hexagon without ceremony. The game data never changes while the site runs, so it is **read once at the start** into a
plain Java core. Everything else uses that core.

```
game-data.sqlite --> atelier --> core <-- web            JSON for the pages
                                      <-- encyclopedia   HTML for search engines
site.sqlite <------> build                               saved builds
```

| Package in `app` | What is in it | May use |
| --- | --- | --- |
| `ewshop.core` | Records, game rules, search. Plain Java: no Spring, SQL or Jackson | only itself |
| `ewshop.atelier` | Reads the export into the core. The only place that knows its tables and fields | `core` |
| `ewshop.web` | Controllers, and the shapes only a page needs | `core` |
| `ewshop.encyclopedia` | Pages for search engines, sitemap, old addresses | `core` |
| `ewshop.build` | Saved builds, with their own SQL | nothing of ours |
| `ewshop.platform` | Databases, errors, cache headers, start | all |

A test reads the imports and fails when a border is crossed.

**The port to the game data is a value, `GameData`, not an interface.** There is one implementation and nothing to swap.
What matters is that the export's names stay inside `atelier`: when Atelier renames a field, one reader changes.

## Rules

1. No interface with one implementation, no layer that only passes on, no mapper class. A record may have a static `of`.
2. A controller asks the core and answers with a record. A separate answer record exists only where its shape differs.
3. SQL is a text block with named columns and parameters, in `atelier`, `build` and `platform` only. No query in a loop.
4. A game rule is written once, in the core, and tested without a database. Similar shapes may repeat.
5. **A value the file does not have is `null`, never 0.** A null means "not known". A list that is empty means "none".
6. A key is compared, never read: no meaning is taken from its letters.
7. One bad record is left out, logged and counted. A missing file or table stops the start with a clear message.
8. Records, constructor injection, methods under 30 lines. Names before comments; a comment says why. No Lombok, no JPA.
9. Do not catch what you cannot repair. One handler turns errors into `ProblemDetail`; an unexpected error is a 500
   without details.
10. Replaced code is deleted in the same commit.

## Tests

- The normal test is a request in, a real SQLite file, JSON out. The file is made from readable SQL with invented names.
- Core rules get plain unit tests. No mocks of our own classes, no coverage target.
- A local check runs all readers against the real export. It never runs on the public build server.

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

## While old and new live side by side

The old database (H2 locally, Postgres on the live site) stays Spring's default until it is deleted. The SQLite beans are
marked `defaultCandidate = false`, and the site file has its own transaction manager, `siteTransactions`.
New answers live under `/api/game`.
