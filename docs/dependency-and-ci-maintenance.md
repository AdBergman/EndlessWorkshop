# Dependency And CI Maintenance

Status: active solo-maintainer guidance.

EWShop is a public hobby project. The goal is to stay current without turning
dependency updates into enterprise ceremony or blindly trusting package
registries.

## Project Policy

Since 2026-12-27 the rebuild goes to `main` without a PR, after its tests and a review. The rules for branches and PRs below are for
Codex sessions.

- Codex implementation work uses a dedicated `codex/*` task branch and a PR into
  `main` for review; after merge/closeout, the task branch should be deleted.
- Before implementation edits, Codex should either confirm it is continuing the
  same coherent task/PR branch or checkout `main`, refresh it from the remote
  when network access is available, and create a fresh `codex/*` task branch
  from that refreshed `main`.
- Task size, perceived risk level, solo-maintainer status, and lack of detected
  concurrent agents are not reasons for Codex to work directly on `main`.
- Direct `main` work remains acceptable for the human maintainer when
  explicitly appropriate.
- This is a lightweight hobby-project workflow, not GitFlow: short-lived task
  branches, PR review, then branch cleanup.
- Long interactive Codex sessions may keep one task branch/PR for continuous
  related work; separate tasks or new sessions should start fresh from refreshed
  `main` unless the user explicitly says they continue an existing branch/PR.
- Use branch/PR workflows for dependency updates, migrations,
  deploy/runtime changes, and large refactors.
- Dependabot PRs are suggestions, not auto-approved changes.
- Do not auto-merge dependency PRs.
- Prefer patch and minor updates in small batches.
- Treat major updates, build plugins, Docker base images, and GitHub Actions as
  higher-risk changes.
- Wait a few days before merging non-security npm updates unless there is a
  strong reason to move immediately.
- Security updates can move faster, but still need tests and a quick diff review.

## Batching And Integration

Group compatible updates by what can be reviewed, tested, and rolled back
together. Keep Maven, npm runtime, npm development tooling, Docker/runtime
alignment, and GitHub Actions in separate batches. React, React DOM, and their
types belong in one family even though their manifest dependency types differ.
Group npm patch/minor security fixes separately from routine version updates;
major migrations remain individual proposals unless an upstream compatibility
requirement makes a paired migration necessary.

Keep the existing weekly Maven/npm and monthly Actions/Docker schedules. Normal
npm releases wait three days for patches, seven for minors, and 21 for majors;
Maven majors wait 30 days. Security updates bypass Dependabot's version-update
cooldown, but still require the relevant gates. A manual update must also check
the resolved lockfile versions: a mature requested version can otherwise resolve
to a release published today. See the [Dependabot options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference).

### Current Dependency Follow-Up

On 29 December 2026 the waiting updates went in together, one commit for each group: Qodana 2026.3, Node 24.24.0, Vite 8.4.5,
Vitest 5.1.2 with jsdom 31.0.1 and jest-dom 8.0.0, React 19.3.1, React Router 7.18.8, Recharts 3.11.3, Zustand 5.1.0, and
Spring Boot 4.2.1 with springdoc 3.3.0. Apart from Maven, they replace #86, #105, #110, #112, #113, #122, #123 and #124.

- **Vitest, jsdom and jest-dom go together.** jest-dom 8 is for Vitest 5, and jsdom 31 needs Node 24.15 or newer. Do not hide an
  incompatibility with test stubs or skipped assertions.
- **springdoc goes with the line of Spring Boot**: 3.3 is made for 4.2.
- **Maven stays at 3.9.16.** With 3.10.3 the tests, the build and the image work, but Qodana stops with "Cannot configure project to
  run inspections", with its analyser 2026.1 and with 2026.3. That is why #105 was red. Try again with a newer analyser: start the
  workflow "Qodana" by hand on a branch.
