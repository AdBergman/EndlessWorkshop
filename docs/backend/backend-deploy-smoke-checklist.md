# Checklist for a release

What `release/server.sh` checks by itself, and what a person still looks at. Keep it aligned with that script. How a release is started is in
[dependency-and-ci-maintenance.md](../dependency-and-ci-maintenance.md).

## When it is urgent

- **The site is broken after a release:** `release/on-server.sh back`. The old site is there again in about half a minute.
- **The server went down while a command worked:** `release/on-server.sh switch`, without `IMAGE`. See the next section.
- **The script says that the way back did not work:** see "By hand", below.

### After a crash of the server

Docker starts the site that visitors saw last with all checks passed.

1. Which command was at work? On the server, `readlink ewshop-release/last.log` ends with its name. Look before you run another one.
2. `release/on-server.sh switch`, without `IMAGE`, finishes the way back of whichever command it was. "That was all: a new release would need IMAGE" is
   the good end.
3. Then run the command from step 1 again, if you still want it.

When the disk is full, the site can stay away until step 2. Make room first.

### By hand

The way back stays written down in `ewshop-release/undo`, and no command does anything new before it has worked. On the server:

1. See why: the end of the newest `ewshop-release/*.private.log`. Mostly it is a full disk (`df -h`) or a Docker that does not answer
   (`docker ps`; `sudo systemctl restart docker`).
2. Repair that, then `release/on-server.sh switch` without `IMAGE`, as after a crash.
3. If it still does not work, let visitors have a site first. When `docker ps -a` shows `ewshop-app-before`, that is the site from before:
   `docker stop ewshop-app; docker start ewshop-app-before`. When it does not, `docker start ewshop-app`. Leave the file `undo` where it is.

"The site from before does not answer either" is something else: the way back worked, but that site was broken already. Then `back`. The old
site needs Neon.

## The commands

Each is `release/on-server.sh <command>`, run on a computer that reaches the server with ssh. The script says under which name.

| Command | What it does | Run a second time |
| --- | --- | --- |
| `switch` | Puts `$IMAGE` in the place of the running site. The workflow runs it | Starts the same image again, with the checks. The site is away for one start |
| `back` | Puts the old site with its Neon database back | Says that the old site runs already |
| `game <file>` | Lets the site read another file of `game/`. `release/send-game-file.sh` sends a new one and runs it | Says that the site reads this file already |

- One command works at a time. A second one says so and does nothing.
- A line that is cut ends nothing. The command goes on, and `ewshop-release/last.log` on the server has what it said.
- To end a command that hangs, on the server: `kill $(cat ewshop-release/pid)`. It goes back to the site from before.

## Once, before the first release

**Some days before, a look at the server that changes nothing.** The practice server cannot show these:

| Look | What it must say |
| --- | --- |
| `readlink -f "$(command -v docker)"` | No `/snap/`. A Docker from snap sees only a part of the folders of the server |
| `docker info` | No "WARNING: No swap limit support" |
| `docker inspect ewshop-app` | The rule for restarts, the port and the names of the settings are those that `release/server.sh` expects |
| `sudo -n true; command -v flock timeout` | No question for a password, two paths |
| `df -h /; free -m; swapon --show; date -u` | 5 GB free, 2 GB of swap, the right time |

The folder for the data must be readable for user 10001, with every folder above it. When the game file is there (`sudo -u` refuses a user who is not in
the system): `sudo setpriv --reuid=10001 --regid=10001 --clear-groups head -c 15 <folder>/game/current.sqlite` says `SQLite format 3`.

**Then:** the file `ewshop-release/settings` in the home folder, as described at the top of `release/server.sh`, and `release/send-game-file.sh <file>`.
The old site does not notice.

**On GitHub:** the environment `production` and the secrets listed in [dependency-and-ci-maintenance.md](../dependency-and-ci-maintenance.md). They have
been there since 2026-12-29.

**On the day, right before the first `switch`: the branch `live` refuses to release.** A release from there would put the old site in the
place of the new one. The workflow looks for the sentence below in the file of `live` and does not start without it. This is the first step of the
first job:

```yaml
      - name: Refuse
        run: |
          echo "::error::The new site is on the server. A release from live would put the old one in its place."
          exit 1
```

**The commit does not reach the runs from before it.** GitHub offers "Re-run" for 30 days, with the workflow of that time: the release of 2026-12-27 can
be started again until 2027-01-26, and it would put the old site back and delete the new container. Nobody presses it. If it has happened, see "There are
two old sites" below.

After `back`, take the commit on `live` away again: then `live` is the site that visitors see, and urgent fixes come from there.

## What the script checks

Before anything changes, it stops when the game file is missing, less than 2 GB are free, the image cannot be fetched, or there are two old sites.

After the start of the new site, one fault brings the site from before back:

| | |
| --- | --- |
| Start | `/actuator/health` is 200 within 180 s, and the container has not started twice |
| Answers and pages | Ten answers of `/api/game`, every page of the menu, the sitemap, one faction, one address of the old encyclopedia that leads on (301), two that must be 404, no API documentation. The exact list is `check_pages` |
| Caching | Browsers ask again for a page every time |

Then it only reports: the game version, how much of the game data could not be read (above 0 is a warning of the run), the free disk space.

## What a person looks at

**In the log of the run:** the time the site was away; no warning.

**In a browser, on a computer and on a phone:** the start page and each page of the menu; an old link to a saved plan (`/tech?share=<id>`), which
opens the technologies and says that saved plans are gone; five old addresses from a search engine, each of which leads on; the sitemap at the public address, because
the script does not see the proxy.

**After 10, 30 and 60 minutes:** the site has not started again, and its memory is below 600 MB. On the server:
`docker inspect -f '{{.RestartCount}}' ewshop-app; docker stats --no-stream ewshop-app`.

## When something is wrong

- **Go back** when the site does not stay up or when most pages fail: `release/on-server.sh back`. Everything else is
  corrected on `main` and released.
- **The old site needs Neon to start.** While Neon is away, `back` and the way back of the first `switch` cannot work. Docker tries again until Neon answers.
- **"There are two old sites":** somebody released from `live` after the switch. Give the older container another name,
  `docker rename ewshop-app-neon ewshop-app-neon-1`, and `switch` again.

## Keep to this

- Do not weaken a check to make a release pass without writing down why.
- Add a check only for what would send visitors away. Everything finer belongs into a test.
- A change of `release/` is tried on the practice server first: [release/practice/README.md](../../release/practice/README.md).
