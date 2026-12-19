# AquaNova database migration and verification

## Safety status

The current MySQL database was inspected using read-only metadata and aggregate
queries. No database rows, photographs, or schema were changed. The migration
in [DATABASE_MIGRATION.sql](./DATABASE_MIGRATION.sql) has **not** been executed.
The SQL script is additive and idempotent, but MySQL DDL may implicitly commit.
Do not run it until you have a verified backup and have explicitly approved the
maintenance operation.

The inspected database contained 13 users, 7 water issues, 8 media records,
4 work orders, 4 issue events, and 0 feedback records. All 8 media files were
present in the configured legacy upload directory; each matched its stored
size and SHA-256 hash. The existing feedback-pair and work-order uniqueness
preflight checks found no conflicts. These were aggregate checks only; no
account credentials, report bodies, or photo bytes were printed.

## Planned schema changes

1. `issue_media_content`: one metadata-linked `LONGBLOB` row per image. New
   uploads store their bytes in MySQL; metadata list responses do not load or
   expose the blob. Legacy file paths remain untouched.
2. `duplicate_detection_results`: per-source/candidate distance, GPS, address,
   optional image and combined scores, category match, candidate decision, and
   comparison timestamp.
3. `water_issues.priority_calculated_at`: timestamp for the last material
   automatic priority calculation. Existing score components remain unchanged.
4. `issue_events`: nullable previous/new status and work-order association for
   status, assignment, photo, repair, verification, report, and feedback events.
5. `work_orders`: GPS accuracy and verification timestamp; explicit coordinator
   decision, comment, timestamp, and user association.
6. `work_orders.repair_notes`: widen from `VARCHAR(255)` to `VARCHAR(1000)` so
   valid repair notes are not truncated.
7. Unique indexes on `(feedback.issue_id, feedback.user_id)` and
   `work_orders.issue_id`, matching current service rules. The read-only audit
   found no existing conflicts; the script does not delete or merge rows if a
   conflict appears before approval.

No existing table is dropped or recreated. No user, issue, media, event,
work-order, or feedback row is intentionally updated or deleted by the SQL
migration. Existing media files are copied into MySQL only by the separately
opt-in legacy import runner after the SQL schema has been applied; source files
are retained.

## Required backup before approval

Use a MySQL client installation that provides `mysqldump` and `mysql`. Run from
the project root in PowerShell, with the database username set in the
environment. `-p` prompts for the database password and avoids putting it in
shell history or a process argument:

```powershell
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupRoot = Join-Path $env:USERPROFILE 'AquaNova-backups'
New-Item -ItemType Directory -Force $backupRoot | Out-Null
mysqldump --single-transaction --routines --triggers --events `
  --databases aquanova --user=$env:AQUANOVA_DB_USERNAME -p `
  > (Join-Path $backupRoot "aquanova-$stamp.sql")
if ($LASTEXITCODE -ne 0) { throw 'MySQL backup failed' }
Get-FileHash (Join-Path $backupRoot "aquanova-$stamp.sql") -Algorithm SHA256
Compress-Archive -Path .\uploads `
  -DestinationPath (Join-Path $backupRoot "uploads-$stamp.zip")
Get-FileHash (Join-Path $backupRoot "uploads-$stamp.zip") -Algorithm SHA256
```

Back up the `uploads` directory separately before legacy image import. Keep both
backups outside the working copy, verify their hashes, and test a restore to an
isolated staging database before approving the migration. `mysqldump` was not
available in the inspected command environment, so no backup was created here.

For a restore rehearsal, use a disposable staging MySQL server—not the live
database—and load the dump with:

```powershell
Get-Content -Raw (Join-Path $env:USERPROFILE `
  'AquaNova-backups\aquanova-<timestamp>.sql') |
  mysql --user=$env:AQUANOVA_DB_USERNAME -p
Expand-Archive -Path (Join-Path $env:USERPROFILE `
  'AquaNova-backups\uploads-<timestamp>.zip') `
  -DestinationPath .\staging-uploads
```

Confirm the restored table counts and image metadata on staging before approving
any live-schema work. Never use a restore command as an import step against the
live `aquanova` schema.

## Apply only after approval

1. Confirm the database name, maintenance window, verified DB and upload backups,
   and restore test.
2. Review the two duplicate preflight queries at the top of
   `DATABASE_MIGRATION.sql`. Stop if either returns rows; do not delete data to
   make the migration pass.
3. In MySQL Workbench, select the existing `aquanova` schema and run
   `DATABASE_MIGRATION.sql`. This agent has not run it.
4. Set the environment variables documented below and start the backend with
   `spring.jpa.hibernate.ddl-auto=validate`. Hibernate must validate—not alter—
   the schema.
5. To copy legacy files, only after the SQL migration, backup, and approval, set
   `AQUANOVA_MIGRATION_IMPORT_LEGACY_MEDIA=true` and
   `AQUANOVA_MIGRATION_BACKUP_CONFIRMED=true` for a one-time application start.
   The importer verifies stored sizes and hashes, skips BLOBs already imported,
   fails on missing/mismatched source content, and never deletes source files.
   Unset both variables immediately afterward.
6. Verify through [DATABASE_DEMO.sql](./DATABASE_DEMO.sql), then retain the
   backups until acceptance is complete.

## Application configuration

Configure these values in the process environment; do not commit a `.env` file
or enter credentials into source code:

- `AQUANOVA_DB_URL` (optional; defaults to local `aquanova`)
- `AQUANOVA_DB_USERNAME`
- `AQUANOVA_DB_PASSWORD`
- `AQUANOVA_JWT_SECRET`
- `AQUANOVA_COORDINATOR_CODE` and `AQUANOVA_TECHNICIAN_CODE` if staff invites
  are enabled
- `AQUANOVA_PRIORITY_REFRESH_INTERVAL_MS` to override the 10-second default
- `AQUANOVA_GEOCODING_BASE_URL` and `AQUANOVA_GEOCODING_USER_AGENT` if
  overriding the geocoding service defaults

`application.properties` now uses environment variables for database
credentials and Hibernate schema validation. Rotate the database password that
was previously stored in the properties file.

## Demonstration guide

Run [DATABASE_DEMO.sql](./DATABASE_DEMO.sql) in MySQL Workbench after migration.
It contains only `SELECT` queries and does not read password columns or return
photo bytes. The media query demonstrates the recorded file size alongside
`OCTET_LENGTH()` from MySQL BLOB storage. See [FACULTY_DEMO.md](./FACULTY_DEMO.md)
for a short walkthrough.

## Phase 1 automation foundation

Review `DATABASE_AUTOMATION_MIGRATION.sql` separately from the original
`DATABASE_MIGRATION.sql`. It adds nullable profiles (no generated technician
facts), dispatch decisions, notifications, complaint escalations, duplicate
acknowledgement fields, and successive repair-attempt support. It replaces the
single-work-order-per-issue and single-feedback-per-issue/user unique rules
with one-active-work-order-per-issue and one-feedback-per-work-order/user.
Review its preflight results and actual unique-index metadata in MySQL Workbench
before applying. Do not execute it until a verified backup exists and the owner
explicitly approves execution.
