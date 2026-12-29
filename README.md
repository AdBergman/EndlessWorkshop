# Endless Workshop

The companion site for Endless Legend 2 players: units, factions, heroes, technologies, cities, quests and a Codex.
Live at [endlessworkshop.dev](https://endlessworkshop.dev).

> **`main` is being rebuilt** on SQLite, page by page. The live site runs from the branch `live`.

## How it works

One Spring Boot application serves the React pages and their JSON. It needs one SQLite file and no database server: the
game data, an export made by Atelier. It is read once at the start and never changed. It is private and not in this
repository. The site saves nothing of its visitors.

[docs/backend/rebuild-architecture.md](docs/backend/rebuild-architecture.md) explains the backend, and
[AGENTS.md](AGENTS.md) how we work. Until the rebuild is finished, the older pages still use the old database code (H2 on a
developer's machine).

## Run it on your machine

You need JDK 25 or newer and Node 24. No Docker and no database server.

1. Put the game data file at `local-data/game-data.sqlite`, or make a link to it there. The folder may hold private files:
   git refuses `*.sqlite`.
2. Start the backend, on port 8080:
   ```bash
   ./mvnw -q install -DskipTests && ./mvnw -pl app spring-boot:run
   ```
3. Start the frontend, on port 5173:
   ```bash
   cd frontend && npm ci && npm run dev
   ```

| Setting | Default on a developer's machine |
| --- | --- |
| `GAME_DATA_FILE` | `local-data/game-data.sqlite` |

The older pages are filled from `local-imports/` when it exists.

## Test it

```bash
./mvnw -T 4 test
cd frontend && npm test -- --run && npx tsc --noEmit --project tsconfig.json
```

The tests use a real SQLite file with invented contents, so they need neither the private file nor containers.

## Release it

Only by hand, and until the rebuild is finished only from `live`. Pushing never releases. See
[docs/dependency-and-ci-maintenance.md](docs/dependency-and-ci-maintenance.md).
