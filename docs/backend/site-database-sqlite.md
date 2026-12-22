# Site Database (site.sqlite)

Status: active backend runtime and operations guidance.
Date: 2026-12-22

The site's own data (saved builds, import history and the imported game data)
lives in one SQLite file on the site server, in place of Neon Postgres. This is
step A of the site rebuild planned in the private ew-data repository. Step B,
reading Atelier's game-data file, is separate work.

## Where Things Are

| What | Where |
| --- | --- |
| Database on the server | `/var/lib/ewshop/data/site.sqlite`, mounted at `/data` in the container |
| Path setting | `EWSHOP_SITE_DB_PATH` (default `/data/site.sqlite`), prod and staging profiles |
| Schema | `infrastructure/src/main/resources/db/sqlite/` (Flyway, `V1__site_schema.sql`) |
| One-time copy from Postgres | `ewshop.app.sitedb.PostgresToSqliteCopy` |
| Nightly backup script | `scripts/backup-site-sqlite.sh` |
| Backups on the server | `/var/lib/ewshop/backups/site-<UTC time>.sqlite`, newest 7 kept |

The deploy refuses to swap containers when `site.sqlite` is missing or empty, so
an empty database never goes live; the running container is left untouched.

The dev profile still uses in-memory H2 with the Postgres-style migrations under
`db/migration/`. Until dev moves to SQLite, a schema change needs a migration in
both places; `PostgresToSqliteCopyTest` fails when the two schemas drift apart.

## Cutover From Neon (Owner, Once)

1. Merge the PR. The deploy builds and pushes the image, then stops at the
   database check with "site.sqlite is missing". The site keeps running on Neon.
2. On the server, write the Neon connection (the values behind the `NEON_DB_*`
   secrets, from the Neon console) to a private file, run the copy with the new
   image, and delete the file:

   ```sh
   umask 077
   cat > /tmp/ewshop-copy.env <<'EOF'
   EWSHOP_COPY_SOURCE_URL=jdbc:postgresql://<host>:<port>/<database>?sslmode=require&channelBinding=require
   EWSHOP_COPY_SOURCE_USER=<user>
   EWSHOP_COPY_SOURCE_PASSWORD=<password>
   EOF
   sudo mkdir -p /var/lib/ewshop/data
   docker run --rm --env-file /tmp/ewshop-copy.env -v /var/lib/ewshop/data:/data \
     --entrypoint java calmbreakfast/ew-shop:latest -cp app.jar \
     -Dloader.main=ewshop.app.sitedb.PostgresToSqliteCopy \
     org.springframework.boot.loader.launch.PropertiesLauncher /data/site.sqlite
   rm /tmp/ewshop-copy.env
   ```

   The copy only reads Neon. It prints the rows copied per table and anything it
   left out; it stops without creating `site.sqlite` if a row count, the foreign
   key check or the integrity check fails. Saved builds made between this copy
   and step 3 stay in Neon only; stop `ewshop-app` first to rule that out, at the
   cost of downtime until step 3 finishes.
3. In GitHub Actions, re-run the failed deploy run. It starts the new container
   on `site.sqlite` and runs the usual smoke checks, including a saved-build
   round trip.
4. Check: open an old share link (`/tech?share=<uuid>`) and `/api/data-freshness`,
   and look at the copy's "Left out" list.
5. Roll back if needed. A failed smoke check restores the old Neon container by
   itself. Later, revert the merge commit; the deploy then runs the Neon version
   again. Builds saved on SQLite in the meantime are not in Neon. Keep the Neon
   project until the site has run well on SQLite for a while.

## Backups (Owner, Once)

The script makes a consistent copy with `sqlite3 .backup` while the site runs,
checks it and keeps the newest 7 (`EWSHOP_BACKUP_KEEP`). It needs the `sqlite3`
command-line tool on the server:

```sh
sudo apt-get install -y sqlite3
# copy scripts/backup-site-sqlite.sh to the server first, for example with scp
sudo install -m 755 backup-site-sqlite.sh /usr/local/bin/ewshop-backup-site-sqlite
echo '30 3 * * * root /usr/local/bin/ewshop-backup-site-sqlite >> /var/log/ewshop-site-backup.log 2>&1' \
  | sudo tee /etc/cron.d/ewshop-site-backup
sudo /usr/local/bin/ewshop-backup-site-sqlite
```

Lightsail snapshots: turn on automatic daily snapshots for the instance in the
Lightsail console (Instance, Snapshots, Automatic snapshots). A snapshot holds
the whole disk, the nightly backup files included. A database caught mid-write
in a snapshot may need its newest backup file instead.

A copy of a backup on the owner's PC is optional. Backups hold users' saved
builds: never commit them or put them anywhere public.

## Restore A Backup

```sh
docker stop ewshop-app
sudo cp /var/lib/ewshop/backups/site-<stamp>.sqlite /var/lib/ewshop/data/site.sqlite
sudo rm -f /var/lib/ewshop/data/site.sqlite-wal /var/lib/ewshop/data/site.sqlite-shm
docker start ewshop-app
```
