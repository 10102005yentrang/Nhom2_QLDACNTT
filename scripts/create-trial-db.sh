#!/usr/bin/env bash
# Create database english6_trial in the running stack: the given Units and Reviews, published
# where their media allow, and the self-written samples of the seed for the ones not given.
# Run in repo root (Git Bash works). Give one or more pairs, then the Compose options, if any.
#
#   bash scripts/create-trial-db.sh [--reset] CONTENT.json SERVER_ONLY.json [more pairs] [compose options]
#   bash scripts/create-trial-db.sh /private/Content.json /private/ServerOnly.json -p english6-dot2
#
# Running it again with the same pairs changes nothing. --reset drops english6_trial first, with
# every trial account in it. Pictures and audio come from TRIAL_MEDIA_DIR (.env), if set: one
# folder for all pairs. Database english6 is never touched. Keep the pairs outside the repo.
set -Eeuo pipefail
export MSYS_NO_PATHCONV=1 # Git Bash must not rewrite paths that belong to the containers.

usage() { sed -n '6,7s/^#  *//p' "$0" >&2; exit 2; }
reset=0
if [ "${1:-}" = --reset ]; then reset=1; shift; fi
files=()
while [[ "${1:-}" == *.json ]]; do files+=("$1"); shift; done
[ "${#files[@]}" -ge 2 ] && [ "$((${#files[@]} % 2))" = 0 ] || usage
for file in "${files[@]}"; do
  [ -f "$file" ] || { echo "FAIL: no such file: $file" >&2; exit 2; }
done
[ -f compose.trial.yaml ] || { echo 'FAIL: run this in the repo root' >&2; exit 2; }
compose_options=(-f compose.yaml -f compose.trial.yaml "$@")
compose() { docker compose "${compose_options[@]}" "$@"; }

# Docker on Windows needs D:/... instead of /d/...
host_path() {
  local full
  full="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
  if command -v cygpath >/dev/null 2>&1; then cygpath -m "$full"; else printf '%s\n' "$full"; fi
}
root_sql() {
  compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --protocol=socket -uroot --default-character-set=utf8mb4 -N -B "$@"' _ "$@"
}
scalar() { root_sql -e "$1" </dev/null | tr -d '\r'; }

# schema.sql and the seeds name database english6. Point them at the trial database and refuse
# to run a file in which any other mention of english6 is left outside comments.
for_trial() {
  local sql leftover
  sql="$(sed -E 's/^CREATE DATABASE IF NOT EXISTS english6[[:space:]]*$/CREATE DATABASE english6_trial/; s/^USE english6;[[:space:]]*$/USE english6_trial;/' "$1")"
  leftover="$(sed 's/--.*//' <<<"$sql" | grep -w english6 || true)"
  if [ -n "$leftover" ] || ! grep -qx 'USE english6_trial;' <<<"$sql"; then
    echo "FAIL: cannot redirect $1 to english6_trial" >&2; return 1
  fi
  printf '%s\n' "$sql"
}
run_file() {
  local sql
  sql="$(for_trial "$1")" # Checked before anything reaches MySQL.
  root_sql >/dev/null <<<"$sql"
}
# importer CONTENT SERVER_ONLY [action]
importer() {
  local content="$1" server_only="$2"; shift 2
  compose run --rm -T --no-deps -e IMPORT_TRIAL_DB=YES \
    -v "$(host_path "$content"):/input/content.json:ro" \
    -v "$(host_path "$server_only"):/input/server_only.json:ro" \
    content-import trial_import.py /input/content.json /input/server_only.json --trial-media /trial-media "$@" </dev/null
}

