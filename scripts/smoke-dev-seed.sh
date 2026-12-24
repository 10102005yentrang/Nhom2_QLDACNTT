#!/usr/bin/env bash
# Smoke-test a freshly seeded development database. Run in repo root.
# Pass Compose options, e.g. bash scripts/smoke-dev-seed.sh -p english6-team-test
set -Eeuo pipefail
compose_options=("$@")
compose() { docker compose "$@"; }

# Disposable student. Hex only, so the values are safe in JSON and SQL.
random_hex() { od -An -N12 -tx1 /dev/urandom | tr -d ' \n'; }
smoke_user="smoke_$(random_hex)"
smoke_password="$(random_hex)"
smoke_cookie=""

# Always remove the student, also after a failed check. There is no API for this, so use MySQL.
cleanup() {
  local rc=$?
  trap - EXIT
  if ! docker compose ${compose_options[@]+"${compose_options[@]}"} exec -T db sh -c \
    'MYSQL_PWD="$MYSQL_PASSWORD" mysql -h 127.0.0.1 -u "$MYSQL_USER" -D english6 -e "DELETE FROM student WHERE username = \"$1\""' \
    _ "$smoke_user" </dev/null; then
    echo "FAIL: could not delete smoke student $smoke_user"
    if [ "$rc" -eq 0 ]; then rc=1; fi
  fi
  exit "$rc"
}

for svc in db backend frontend; do
  id="$(compose "$@" ps -q "$svc" | tr -d '\r')"
  test -n "$id" || { echo "FAIL: $svc is not running"; exit 1; }
  status="$(docker inspect --format '{{.State.Health.Status}}' "$id" | tr -d '\r')"
  test "$status" = healthy || { echo "FAIL: $svc: $status"; exit 1; }
  echo "PASS: $svc healthy"
done
back="$(compose "$@" port backend 4000 | tr -d '\r')"
front="$(compose "$@" port frontend 5173 | tr -d '\r')"
test -n "$back" && test -n "$front"
echo "Testing backend on http://$back and frontend on http://$front"
validate() {
  local kind="$1"; shift
  compose "$@" exec -T backend node -e '
    const kind = process.argv[1];
    let raw = "";
    process.stdin.on("data", x => raw += x);
    process.stdin.on("end", () => {
      const x = JSON.parse(raw);
      if (kind === "health") {
        if (x.status !== "ok" || x.db !== "ok") throw Error("API / DB is not ready");
      } else if (kind === "anonymous") {
        if (x.error?.code !== "UNAUTHENTICATED") throw Error("Expected UNAUTHENTICATED");
      } else if (kind === "student") {
        if (!x.data?.student_id || !x.data.username.startsWith("smoke_")) throw Error("Expected the smoke student");
      } else if (kind === "units") {
        if (!Array.isArray(x.data) || x.data.length !== 4 || x.data[0].code !== "U01") throw Error("Expected four seeded units");
        if (x.data[0].access !== "OPEN") throw Error("Expected Unit 1 to be open for a new student");
      } else if (kind === "lessons") {
        if (!Array.isArray(x.data) || x.data.length !== 8 || x.data[0].code !== "U01-GS") throw Error("Expected eight seeded Unit 1 lessons");
      } else if (kind === "can-do") {
        if (!Array.isArray(x.data) || x.data.length === 0 || x.data.some(item => item.checked)) throw Error("Expected unchecked can-do items");
      } else if (kind === "vocabulary") {
        if (!Array.isArray(x.data) || x.data.length === 0 || !x.data[0].word) throw Error("Expected seeded vocabulary");
      } else if (kind === "history") {
        if (!Array.isArray(x.data) || x.meta?.total !== 0) throw Error("Expected an empty history for a new student");
      } else {
        throw Error("Unknown check");
      }
    });
  ' "$kind"
}
# The session cookie goes through stdin, so it is never written to a file or shown in ps.
get_as_student() { printf 'Cookie: %s\n' "$smoke_cookie" | curl -fsS --max-time 15 -H @- "http://$front$1"; }

curl -fsS --max-time 15 "http://$back/api/health" | validate health "$@"
echo "PASS: backend health and database"
curl -fsS --max-time 15 "http://$front/api/health" | validate health "$@"
echo "PASS: frontend proxy"
html="$(curl -fsS --max-time 15 "http://$front/")"
[[ "$html" == *'id="root"'* ]]
echo "PASS: frontend HTML"
for path in /api/units /api/units/1/lessons; do
  response="$(curl -sS --max-time 15 -w '\n%{http_code}' "http://$front$path")"
  test "${response##*$'\n'}" = 401 || { echo "FAIL: $path without login: HTTP ${response##*$'\n'}"; exit 1; }
  printf '%s' "${response%$'\n'*}" | validate anonymous "$@"
done
echo "PASS: login required for units and lessons"

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
response="$(printf '{"full_name":"Smoke Test","username":"%s","password":"%s"}' "$smoke_user" "$smoke_password" |
  curl -fsS -i --max-time 15 -H 'Content-Type: application/json' --data-binary @- "http://$front/api/auth/register" | tr -d '\r')"
smoke_cookie="$(sed -n 's/^[Ss]et-[Cc]ookie: \(e6_session=[^;]*\).*/\1/p' <<<"$response")"
test -n "$smoke_cookie" || { echo "FAIL: register did not set the session cookie"; exit 1; }
get_as_student /api/auth/me | validate student "$@"
echo "PASS: register and session cookie"
get_as_student /api/units | validate units "$@"
echo "PASS: 4 demo units"
get_as_student /api/units/1/lessons | validate lessons "$@"
echo "PASS: 8 demo Unit 1 lessons"
get_as_student /api/units/1/can-do | validate can-do "$@"
get_as_student '/api/vocabulary?unit_id=1' | validate vocabulary "$@"
get_as_student /api/attempts | validate history "$@"
echo "PASS: can-do, vocabulary and attempt history"
echo "PASS: all environment smoke checks"
