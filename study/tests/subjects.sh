#!/usr/bin/env bash
# Run the subject teams' own read-only suites against the integrated files.
set -euo pipefail
cd "$(dirname "$0")/../.."
export CHROMIUM_PATH="${CHROMIUM_PATH:-$(command -v chromium)}"
export PYTHONDONTWRITEBYTECODE=1
run() {
  local name=$1
  shift
  if [[ -n "${SUBJECTS:-}" && " $SUBJECTS " != *" $name "* ]]; then return; fi
  echo "---- $name"
  (cd "$name" && bash -e -o pipefail -c "$1")
}
run chinese 'node curriculum/build.mjs --check && node --test tests/course.test.mjs && python3 tests/browser.py'
run geography 'node build.cjs --check && node --test tests/*.test.cjs && python3 tests/browser.py && python3 tests/assessment_browser.py'
if [[ -n "${MRCLOUD_GEO:-}" ]]; then
  run geography "python3 tests/trace.py --check && python3 tests/media_inventory.py && python3 tests/audit_archive.py --check"
fi
run mathematics 'node audit.mjs --check && node --test remotion/B01/tests.mjs && node --test tests/*.test.mjs && python3 tests/ui.py && python3 tests/blind.py && python3 tests/standalone.py'
run physics 'node --test tests/*.test.mjs && node build.mjs --check && python3 tests/browser.py'
run chemistry 'node tests/check.cjs && node tests/investigations.cjs && node tests/ui.cjs && CHEM_BUNDLE=1 node tests/ui.cjs && node tests/accessible.cjs && CHEM_BUNDLE=1 node tests/accessible.cjs'
run biology 'node tests/check.mjs && python3 tests/browser.py'
run history 'node tools/check.cjs && node tools/blind.cjs score 20261231 < review/blind-final.txt && node tools/blind-order.cjs score < review/blind-order.txt && node tools/blind-workshops.cjs score < review/blind-workshops.txt && node tools/blind-topics.cjs score < review/blind-topics.txt && node tools/blind-places.cjs score < review/blind-places.txt && node tools/check-explore.cjs && node tools/check-audio.cjs --test && node tools/browser.cjs && node tools/explore-browser.cjs'
run civics 'node build.mjs --check && node tests/audit.mjs && python3 tests/browser.py && node tests/seminar.mjs && python3 tests/seminar_blind.py --replay && python3 tests/seminar.py'
run english 'python3 build.py --check && python3 tests/content.py && python3 tests/review.py && python3 tests/browser.py && python3 tests/workshop.py && python3 tests/rehearsal.py && python3 audit/score.py && (cd practice && python3 -m unittest -v test_bridge.py)'
run platform 'node --test tests/*.test.mjs && python3 -m unittest discover -s tests && python3 tests/browser.py'