- **A young package can come in through an old one.** `npm install --before=<date> <package>@<version>` keeps the packages it
  brings to that date. Vite 8.4.6 waited because of its Rolldown.

When integrating overlapping dependency PRs, resolve from current main and apply
only the named, reviewed package changes. Preserve preceding security fixes and
mature lock versions; do not copy an older PR's entire lockfile. Rerun tests,
typecheck, build, lint, and audit on the actual combined result. Release each
runtime batch and wait for its deploy smoke checks before merging the next.

Framer Motion, Recharts and Zustand left with the old site, so [#103](https://github.com/AdBergman/EndlessWorkshop/pull/103) (Framer Motion 14) has
nothing to update any more. Do not permanently ignore a dependency or suppress security alerts.
The superseded bot proposals should stay closed; each has a replacement PR or
this explicit deferral. Keep automatic merging disabled.

## Manual GitHub Setup

These settings are not fully represented by files in the repository:

- Enable Dependabot alerts.
- Enable Dependabot security updates.
- Keep deploy secrets available only to the manual deploy workflow.
- The release needs these secrets: `DOCKER_USERNAME`, `DOCKER_PASSWORD`, `LIGHTSAIL_SSH_KEY`, `LIGHTSAIL_ADDRESS`, `LIGHTSAIL_USER`,
  `LIGHTSAIL_HOST_KEY` (one line of the server's public host key: type and key), `SERVICE_INSTANCE_ID`, `OTLP_METRICS_URL`, `OTLP_AUTH_HEADER`.
  The branch `live` also needs the five `NEON_*` secrets and `ADMIN_TOKEN`. `DB_CHANNEL_BINDING` is read by nobody.
- The three with the address, the user and the host key of the server belong to the GitHub environment `production`, which only `main` may use. Nobody
  has to approve a run there: the owner says the word, and an agent starts the run.
- Do not grant broad repository write permissions to workflows unless a workflow
  explicitly needs them.

Dependabot alerts and automatic security-update PRs were enabled on 1 October
2026. Keep both enabled. The 23 prior default-branch alerts were resolved by
#80; GitHub reports zero open alerts as of 29 December 2026. Let fixes resolve
alerts rather than dismissing them manually.

## New Game Data

All game data is one file on the server, which the site reads when it starts. A new one needs no release and no upload to the site:
`release/send-game-file.sh <game-data.sqlite>` opens it here first, sends it, and lets the site start with it. If the site cannot work with it, the
file from before is used again.

Until the new site is released, the live one gets its data by the import of the old code. How that goes stands on this page under the tag `old-world`.

## Codex GitHub Auth

EWShop Codex sessions can see three distinct GitHub execution paths:

- Git fetch/push uses the repository remote. The canonical EWShop remote is SSH,
  `git@github.com:AdBergman/EndlessWorkshop.git`, backed by the host SSH
  agent/keychain.
- Local `gh` uses the host GitHub CLI account/keyring. For EWShop handoff, run
  it with `GH_TOKEN` and `GITHUB_TOKEN` unset so stale or under-scoped
  environment tokens cannot override the keyring account.
- The GitHub connector uses a separate Codex GitHub App installation. Connector
  reads are useful for PR/repo inspection, but connector `403 Resource not
  accessible by integration` errors are app-permission failures and do not prove
  the host `gh` account or SSH Git path is unavailable.

Canonical push/PR handoff path:

```bash
env -u GH_TOKEN -u GITHUB_TOKEN git push origin HEAD
env -u GH_TOKEN -u GITHUB_TOKEN gh pr create --repo AdBergman/EndlessWorkshop --base main --head <branch>
```

Do not report PR creation blocked after a sandbox network failure or GitHub
connector 403 until the canonical host-authenticated `git`/`gh` path has also
failed. Use `scripts/github-auth-diagnostic.sh` for non-secret diagnostics; it
reports token presence only, never credential values.

## Dependabot Review Checklist

For each dependency PR:

- Read the PR title and ecosystem: Maven, npm, GitHub Actions, or Docker.
- Check whether it is security, patch/minor, or major.
- For npm, skim `package-lock.json` for surprising new packages.
- For Maven, look for new plugins, repositories, or large transitive changes.
- For GitHub Actions, check whether permissions or action ownership changed.
- For Docker, check runtime/build image release notes when the base image changes.
- Run or rely on CI before merging.
- Do not merge if tests fail, if the diff adds unexplained build-time execution,
  or if the update is unrelated to the current risk being fixed.

## Expected Gates

Backend and frontend CI should pass before dependency changes are merged:

- `./mvnw -B test`
- `frontend npm test -- --run`
- `frontend npx tsc --noEmit --project tsconfig.json`
- `frontend npm run build`
- `frontend npm run sizes`, after the build: how much script a page loads. Its limits stand in `frontend/scripts/checkSizes.mjs`
- Docker build for runtime-affecting changes

CI also runs on every push to `main`, so the merged result is tested.

## Releasing To Production

Merging to `main` does not deploy. A release is a separate, manual step on the
owner's word; agents start one only when explicitly asked.

Until the new site is released, the live site is the branch `live`, with its own
copy of the workflow: `gh workflow run deploy.yml --ref live`.

For `main`:

1. Check that CI is green on the commit to release, and go through
   [the checklist](backend/backend-deploy-smoke-checklist.md).
2. `gh workflow run deploy.yml --ref main -f go=<today in UTC, 2026-12-31>`.
   Without the day of the owner's word it refuses before anything is built.
3. Wait for the run to finish. It repeats the tests, builds and pushes the image
   and runs `release/server.sh switch` on the server, which checks the new site
   and goes back by itself when something is wrong.

What holds a release back, in this order:

- Nothing starts it by itself, no push and no merge.
- The day in `go` must be today, and the branch must be `main`. Both jobs ask.
- The branch `live` must refuse to release, see the checklist. As long as it does not, a run of `main` stops before the tests.
- The tests of both halves.
- GitHub gives the address of the server only to runs of `main`.
- On the server `server.sh` stops without the settings, the game file or 2 GB of room, and goes back when a check of the new site fails.

None of these knows whether the owner said the word. The check for `jdbc:postgresql` holds nothing back since 2026-12-29, when the old database left the
program; it stays so that it cannot come back unseen.

A release ships everything on `main` at that moment, not one selected change. To
see what is live, check the commit of the latest successful run. To undo a later
release, revert the change on `main` and release again. The way back to the old
site is `release/on-server.sh back`.

After a release the five newest images stay on the server, and every image that
a container still has.

## Runtime Version Policy

- Frontend tooling stays on Node 24 LTS. `.nvmrc` defines the exact local and
  GitHub Actions version; use `nvm install` / `nvm use` from the repository root.
- Keep the Docker frontend build image aligned with `.nvmrc` when accepting a
  Node update. A Docker-only bot update needs this companion change.
- Backend Java is JDK 25.
- Keep the root Maven `<java.version>`, GitHub Actions Java setup, Docker
  build/runtime images, README, and backend architecture guidance aligned to
  JDK 25.
- Treat changes to the backend JDK, Spring Boot major/minor line, Maven build
  plugins, Docker base images, or deploy smoke as runtime-affecting changes.
- For runtime-affecting changes, run the strongest reasonable Maven gate and a
  Docker build before merging. If local tooling cannot supply the target JDK,
  say so explicitly and rely on CI only as a conscious choice.

## AI Guidance

When an AI agent handles dependency or CI changes:

- Keep changes grouped by ecosystem or by one migration goal.
- Do not add paid tooling, strict SHA pinning, SBOM generation, or broad scanners
  unless explicitly requested.
- Do not turn branch/PR-based Codex implementation into heavyweight process
  bureaucracy for small local changes.
- Document any manual maintainer action in this file.
- Link back to this file instead of duplicating these rules in `AGENTS.md`.
