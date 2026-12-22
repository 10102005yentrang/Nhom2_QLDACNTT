#!/usr/bin/env bash
# Smoke-test a freshly seeded development database. Run in repo root.
# Pass Compose options, e.g. bash scripts/smoke-dev-seed.sh -p english6-team-test
set -Eeuo pipefail
compose() { docker compose "$@"; }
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
      } else if (kind === "units") {
        if (!Array.isArray(x.data) || x.data.length !== 4 || x.data[0].code !== "U01") throw Error("Expected four seeded units");
      } else if (kind === "lessons") {
        if (!Array.isArray(x.data) || x.data.length !== 8 || x.data[0].code !== "U01-GS") throw Error("Expected eight seeded Unit 1 lessons");
      } else {
        throw Error("Unknown check");
      }
    });
  ' "$kind"
}
curl -fsS --max-time 15 "http://$back/api/health" | validate health "$@"
echo "PASS: backend health and database"
curl -fsS --max-time 15 "http://$front/api/health" | validate health "$@"
echo "PASS: frontend proxy"
html="$(curl -fsS --max-time 15 "http://$front/")"
[[ "$html" == *'id="root"'* ]]
echo "PASS: frontend HTML"
curl -fsS --max-time 15 "http://$front/api/units" | validate units "$@"
echo "PASS: 4 demo units"
curl -fsS --max-time 15 "http://$front/api/units/1/lessons" | validate lessons "$@"
echo "PASS: 8 demo Unit 1 lessons"
echo "PASS: all environment smoke checks"
