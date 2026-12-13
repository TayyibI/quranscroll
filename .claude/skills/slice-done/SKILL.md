---
name: slice-done
description: Definition-of-done checklist for a PLAN.md slice — typecheck, lint, tests, Maestro flows on iOS Simulator and Android Emulator via the qa agent, the reviewer agent, PROGRESS.md and DECISIONS.md updates, then a commit. Run as /slice-done <slice-id>.
argument-hint: <slice-id>
disable-model-invocation: true
---

# /slice-done $ARGUMENTS

Run the Done checklist from `docs/PLAN.md` §1 for **Slice $ARGUMENTS**. If no slice ID was given, stop and ask for one.

Work through the steps in order. **Any failure stops the checklist:** fix the cause, then restart from step 1 (a fix can break an earlier step). Never get to green by skipping, deleting, `.skip`-ing or weakening a test, loosening a lint rule, editing a snapshot to match a bug, or editing a Maestro flow so it no longer proves its AC. If an AC truly can't be met, say so and stop; that's a plan change for the human, logged in DECISIONS.md.

Show the user the actual command output for each failure, not a summary.

## 0. Scope

- Read Slice $ARGUMENTS in `docs/PLAN.md`: acceptance criteria, Verification table, platforms, `[device]` tag.
- `git status` and `git diff --stat main...HEAD`: confirm the changes belong to this slice. Unrelated changes go in a separate commit, or get reverted with the user's OK.
- Confirm every file in the slice's Verification table exists. A missing test or flow is a failure here, not later.

## 1. Typecheck

```bash
npm run typecheck
```

Covers the app, the Worker and `contracts`. Includes the slice's typecheck fixtures (e.g. the opaque `QuranText` checks).

## 2. Lint

```bash
npm run lint
```

Includes the `start`/`end` direction rule and the `QuranText` concatenation rule. No new `eslint-disable` without a reason comment the reviewer will see.

## 3. Tests

```bash
npm test
```

Plus, when the slice touches them:
- the Worker: its Vitest suite (Workers pool);
- `pipelines/`: `pytest`;
- the CI scripts named in the Verification table (e.g. `scripts/check-bundle-secrets`, `scripts/check-production-bundle`, the locale diacritics scan, the import regeneration and dump comparison).

If a script the plan names doesn't exist yet, that's a failure.

## 4. Device flows on both platforms → `qa` agent

Delegate to the `qa` subagent with the slice ID. It runs the slice's Maestro flows plus the standing flows (`smoke.yaml`, `smoke-rtl.yaml`; `rtl-audit.yaml` from Slice 7 on) on the iOS Simulator **and** the Android Emulator, and returns pass/fail per AC with screenshots under `docs/evidence/slice-$ARGUMENTS/qa/`.

- Every device AC must be `PASS` on **both** platforms. `FAIL`, `FLAKY`, `BLOCKED` and `NOT RUN` are not passes.
- A report without screenshots for an AC is not evidence; re-run the agent.
- If a platform is unavailable here (no macOS host for the simulator), the slice is **not done**: go to step 7 and record it as blocked.
- For `[device]` slices, the real-device checks (`iPhone`, `A-low`), profiler runs and human sign-offs listed in the plan need the user's evidence in `docs/evidence/slice-$ARGUMENTS/`. Ask for it; don't mark it done without it.

## 5. Review → `reviewer` agent

Delegate to the `reviewer` subagent. It can't run git, so put in the prompt:
- the slice ID;
- the full output of `git diff main...HEAD` (if too large, the file list from `--stat` plus the diff of every non-generated file).

You can run steps 4 and 5 in parallel.

- Fix every **BLOCKING** finding and restart from step 1.
- Fix **MAJOR** findings, or record why not in PROGRESS.md for the user to decide.
- Pass the reviewer's "Not checkable read-only" list to the `qa` run if any item wasn't in it.

## 6. Gate

Done only if all of these hold:
- [ ] Steps 1–3 green.
- [ ] Every AC in the slice, and every standing AC that applies (PLAN §1), has evidence: a passing test or a qa `PASS` on both platforms, with the file or screenshot named.
- [ ] Human-only checks for the slice have evidence from the user.
- [ ] Reviewer: no BLOCKING findings.

If any box is unchecked, the slice is **not done**. Continue to step 7 anyway to record the state, but with status `blocked` or `in progress`, never `done`.

## 7. PROGRESS.md

Append to `docs/PROGRESS.md` (newest at the bottom):

```markdown
## Slice <id> · <title> · <done | blocked | in progress> · <YYYY-MM-DD>
- **ACs:** 1 ✅ <evidence> · 2 ✅ <evidence> · 3 ⛔ <why> …
- **Standing ACs:** light/dark ✅ · labels ✅ · RTL ✅ · offline ✅ · tokens ✅ · QuranText ✅
- **Devices:** iOS sim <model/OS> ✅ · Android emu <model/API> ✅ · real devices <✅ / n/a / pending>
- **Evidence:** `docs/evidence/slice-<id>/`
- **Reviewer:** <n BLOCKING / n MAJOR / n MINOR>; open items: <list or none>
- **Decisions:** D-0xx, … (or none)
- **Next / blockers:** …
```

## 8. DECISIONS.md

For each decision made during the slice (a library choice, a measured result the plan asked to record, a deviation from DESIGN or ARCHITECTURE, an AC changed or dropped), append an entry in the file's format: next free `D-` number, date, `[ARCHITECTURE §]` pointer, **Decision**, **Rejected**, **Confidence**, **Revisit if**. Never edit a past entry's decision; supersede it with a new entry and add a pointer to the old one's header.

If the slice made no decisions, write "none" in PROGRESS.md; don't invent entries.

## 9. Commit

Stage the slice's files explicitly (code, tests, flows, evidence, docs). Never `git add -A` blindly, and never stage `.env*`, `CLAUDE.local.md` or anything under `docs/licences/` you didn't intend to.

- Done: `feat(slice-<id>): <slice title>`
- Not done: `wip(slice-<id>): <what is in>; blocked on <reason>`

Body: the AC list with ✅/⛔, and the DECISIONS IDs. Don't push unless the user asks.

Finish by telling the user, in this order: status (done / not done), each unmet AC and why, open reviewer items, and anything that needs them (device runs, sign-offs, decisions).
