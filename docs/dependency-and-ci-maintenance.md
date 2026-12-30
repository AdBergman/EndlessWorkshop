# Dependencies, CI and releases

EWShop is a hobby project with one maintainer. The aim is to stay current without ceremony, and without trusting package registries blindly.

## Updating dependencies

- Dependabot proposes: Maven and npm every week, Actions and Docker every month (`.github/dependabot.yml`). A proposal is a suggestion. Nothing is
  merged by itself.
- Small batches. Maven, npm for the site, npm for development, Docker and GitHub Actions stay apart. React, React DOM and their types go together. Security
  fixes of npm go apart from routine updates. A major version goes alone, unless another one needs it.
- Major versions, build plugins, Docker base images and Actions are the risky ones.
- Wait before a new version: npm 3 days for a patch, 7 for a minor, 21 for a major version; Maven 30 days for a major one. A security update
  need not wait, but still needs the tests and a look at the change.
- **A young package can come in through an old one**, so look at the versions in the lock file too.
  `npm install --before=<date> <package>@<version>` keeps the packages it brings to that date.
- `frontend/.npmrc` makes npm refuse what is younger than 7 days. A security fix that cannot wait: `npm install --min-release-age-exclude=<package> <package>@<version>`.
- Where several proposals overlap, start from today's `main` and apply only the packages meant. Never copy the whole lock file of an older one.
- No paid tools, no pinning of Actions to a commit and no further scanners, unless the owner asks for them.
- Do not hide an incompatibility with a stub or a skipped test. Do not ignore a dependency for good, and do not dismiss an alert: fix it.

What belongs together today:

- **Vitest, jsdom and jest-dom.** jest-dom 8 is for Vitest 5, and jsdom 31 needs Node 24.15 or newer.
- **springdoc and Spring Boot.** springdoc 3.3 is made for Spring Boot 4.2.
- **Maven stays at 3.9.16.** With 3.10.3 the tests, the build and the image work, but Qodana stops with "Cannot configure project to run inspections".
  Try again with a newer analyser: start the workflow "Qodana" by hand on a branch.

### Before a proposal is merged

- Security, patch, minor or major? For npm, are there new packages in `package-lock.json`? For Maven, new plugins or repositories? For an Action, other
  permissions or another owner? For Docker, what do the release notes say?
- The tests are green on the combined result, not only on each proposal.
- Not when the change runs something new during the build that nobody can explain.

## What has to pass

CI runs on every push that changes more than Markdown, on every branch:

- `./mvnw -B -T 4 test`, and a look that no database file is committed
- in `frontend/`: `npx tsc --noEmit --project tsconfig.json`, `npm run lint` (only errors stop it), `npm test -- --run`, `npm run build`, and
  `npm run sizes`, which says how much script a page loads
- `shellcheck` for the scripts of a release

The Docker image is built when something changes on `main` or `live` that can break it. Before a change to the JDK, Spring Boot, a build plugin or a base
image is merged, build it yourself: `docker build -t ewshop-ci:local .`. Qodana looks at `main` and at pull requests.

Qodana's findings stand on GitHub under Security, Code scanning. What we have looked at and keep is in `.qodana/baseline.sarif.json`; anything else is
new. A new finding makes the check of a pull request red. On `main` it only stands in the summary of the run and in code scanning, so look there
before a release: the check is red only when Qodana itself cannot run.

Repair a new finding, or take it into the baseline: start the workflow "Qodana" by hand on the branch, and within a day
`rm .qodana/baseline.sarif.json && gh run download <run> --name baseline --dir .qodana`.

## Versions

- **Node 24 LTS.** `.nvmrc` has the exact version for this computer and for CI. The `Dockerfile` names the same one: change both together.
- **JDK 25.** It stands in `pom.xml` (`java.version`), in the workflows, in both images of the `Dockerfile` and in the README. Change all together.

## Settings on GitHub

They are not in the repository. Whoever sets something by hand writes it down here.

- Dependabot alerts and security updates are on.
- The release needs these secrets: `DOCKER_USERNAME`, `DOCKER_PASSWORD`, `LIGHTSAIL_SSH_KEY`, `LIGHTSAIL_ADDRESS`, `LIGHTSAIL_USER`,
  `LIGHTSAIL_HOST_KEY` (one line of the server's public host key: type and key), `SERVICE_INSTANCE_ID`, `OTLP_METRICS_URL`, `OTLP_AUTH_HEADER`.
  The branch `live` also needs the five `NEON_*` secrets and `ADMIN_TOKEN`. `DB_CHANNEL_BINDING` is read by nobody.
- The three with the address, the user and the host key of the server belong to the GitHub environment `production`, which only `main` may use. Nobody
  has to approve a run there: the owner says the word, and an agent starts the run.
- No workflow gets more rights to write than it needs.

## New game data

All game data is one file on the server, which the site reads when it starts. A new one needs no release and no upload to the site:
`release/send-game-file.sh <game-data.sqlite>` opens it here first, sends it, and lets the site start with it. If the site cannot work with it, the
file from before is used again.

Until the new site is released, the live one gets its data by the import of the old code. How that goes stands on this page under the tag `old-world`.

## Releasing to production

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

## Codex sessions

- A Codex session works on a branch of its own, `codex/*`, made from the newest `main`, and opens a pull request. Afterwards the branch is deleted. For
  everybody else [AGENTS.md](../AGENTS.md) holds.
- It pushes and opens the pull request with the account of the computer, not with a token of the session:
  ```bash
  env -u GH_TOKEN -u GITHUB_TOKEN git push origin HEAD
  env -u GH_TOKEN -u GITHUB_TOKEN gh pr create --repo AdBergman/EndlessWorkshop --base main --head <branch>
  ```
- A "403 Resource not accessible by integration" comes from the GitHub app of Codex and says nothing about this way. When this way fails too,
  `scripts/github-auth-diagnostic.sh` says why, without showing a secret.
