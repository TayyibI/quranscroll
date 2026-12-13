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

## `NOTICES` format (licence-header check, PLAN 1a AC2)

Same rules as `CHECKSUMS` (UTF-8, LF, `#` comments), with **two tab-separated fields**: `sha256`
and `path`. The hash is of the **licence notice extracted from that file**, not of the whole file:

- Tanzil text files (`tanzil-uthmani.txt`, `tanzil-simple-clean.txt`): the bytes from the start of
  the first `#` line to the end of the last `#` line.
- `quran-data.xml`: the leading `<!-- … -->` comment, delimiters included.

Why a second file: a new download changes the file hash in `CHECKSUMS` anyway, but if Tanzil changes
its **terms**, the notice hash changes too. Accepting that needs a separate, deliberate edit here
after reading the new terms (DATA §0), so it can't slip in with a routine checksum update.

## Running the import

```
npm run import:quran                          # all inputs; fails until the ClearQuran parser exists
npm run import:quran -- --without-translation # content.db only; the report says so
```

Outputs go to `assets/db/` (`content.db`, `translation-en-clearquran.db`, their canonical
`*.dump.sql`, `import-report.json`). The DBs and dumps are committed (D-004). The import refuses to
run when a file is missing, a hash differs, a licence-evidence path doesn't exist, or a notice
changed. **Never edit `CHECKSUMS` or `NOTICES` to make a failure go away.**