compose up -d --wait db
compose build --quiet content-import
units=()
for ((i = 0; i < ${#files[@]}; i += 2)); do # Reject a bad pair before creating anything.
  report="$(importer "${files[i]}" "${files[i + 1]}")"
  unit="$(sed -n 's/.*"unit": "\([A-Z0-9-]*\)".*/\1/p' <<<"$report")"
  [ -n "$unit" ] || { echo "FAIL: no Unit code for ${files[i]}" >&2; exit 1; }
  [[ " ${units[*]-} " != *" $unit "* ]] || { echo "FAIL: Unit $unit is given twice" >&2; exit 2; }
  units+=("$unit")
done

exists() { scalar "SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name = 'english6_trial'"; }
# Must match MARKER_FILE and MARKER_SQL in trial_import.py.
marker="SHA2(CONCAT('english6_trial:', @@server_uuid), 256)"
is_marked() {
  [ "$(scalar "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'english6_trial' AND table_name = 'content_import_log'")" = 1 ] &&
    [ "$(scalar "SELECT COUNT(*) > 0 FROM english6_trial.content_import_log WHERE file_name = 'trial-database-marker' AND checksum = $marker")" = 1 ]
}

if [ "$(exists)" = 1 ]; then
  is_marked || { echo 'FAIL: english6_trial exists but was not created by this script; nothing was changed' >&2; exit 1; }
  if [ "$reset" = 1 ]; then
    echo "Dropping english6_trial with $(scalar 'SELECT COUNT(*) FROM english6_trial.student') trial account(s)"
    scalar 'DROP DATABASE english6_trial'
  fi
fi

if [ "$(exists)" = 0 ]; then
  # A half-made database is of no use: remove it again if any step below fails.
  trap 'echo "FAIL: removing the unfinished english6_trial" >&2; scalar "DROP DATABASE IF EXISTS english6_trial"' EXIT
  run_file backend/db/schema.sql
  scalar "INSERT INTO english6_trial.content_import_log (file_name, checksum, status) SELECT 'trial-database-marker', $marker, 'OK'"
  run_file backend/db/seed_dev.sql
  run_file backend/db/seed_dev_activities.sql
  # Login cookies carry only the student id. New ids start at the current time, so a cookie from
  # a database that was deleted never matches a new account: its owner has to sign in again.
  scalar "SET @sql = CONCAT('ALTER TABLE english6_trial.student AUTO_INCREMENT = ', UNIX_TIMESTAMP());
    PREPARE statement FROM @sql; EXECUTE statement"
  # Samples use the same codes as the real Units. The database is new, so no student data.
  codes="$(printf "'%s'," "${units[@]}")"; codes="(${codes%,})"
  root_sql <<SQL
USE english6_trial;
START TRANSACTION;
DELETE k FROM answer_key k JOIN question q USING (question_id) JOIN activity a USING (activity_id)
  JOIN lesson l USING (lesson_id) JOIN unit u USING (unit_id) WHERE u.code IN $codes;
DELETE q FROM question q JOIN activity a USING (activity_id) JOIN lesson l USING (lesson_id)
  JOIN unit u USING (unit_id) WHERE u.code IN $codes;
DELETE a FROM activity a JOIN lesson l USING (lesson_id) JOIN unit u USING (unit_id) WHERE u.code IN $codes;
DELETE v FROM vocabulary v JOIN unit u USING (unit_id) WHERE u.code IN $codes;
DELETE c FROM can_do_item c JOIN unit u USING (unit_id) WHERE u.code IN $codes;
DELETE l FROM lesson l JOIN unit u USING (unit_id) WHERE u.code IN $codes;
DELETE FROM unit WHERE code IN $codes;
COMMIT;
SQL
  # In GRANT, \_ is a real underscore; a bare _ would match any character.
  db_user="$(compose exec -T db printenv MYSQL_USER </dev/null | tr -d '\r')"
  scalar "GRANT ALL ON \`english6\\_trial\`.* TO '$db_user'@'%'"
fi

for action in --apply-trial --publish-trial; do
  for ((i = 0; i < ${#files[@]}; i += 2)); do importer "${files[i]}" "${files[i + 1]}" "$action"; done
done
trap - EXIT

scalar "SELECT CONCAT(u.code, ': ', IF(u.is_published, 'published', 'coming soon'), ', ',
  (SELECT COUNT(*) FROM english6_trial.lesson l WHERE l.unit_id = u.unit_id), ' lessons, ',
  (SELECT COUNT(*) FROM english6_trial.activity a JOIN english6_trial.lesson l USING (lesson_id)
    WHERE l.unit_id = u.unit_id AND JSON_EXTRACT(a.content_json, '\$.published') = TRUE), ' published activities')
  FROM english6_trial.unit u ORDER BY u.sort_order"
echo 'PASS: english6_trial is ready. Point the backend at it with:'
printf '  docker compose'; printf ' %s' "${compose_options[@]}"; printf ' up -d --wait\n'
