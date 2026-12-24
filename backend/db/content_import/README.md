# Python content importer — phase 1

See `CONTRACT_V2_2.md` for the authoritative implementation decisions (supplement to the v0.1 content contract). SRS uses Python + JSON for internal learning-content ingestion. No Python dependency is needed for normal `docker compose up` of the web application; this is a separate tooling task.

## Offline dry-run (no database connection)

Install Python 3.12 and create a dedicated virtual environment; use `.venv` outside source control. Install `requirements.txt` into it. From this directory:

```bash
python -m unittest -v test_import_content
python import_content.py /private/path/Unit01_MySQL_Staging_Content.json /private/path/Unit01_MySQL_Staging_ServerOnly.json
```

The two files are in Trang's private Unit01 handoff. Do not copy them to GitHub/frontend/public. Dry-run validates structure, code/parent/order, typed grading and key encoding, reports counts and blockers without displaying the answer values. It never connects to MySQL. It is not classroom-content approval. This v1 implementation validates real staged files but **only writes synthetic fixture data**; no real apply command is available yet. Media files are not retrieved/uploaded. No UI/grade API implemented.

## CI fixture-only import (developer/testing)

`Content import pipeline` Actions runs offline tests, creates a disposable MySQL schema from main SQL (without seed_dev), then checks fixture inserts, same-ID idempotent repeat, rollback after conflict, rejection checks and import log. It discards only the CI test container. Do not target existing `english6-dev` or DB with real/seeded curriculum data. No `docker compose down -v` needed. Require `IMPORT_DISPOSABLE_DB=YES` and explicit synthetic fixture, no publish. To reproduce locally use a separate disposable MySQL 8.4 database and environment DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD; then set `RUN_MYSQL_TEST=1` and run unittest. The application environment itself stays unchanged.

Next gate: source/media/rights review and approval manifest design, real unpublished import on disposable DB, then server-private content handling and API/renderer. Updated `options_json.grading_codec` is mandatory in future grading code. No automatic update/delete: conflicts require deliberate version/review process.


## Resource review (offline)
Run from this directory with the private pair and an empty output path:

```bash
python resource_review.py /private/content.json /private/server-only.json --template /private/resource-review.json
python resource_review.py /private/content.json /private/server-only.json --archive /private/grade6-audio.zip
python import_content.py /private/content.json /private/server-only.json --resource-review /private/resource-review.json --media-root /private/media
```

The ZIP must be actual bytes, not a Git LFS pointer. On the team's clone fetch existing Git LFS objects as authorized; `git lfs pull --include="dataset/*.zip"` retrieves the audio archive and does not change Git source. Candidate reporting does not extract any member. It uses the volume only when a folder states it (`HK1`/`HK2`, `Tập 1`/`Tap 2`); other members stay listed as ambiguous candidates. Manually verify the actual track, image semantics, rights and duration before approving; record a local file path relative to the media root, SHA-256, bytes, reviewer and rights evidence. Keep the ledger private. Template refuses to overwrite a prior ledger. Every READY resource requires matching approved evidence and local digest; pending assets must have no delivery URL. The importer still only applies explicit DEV fixtures in an isolated database. File hashes and URL shape alone do not establish permission, actual image/audio content or remote availability.

Resource tests cover linked question images, role/visibility, stale blockers, missing review, mismatched hash, duplicate track-name candidates, and fixture media_id mapping in disposable MySQL. Normal Docker team environment and DB schema remain unchanged.
