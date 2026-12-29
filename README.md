# Endless Workshop

A companion site for players of the strategy game Endless Legend 2: factions, units, heroes, technologies, cities, quests and a Codex, to look up,
compare and filter. Live at [endlessworkshop.dev](https://endlessworkshop.dev). It is made by a fan and independent of the makers of the game.

## How it is built

- **Backend:** Java 25 and Spring Boot, four Maven modules: `core`, `gamefile`, `api` and `app`.
- **Frontend:** React 19 and TypeScript with Vite, one folder for each page.
- **Data:** one SQLite file with the data of the game. It is read once at the start and never changed. There is no database server.
- **Visitors:** the site saves nothing of them. What a reader keeps stays in the browser.
- **On the server:** one Docker container that serves the pages and their JSON.

The branch `main` has the new site, version 2.0. Until it is released, the live site runs from the branch `live`.

## Run it on your machine

You need JDK 25 or newer and Node 24.15 or newer (24, the exact version is in `.nvmrc`). No Docker. Every command starts in the root of the repository.

**The game data is private** and not in this repository. If you have the file, put it at `local-data/game-data.sqlite`, or a link to it. Git refuses
`*.sqlite`. Without it the backend does not start, but the tests and the build work, and you can make a small file with an invented game (this needs `sqlite3`):

```bash
mkdir -p local-data
(cd gamefile/src/test/resources/game-data && cat schema.sql [a-rt-z]*.sql) | sqlite3 local-data/invented.sqlite
```

Start the backend, on port 8080, with the real file or with the invented one:

```bash
./mvnw spring-boot:run
GAME_DATA_FILE=local-data/invented.sqlite ./mvnw spring-boot:run
```

Start the frontend beside it. It opens the site at <http://localhost:5173>:

```bash
cd frontend && npm ci && npm start
```

In IntelliJ, start `ewshop.Application` with the profile `dev` and the root of the repository as working directory.

## Test it

```bash
./mvnw -T 4 test
cd frontend && npm test -- --run && npx tsc --noEmit --project tsconfig.json && npm run build && npm run sizes
```

The tests use a real SQLite file with invented contents. A few also check the real file and are skipped where it is missing.

## Release it

Only by hand, on the owner's word. Pushing never releases. See [dependencies, CI and releases](docs/dependency-and-ci-maintenance.md#releasing-to-production).

## Where the documents are

Start with [AGENTS.md](AGENTS.md), the rules for working here. Then read only what the task needs.

| Task | Read |
| --- | --- |
| Backend, or the data of a page | [Architecture](docs/backend/architecture.md) and [Java style](docs/backend/java-code-style.md) |
| A page | [Architecture of the frontend](docs/frontend/architecture.md), and [DESIGN.md](DESIGN.md) for all that a visitor sees |
| Addresses, old links, titles and descriptions | [Public route contract](docs/frontend/public-route-contract.md) |
| A release | [Checklist for a release](docs/backend/backend-deploy-smoke-checklist.md) and [the practice server](release/practice/README.md) |
| Dependencies, CI, GitHub | [Dependencies, CI and releases](docs/dependency-and-ci-maintenance.md) |
| Documents | [Documentation guidelines](docs/documentation-guidelines.md) |

`prototypes/codex-lab` is a design study from before the new design. Nothing uses it.
