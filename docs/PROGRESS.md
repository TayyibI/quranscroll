# PROGRESS.md — Quran Scroll App v1

- 2026-12-13 · Slice 2 pre-flight (not a slice):
  - Device rendering spike blocked (D-060): no content DB, no iOS, no Android emulator in the cloud session.
  - Font-level check done: `docs/evidence/slice-2-preflight/`, with the tools in `scripts/spike/`.
  - Finding: DESIGN's 2.1× line height clips Amiri Quran's waqf marks and descender kasras. 2.45× proposed (D-061), pending the device spike and the native-reader sign-off.
