# AGENTS.md

Rules for every coding agent and client; `CLAUDE.md` only imports this file.

## The site was rebuilt on `main`

Since 2026-12-27 the site has moved from Postgres and JSON imports to one SQLite file, Atelier's game data export. It only reads
it, and it saves nothing of its visitors.

- **Read [docs/backend/architecture.md](docs/backend/architecture.md) first** for backend work. New code
  follows it.
- **The look** is described in [DESIGN.md](DESIGN.md), and nowhere else. Read it before any change to what a visitor sees. The Codex Lab
  prototype is history.
- **Order:** database, backend, serving the frontend, then improving the look. The first three are done.
- **Never invent a game fact.** A missing value is shown as missing, never as 0. A wrong or missing value is fixed in
  Atelier, not worked around here.
- **Old code goes in the same commit as its last user.**
- **Must keep working:** public addresses, the old ones too, and what search engines read: titles, descriptions and the sitemap.
  Saved plans are gone since version 2.0; their links open the technologies.

The plan and the work list are kept outside this repository, because the game data is private.

## Never commit

- Database files (`*.sqlite`, `*.db`), the game data export or extracts of it, database backups, server details, secrets.
  CI refuses database files. Tests use a small made-up game file, written as SQL.
- `local-imports/`: the files of the old exporter, where a checkout still has them. Nothing reads them any more.

## Working on `main`

The owner asked for this on 2026-12-27; it replaces the earlier branch-and-PR rule.

- Work in small commits straight on `main`, each of them green, and push them. No pull request is needed.
- Pull first. Leave work that is not yours alone: no reset, no history rewrite, no force push.
- Two agents at the same time use separate worktrees and do not touch the same files.
- **Pushing never releases.** `main` cannot be released until the rebuild is finished. An urgent fix for the live site goes
  to the branch `live`, and only the owner starts a release.

## Checks before a push

- Backend: `./mvnw -B test`.
- Frontend, from `frontend/`: `npm test -- --run`, `npx tsc --noEmit --project tsconfig.json`, `npm run build`.
  The warnings of `npm run lint` are advisory; its errors stop CI.
- A changed answer of the backend: check the frontend types and the code that reads it.

Report what was run and what failed. No coverage target: a few tests that would catch a real mistake.

## The site before the rebuild

Its pages, its database code and its importers are deleted from `main` since 2026-12-29 and kept under the tag `old-world`. The live site
is still that one: it runs from the branch `live`, with its own rules in its own `AGENTS.md`.

## Other documents

- [README.md](README.md#where-the-documents-are): which document for which task.
- `docs/dependency-and-ci-maintenance.md`: dependencies, CI and GitHub access.
- `docs/documentation-guidelines.md`: how documents are kept.
- The owner's rules across repositories are in Atelier's
  [owner working rules](https://github.com/AdBergman/Atelier/blob/main/docs/OWNER-WORKING-RULES.md); the data side of the
  rebuild is in [ew-data](https://github.com/AdBergman/ew-data).
