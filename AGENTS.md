# AGENTS.md

Rules for every coding agent and client; `CLAUDE.md` only imports this file.

## The site is being rebuilt on `main`

Since 2026-12-27 the site moves, page by page, from Postgres and JSON imports to two SQLite files: Atelier's game data
export (read-only) and `site.sqlite` (saved builds only).

- **Read [docs/backend/rebuild-architecture.md](docs/backend/rebuild-architecture.md) first** for backend work. New code
  follows it. Old code keeps its own rules until the page that replaces it is done.
- **The look and behaviour** come from the Codex Lab prototype: `docs/active/codex-lab-roadmap.md`,
  `docs/active/codex-lab-faction-entry.md` and `prototypes/codex-lab`. It replaces the older UI documents. Its sample data
  is not a source of facts.
- **Order:** database, backend, serving the frontend, then improving the look.
- **Never invent a game fact.** A missing value is shown as missing, never as 0. A wrong or missing value is fixed in
  Atelier, not worked around here.
- **Old code goes in the same commit as its last user.**
- **Must keep working:** saved builds and their share links, public addresses, search engine pages.

The plan and the work list are kept outside this repository, because the game data is private.

## Never commit

- Database files (`*.sqlite`, `*.db`), the game data export or extracts of it, database backups, server details, secrets.
  CI refuses database files. Tests use a small made-up game file, written as SQL.
- `local-imports/`: the old exporter files for local development.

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
  `npm run lint` is advisory.
- A changed answer of the backend: check the frontend types and the code that reads it.

Report what was run and what failed. No coverage target: a few tests that would catch a real mistake.

## Old code, until it is replaced

- Do not refactor it in passing. Share links, routes and deep links, start-up order and tooltip timing are fragile there.
- `docs/backend/backend-architecture-and-testing-guidelines.md`, `docs/backend/java-code-style.md` and
  `docs/frontend/frontend-architecture-guidelines.md` still describe it.
- Local start-up imports run only in development profiles and must fail in `prod` and `staging`.

## Other documents

- `docs/active/README.md`: the index of older documents, by task. Do not read them all.
- `docs/dependency-and-ci-maintenance.md`: dependencies, CI and GitHub access.
- `docs/documentation-guidelines.md`: how documents are kept.
- The owner's rules across repositories are in Atelier's
  [owner working rules](https://github.com/AdBergman/Atelier/blob/main/docs/OWNER-WORKING-RULES.md); the data side of the
  rebuild is in [ew-data](https://github.com/AdBergman/ew-data).
