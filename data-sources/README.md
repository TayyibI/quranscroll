# data-sources/

Source files for the content import (ARCHITECTURE §2.3, DATA.md).

**Rule (DATA §0):** every file here is downloaded **by a human**, never by an agent or a script, and
is never edited, re-encoded or normalised. The import refuses to run unless each file's SHA-256
matches `CHECKSUMS`.

## `CHECKSUMS` format

Plain UTF-8 text, LF line endings. Lines starting with `#` and blank lines are ignored. Every
other line describes one file with **six tab-separated fields**, in this order:

| #   | Field     | Format                                                                                                                                                                                                        | Example                                                       |
| --- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1   | `sha256`  | 64 lowercase hex characters                                                                                                                                                                                   | `3f2a…`                                                       |
| 2   | `path`    | Path relative to the **repository root**, `/`-separated, no spaces                                                                                                                                            | `data-sources/tanzil-uthmani.txt`                             |
| 3   | `url`     | The exact URL the human downloaded from                                                                                                                                                                       | `https://tanzil.net/download/`                                |
| 4   | `date`    | Download date, `YYYY-MM-DD`                                                                                                                                                                                   | `2026-12-14`                                                  |
| 5   | `options` | `key=value` pairs joined by `;`, or `-` for none. Records every download option that changes the bytes (Tanzil: `pause_marks`, `sajdah`, `rub_el_hizb`, `tatweel`) and pinned revisions (`revision=<commit>`) | `pause_marks=true;sajdah=true;rub_el_hizb=true;tatweel=false` |
| 6   | `licence` | Path of the archived licence evidence under `docs/licences/`, or `-`                                                                                                                                          | `docs/licences/tanzil/2026-12-14-text-license.pdf`            |

Rules:

- One line per file. A `path` appears at most once.
- Paths may point outside `data-sources/` for verified binary inputs that ship elsewhere (the
  Quran font, PLAN Slice 2), so all checksums live in one place.
- Changing a line is a reviewed change: it means a human downloaded a new file and archived its
  licence evidence on the same day.

Expected files (v1, DATA §1): `tanzil-uthmani.txt`, `tanzil-simple-clean.txt`, `quran-data.xml`,
`clearquran-allah-edition.zip`, plus the Al-Mukhtasar dataset revision (used by `pipelines/`, not
bundled).
