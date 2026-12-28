# Checklist for a release

What `release/server.sh` checks by itself, and what a person still looks at. Keep it aligned with that script. How a release is started is in
[dependency-and-ci-maintenance.md](../dependency-and-ci-maintenance.md).

## When it is urgent

- **The site is broken after a release:** `release/on-server.sh back`. The old site is there again in about half a minute, with every build.
- **The server went down while a command worked:** `release/on-server.sh switch`, without `IMAGE`. See the next section.
- **The script says that the way back did not work:** see "By hand", below.

### After a crash of the server

Docker starts the site that visitors saw last with all checks passed.

1. Which command was at work? `ssh ew-shop readlink ewshop-release/last.log` ends with its name. Look before you run another one.
2. `release/on-server.sh switch`, without `IMAGE`, finishes the way back of whichever command it was. "That was all: a new release would need IMAGE" is
   the good end.
3. Then run the command from step 1 again, if you still want it.

- **In two cases the site stays away until step 2:** after a crash during `restore`, and when the disk was full. With a full disk, make room first.
- A build that somebody saved in the last seconds before the crash can be missing until then.

### By hand

The way back stays written down in `ewshop-release/undo`, and no command does anything new before it has worked. On the server:

1. See why: the end of the newest `ewshop-release/*.private.log`. Mostly it is a full disk (`df -h`) or a Docker that does not answer
   (`docker ps`; `sudo systemctl restart docker`).
2. Repair that, then `release/on-server.sh switch` without `IMAGE`, as after a crash.
3. If it still does not work, let visitors have a site first. When `docker ps -a` shows `ewshop-app-before`, that is the site from before:
   `docker stop ewshop-app; docker start ewshop-app-before`. When it does not, `docker start ewshop-app`, but only if `site/site.sqlite` is there, or the
   new site begins an empty one. Leave the file `undo` where it is.

"The site from before does not answer either" is something else: the way back worked, but that site was broken already. Then `back`, or `restore`
when `site.sqlite` is damaged. The old site needs Neon.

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
- To end a command that hangs, on the server: `kill $(cat ewshop-release/pid)`. It goes back to the site from before.
- `back` and `restore` need the image of the new site. When the script says that it does not know it: `IMAGE=<name> release/on-server.sh back`, with the
  name from the last run of the workflow.

## Once, before the first release

**Some days before, a look at the server that changes nothing.** The practice server cannot show these:

| Look | What it must say |
| --- | --- |
| `readlink -f "$(command -v docker)"` | No `/snap/`. A Docker from snap may not read what the script hands it; then try `echo A=1 \| docker run --rm --env-file /dev/stdin <image> env` |
| `docker info` | No "WARNING: No swap limit support" |
| `docker inspect ewshop-app` | The rule for restarts, the port and the names of the settings are those that `release/server.sh` expects |
| `sudo -n true; command -v python3 setpriv flock timeout` | No question for a password, four paths |
| `df -h /; free -m; swapon --show; date -u` | 5 GB free, 2 GB of swap, the right time |

The folder for the data must be readable for user 10001, with every folder above it: `sudo -u '#10001' ls <folder>`.

**Then:** the file `ewshop-release/settings` in the home folder, as described at the top of `release/server.sh`, and `release/send-game-file.sh <file>`.
The old site does not notice.

**On GitHub:** the environment `production` and the secrets listed in [dependency-and-ci-maintenance.md](../dependency-and-ci-maintenance.md).

**On the day, right before the first `switch`: the branch `live` refuses to release.** A release from there would start the old site without the
builds of the new one. The workflow looks for the sentence below in the file of `live` and does not start without it. This is the first step of the first job:

```yaml
      - name: Refuse
        run: |
          echo "::error::The new site is on the server. A release from live would lose its builds."
          exit 1
```

**Right after that commit, the owner moves the secret `LIGHTSAIL_SSH_KEY`** from the repository into the environment `production`. Until then a workflow
in any pushed branch can read it. GitHub does not show the value again, so have the key at hand first.

A run of `main` that waits for the approval holds up a run of `live`, because only one release works at a time. Cancel one that is not needed.

After `back`, take that commit away again: then `live` is the site that visitors see. To release from there, the key has to be in the repository again.

## What the script checks

Before anything changes, it stops when the game file is missing, less than 2 GB are free, the image cannot be fetched, one saved build is different
after the first copy, or nothing proves that the old site's last builds were copied after its end.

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
- **The old site needs Neon to start.** While Neon is away, `back` and the way back of the first `switch` cannot work. Docker tries again until Neon answers.
- **"There are two old sites":** somebody released from `live` after the switch. Run `IMAGE=<name> release/on-server.sh back`, which copies the new builds
  to Neon. Then give the older container another name, `docker rename ewshop-app-neon ewshop-app-neon-1`, and `switch` again.
- **Never put a backup in place by hand.** Browsers remember the last 50 links of a visitor, and newer builds would be gone.

## Keep to this

- Do not weaken a check to make a release pass without writing down why.
- Add a check only for what would send visitors away. Everything finer belongs into a test.
- A change of `release/` is tried on the practice server first: [release/practice/README.md](../../release/practice/README.md).
