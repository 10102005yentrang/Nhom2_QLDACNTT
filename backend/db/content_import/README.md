# Python content importer — phase 1

See `CONTRACT_V2_2.md` for the authoritative implementation decisions (supplement to the v0.1 content contract). SRS uses Python + JSON for internal learning-content ingestion. No Python dependency is needed for normal `docker compose up` of the web application; this is a separate tooling task.

## Offline dry-run (no database connection)

Install Python 3.12 and create a dedicated virtual environment; use `.venv` outside source control. Install `requirements.txt` into it. From this directory:

```bash
python -m unittest -v test_import_content
python import_content.py /private/path/Unit01_MySQL_Staging_Content.json /private/path/Unit01_MySQL_Staging_ServerOnly.json
```

The two files are in Trang's private Unit01 handoff. Do not copy them to GitHub/frontend/public. Dry-run validates structure, code/parent/order, typed grading and key encoding, reports counts and blockers without displaying the answer values. It never connects to MySQL. It is not classroom-content approval. `import_content.py` validates real staged files but **only writes synthetic fixture data**; real staged content can only go into the trial database described below. Media files are not retrieved/uploaded. No UI/grade API implemented.

## CI fixture-only import (developer/testing)

`Content import pipeline` Actions runs offline tests, creates a disposable MySQL schema from main SQL (without seed_dev), then checks fixture inserts, same-ID idempotent repeat, rollback after conflict, rejection checks and import log. It discards only the CI test container. Do not target existing `english6-dev` or DB with real/seeded curriculum data. No `docker compose down -v` needed. Require `IMPORT_DISPOSABLE_DB=YES` and explicit synthetic fixture, no publish. To reproduce locally use a separate disposable MySQL 8.4 database and environment DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD; then set `RUN_MYSQL_TEST=1` and run unittest. The application environment itself stays unchanged.

Next gate: source/media/rights review and approval manifest design, then server-private content handling and API/renderer. Updated `options_json.grading_codec` is mandatory in future grading code. No automatic update/delete: conflicts require deliberate version/review process.


## Trial database (real pair, local machine only)

`english6_trial` lets the team try staged content that is **not approved yet**. Never use it, its dump or `compose.trial.yaml` for a public deployment: media rights and content review are still PENDING. Nothing here sets VERIFIED, APPROVED or READY.

From the repo root, with the pairs kept outside the repo (Git Bash works; no Python needed):

```bash
bash scripts/create-trial-db.sh /private/Unit02_MySQL_Staging_Content.json /private/Unit02_MySQL_Staging_ServerOnly.json
docker compose -f compose.yaml -f compose.trial.yaml up -d --wait   # backend uses english6_trial
docker compose up -d --wait                                         # back to english6
```

Several Units and Reviews can be given at once: list their pairs one after another (`U01_Content.json U01_ServerOnly.json U02_Content.json ...`). Add Compose options such as `-p my-project` after the files, and use the same options in the other commands. The script creates the database from `schema.sql`, loads the self-written `[THỬ]` samples of the dev seeds except those of the given Units, imports the pairs, then publishes them. Running it again with the same pairs changes nothing. If a pair changed, or one was added, run it with `--reset` as the first argument: this deletes `english6_trial` with all its trial accounts, and browsers that were signed in have to register again: student ids of the new database start at the creation time, so an old login cookie never opens a new account. The database `english6` is never changed.

Pictures and audio that are not approved yet can be tried too: set `TRIAL_MEDIA_DIR` in `.env` to a private folder that holds the files of every Unit and one `manifest.json` (`{"U02-IMG-01": {"file": "U02-IMG-01.png", "sha256": "...", "duration_sec": null}}`), then run the script with `--reset`. The local backend serves them at `/api/trial-media`, only with `english6_trial`. They are stored as `PENDING`; this does not approve or upload anything.

`trial_import.py CONTENT SERVER_ONLY` alone is an offline dry-run that lists the activities that would be held. `--apply-trial` imports, `--publish-trial` publishes. Both refuse to run unless all of these hold, checked in this order:

1. one of the two flags is given and `IMPORT_TRIAL_DB=YES`;
2. `DB_NAME` is exactly `english6_trial`;
3. `DB_HOST` is `127.0.0.1`, `localhost` or `::1`, or `db` inside a container;
4. the database has the marker row the script writes to `content_import_log`; it is tied to the server UUID, so a dump restored on another server is refused.

Import is one transaction under the same lock as the fixture import, keeps everything unpublished and PENDING, writes no media that is not READY and drops image blocks of pending pictures. A row that differs, a Unit with extra rows, or an addition to a Unit that students already use is rejected as a whole. Publishing first verifies that the database equals the pair. It holds back activities that miss required media and activities whose `CONTEXT_REF` points to a held one, and prints their codes and reasons, plus any Lesson left without activities. Both steps write to `content_import_log` (`trial-import:U02`, `trial-publish:U02`).


## Resource review (offline)
Run from this directory with the private pair and an empty output path:

```bash
python resource_review.py /private/content.json /private/server-only.json --template /private/resource-review.json
python resource_review.py /private/content.json /private/server-only.json --archive /private/grade6-audio.zip
python import_content.py /private/content.json /private/server-only.json --resource-review /private/resource-review.json --media-root /private/media
```

The ZIP must be actual bytes, not a Git LFS pointer. On the team's clone fetch existing Git LFS objects as authorized; `git lfs pull --include="dataset/*.zip"` retrieves the audio archive and does not change Git source. Candidate reporting does not extract any member. It uses the volume only when a folder states it (`HK1`/`HK2`, `Tập 1`/`Tap 2`); other members stay listed as ambiguous candidates. Manually verify the actual track, image semantics, rights and duration before approving; record a local file path relative to the media root, SHA-256, bytes, reviewer and rights evidence. Keep the ledger private. Template refuses to overwrite a prior ledger. Every READY resource requires matching approved evidence and local digest; pending assets must have no delivery URL. `import_content.py` still only applies explicit DEV fixtures in an isolated database. File hashes and URL shape alone do not establish permission, actual image/audio content or remote availability.

Resource tests cover linked question images, role/visibility, stale blockers, missing review, mismatched hash, duplicate track-name candidates, and fixture media_id mapping in disposable MySQL. Normal Docker team environment and DB schema remain unchanged.
