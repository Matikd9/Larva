# Upgrading Groly / Groly aktualisieren

## English

### Updating an existing installation

Keep your existing `/app/data` mount, `DATABASE_URL`, `ORIGIN`, port mapping, admin configuration and VAPID keys. Groly 1.0 still accepts the runtime `ORIGIN` variable. Do not recreate the data volume or reset browser storage. Run only one Groly container per data directory.

Before updating, keep an independent backup of your complete data volume. Stop Groly first when making a filesystem copy, so the database, any WAL/SHM files and uploaded images belong to the same point in time. Automatic local backups do not protect against loss of the disk itself.

On first startup of a new version with an existing database, Groly creates a verified SQLite snapshot and copies `uploads` into:

```text
<directory containing DATABASE_URL>/backups/<timestamp>-<target-version>-<unique-id>/
  groly.db             # uses the original database filename
  uploads/             # absent when there are no uploaded files
  manifest.json        # versions, timestamps, sizes and SHA-256 checksums
```

The SQLite backup API includes committed WAL data. Files and directories are flushed before startup continues. Migrations, seeds, cleanup and ordinary requests wait for the verified snapshot. Normal restarts of the same version do not create another backup. Interrupted initialization reuses its verified original snapshot; a database restored to an older version receives a new snapshot on its next upgrade.

Allow space for the database plus all uploaded images and at least 16 MiB of additional headroom **per retained snapshot**, in addition to ordinary database growth. Backups and incomplete `.partial-*` folders are never automatically deleted. Review and remove old copies yourself only after keeping an independent verified backup.

### If startup is blocked

`GET /api/health` returns 503 while startup is pending or has failed, and 200 only when ready. Startup failures are explained in the container logs. Free sufficient space or correct directory ownership/write permissions, then restart. Do not delete the original database to bypass an error. Do not manually create or edit the hidden `.upgrade-*.json` retry markers.

The image and example Compose file allow ten minutes before health-check failures count. Large upload collections may require a longer health-check startup period in your own deployment configuration. A Docker health-check failure alone does not erase data or recreate the volume.

### Restoring the previous version

1. Stop Groly and any other process using this data directory. Record the exact previous image tag or digest.
2. Keep a separate copy of the **current complete data directory**, including WAL/SHM files, before restoring. A rollback to an older snapshot omits writes made after that snapshot; retain the current copy for recovery.
3. Select one completed backup. Check its manifest, every file size/checksum, and the SQLite `PRAGMA integrity_check`. Do not use a `.partial-*` folder. The automated upgrade test exercises restoration from these exact backup files.
4. Move the current database and its `-wal`/`-shm` companions into your separate safety copy. Copy the selected snapshot database to the path in `DATABASE_URL`. Do not leave stale WAL/SHM files beside the restored database.
5. Move the current `uploads` directory into the safety copy, then copy `uploads` from **the same snapshot** into place. If that snapshot contains no uploads, create an empty uploads directory. Do not merge different snapshot generations.
6. Start the matching previous image with the original volume and environment. Check login, recipes, trackers and uploaded images (and lists, when returning to a version before 1.1.0). Retain the newer data copy and all backups until the recovery is verified.

There is no automatic downgrade or automatic overwrite of user data. Beta users can restore their pre-beta snapshot before returning to the previous stable image.

### Shopping lists removed in 1.1.0

Groly 1.1.0 removes the shopping-list feature. Its migration permanently deletes these tables and all their rows, including lists shared with other users: `lists`, `list_members`, `list_notification_prefs`, `items`, `favorites`, `category_preferences`, `item_history` and `recipe_ingredient_exclusions`. Recipes, meal plans, nutrition, supplements and all tracker logs are kept. The automatic pre-upgrade snapshot described above still contains the shopping lists; to get them back, restore that snapshot together with the previous image. Keep an independent backup before updating if you may want them later.

### Sign-in sessions and unused images in 1.1.0

Sessions are now stored as SHA-256 hashes. Existing sessions are converted once on the first start, so nobody is signed out. Uploaded images that no recipe, meal or favourite references any more are deleted daily once they are older than a day; the automatic pre-upgrade snapshot still contains them.

### Removed data in 1.1.1

Version 1.1.1 drops the never-used `supplements.reminder_time` column (supplement reminders live in their own schedule table) and moves an AI key saved under the old shared field into the key of the selected provider. The automatic pre-upgrade snapshot keeps the previous state.

### Existing meal plans

Issue #17 caused local-midnight dates east of UTC to be stored one day early. New plans now use local calendar dates. Old stored dates are deliberately not shifted in bulk: their original device timezone is unknown. Some affected old entries will appear one day earlier; move them to the intended day. Supplement date bounds, caffeine quick logging and PDF filename dates use local dates too.

### Release verification

In the selected full verification mode, the release workflow uploads an untagged candidate, pulls it by immutable digest and verifies fresh installation, direct upgrades from frozen `latest`, 0.9.10, 0.9.9, 0.9.8-hotfix.2, 1.0.0-beta.5 and 1.0.0-beta.8, restart, backup failures, restore and old-PWA/offline upgrades in Chromium and WebKit. Only the verified digest receives release tags. Manual workflow runs build and verify an image only in the CI runner’s local Docker store; they never push images to a registry. Release runs assign only the exact version tag and its matching `beta` or `latest` channel after verification. There are no extra candidate tags.

`latest` and `beta` stay separate. A real installed iOS PWA must additionally be checked before stable 1.0 is approved; desktop WebKit is not an installed-iPhone test.
