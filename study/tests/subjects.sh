#!/usr/bin/env bash
# Run the subject teams' own read-only suites against the integrated files.
set -euo pipefail
cd "$(dirname "$0")/../.."
export CHROMIUM_PATH="${CHROMIUM_PATH:-$(command -v chromium)}"
export PYTHONDONTWRITEBYTECODE=1
run() {
  local name=$1
  shift
  echo "---- $name"
  (cd "$name" && bash -e -o pipefail -c "$1")
}
run chinese 'node --test tests/course.test.mjs && python3 tests/browser.py'
run geography 'node build.cjs --check && node --test tests/*.test.cjs && python3 tests/browser.py'
if [[ -n "${MRCLOUD_GEO:-}" ]]; then
  run geography "python3 tests/trace.py --check && python3 tests/media_inventory.py && python3 tests/audit_archive.py --check"
fi
run mathematics 'node --test tests/*.test.mjs && python3 tests/ui.py && python3 tests/blind.py && python3 tests/standalone.py'
run physics 'node --test tests/*.test.mjs && node build.mjs --check && python3 tests/browser.py'
run chemistry 'node tests/check.cjs && node tests/ui.cjs'
run history 'node tools/check.cjs && node tools/browser.cjs'
run civics 'node build.mjs --check && node tests/audit.mjs && python3 tests/browser.py'
run english 'python3 build.py --check && python3 tests/content.py && python3 tests/review.py && python3 tests/browser.py'
run platform 'node --test tests/*.test.mjs && python3 -m unittest discover -s tests && python3 tests/browser.py'
