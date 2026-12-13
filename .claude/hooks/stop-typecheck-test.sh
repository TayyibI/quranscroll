#!/usr/bin/env bash
# Stop hook: Claude may not finish while typecheck or tests fail.
# On failure, prints the output to stderr and exits 2, which Claude Code feeds
# back to Claude as the reason it must keep working.
#
# Until Slice 0a scaffolds the app there is no package.json; skip rather than
# block every stop forever. Once package.json exists, a missing "typecheck"
# or "test" script counts as a failure.
set -uo pipefail

cat >/dev/null # drain hook input
cd "${CLAUDE_PROJECT_DIR:-$PWD}" || exit 0

if [ ! -f package.json ]; then
  echo "stop-typecheck-test: no package.json yet; skipping typecheck and tests." >&2
  exit 0
fi

out=$({ npm run typecheck && npm test --silent; } 2>&1)
status=$?

if [ "$status" -ne 0 ]; then
  {
    echo "Stop blocked: 'npm run typecheck && npm test --silent' failed (exit $status). Fix these before finishing:"
    echo
    printf '%s\n' "$out" | tail -n 200
  } >&2
  exit 2
fi
exit 0
