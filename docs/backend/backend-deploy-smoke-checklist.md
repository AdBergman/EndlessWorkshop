# Checklist for a release

What `release/server.sh` checks by itself, and what a person still looks at. Keep it aligned with that script. How a release is started is in
[dependency-and-ci-maintenance.md](../dependency-and-ci-maintenance.md).

## The commands

Each is `release/on-server.sh <command>`, run on a computer whose `ssh ew-shop` reaches the server.

| Command | What it does | Run a second time |
| --- | --- | --- |
| `switch` | Puts `$IMAGE` in the place of the running site. The workflow runs it | Starts the same image again, with the checks. The site is away for one start |
| `back` | Puts the old site with its Neon database back and copies the new builds there | Only the copy runs again. It adds what is missing |
| `game <file>` | Lets the site read another file of `game/`. `release/send-game-file.sh` sends a new one and runs it | Says that the site reads this file already |
| `restore <backup>` | Puts a backup from `site/backups/` in the place of `site.sqlite`, then adds every build that only the replaced file has | The same again, with the file that runs now as the replaced one |

- One command works at a time. A second one says so and does nothing.
- A line that is cut ends nothing. The command goes on, and `ewshop-release/last.log` on the server has what it said.
- When the server itself goes down in the middle, the site may stay away. The next command, whichever it is, first goes back to the site from before.

## Once, before the first release

On the server: the file `ewshop-release/settings` in the home folder, as described at the top of `release/server.sh`; python3; enough free disk
(5 GB). Then `release/send-game-file.sh <file>`: the old site does not notice.

On GitHub: the secrets listed in [dependency-and-ci-maintenance.md](../dependency-and-ci-maintenance.md).

## What the script checks

Before anything changes, it stops when the game file is missing, the image cannot be fetched, or one saved build is different after the first copy.

After the start of the new site, one fault brings the site from before back:

| | |
| --- | --- |
| Start | `/actuator/health` is 200 within 180 s, and the container has not started twice |
| Answers and pages | Ten answers of `/api/game`, every page of the menu, the sitemap, one page of the encyclopedia, one that leads on (301), three addresses that must be 404, no API documentation. The exact list is `check_pages` |
| Caching | Browsers ask again for a page every time |
| A new build | Can be saved and opened |
| Every saved build | Opens, with the name, the faction and the technologies in the order in which they were saved |

Then it only reports: the game version, how much of the game data could not be read (above 0 is a warning of the run), the newest nightly
backup, the free disk space.

## What a person looks at

**In the log of the run:** the number of builds is what you expect; "0 steps not found" or not many more than last time; the time the site was
away; no warning. A backup of last night exists. The links of builds with something to look at are in the newest `.private.log` on the server.

**In a browser, on a computer and on a phone:** the start page and each page of the menu; one build link from before the release; save a build and
open its link; five old addresses from a search engine; the sitemap at the public address, because the script does not see the proxy.

**After 10, 30 and 60 minutes:** the site has not started again, and its memory is below 600 MB. **The next day:** the nightly backup is there and has all builds.

**Once a week:** the date of the newest nightly backup, and whether the site's log warns that there were more builds before.

## When something is wrong

- **Go back** when builds are lost or do not open, when the site does not stay up, or when most pages fail: `release/on-server.sh back`. Everything else
  is corrected on `main` and released.
- **`site.sqlite` is damaged or builds are missing:** `restore` with the newest good backup; the number of builds is in its name. The replaced file is
  always kept as `site/bad-<time>/`.
- **The replaced file cannot be read:** `restore` says so and the site runs with the backup alone. Then, on a copy of that file, `sqlite3 .recover`
  makes a new file. Look at builds without all their steps first, then add the rest with `CopyBuilds`, whose class says how to start it.
- **Never put a backup in place by hand.** Browsers remember the last 50 links of a visitor, and newer builds would be gone.

## Keep to this

- Do not weaken a check to make a release pass without writing down why.
- Add a check only for what would send visitors away. Everything finer belongs into a test.
- A change of `release/` is tried on the practice server first: [release/practice/README.md](../../release/practice/README.md).
