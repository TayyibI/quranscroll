/** Content DB and translation DB schemas (ARCHITECTURE §2.2, §2.4). Bump on any change. */
export const SCHEMA_VERSION = 1;
export const IMPORTER_VERSION = '1a.1';

export const EXPECTED = { surahs: 114, ayahs: 6236, juzs: 30 } as const;

export const CONTENT_SCHEMA = `
CREATE TABLE surah (
  surah            INTEGER PRIMARY KEY CHECK (surah BETWEEN 1 AND 114),
  name_ar          TEXT    NOT NULL,
  name_en          TEXT    NOT NULL,
  name_translit    TEXT    NOT NULL,
  ayah_count       INTEGER NOT NULL CHECK (ayah_count > 0),
  first_ayah_id    INTEGER NOT NULL,
  revelation_type  TEXT    NOT NULL CHECK (revelation_type IN ('Meccan', 'Medinan')),
  revelation_order INTEGER NOT NULL
) STRICT;

CREATE TABLE ayah (
  ayah_id INTEGER PRIMARY KEY CHECK (ayah_id BETWEEN 1 AND 6236),
  surah   INTEGER NOT NULL REFERENCES surah (surah),
  ayah    INTEGER NOT NULL CHECK (ayah > 0),
  text    TEXT    NOT NULL,
  UNIQUE (surah, ayah)
) STRICT;

CREATE TABLE juz (
  juz           INTEGER PRIMARY KEY CHECK (juz BETWEEN 1 AND 30),
  start_ayah_id INTEGER NOT NULL UNIQUE REFERENCES ayah (ayah_id)
) STRICT;

-- Tanzil Simple Clean: search only, never rendered (DATA §2).
CREATE TABLE search_simple_clean (
  ayah_id INTEGER PRIMARY KEY REFERENCES ayah (ayah_id),
  text    TEXT NOT NULL
) STRICT;

-- remove_diacritics 0: the index folds nothing in the Arabic text. Only the user's query is
-- normalised, at runtime (ARCHITECTURE §2.5).
CREATE VIRTUAL TABLE search_simple_clean_fts USING fts5 (
  text,
  content = 'search_simple_clean',
  content_rowid = 'ayah_id',
  tokenize = 'unicode61 remove_diacritics 0'
);

-- D-030: does the script's text carry its own end-of-ayah numbers?
CREATE TABLE script_flags (
  script                  TEXT    PRIMARY KEY,
  has_inline_ayah_numbers INTEGER NOT NULL CHECK (has_inline_ayah_numbers IN (0, 1))
) STRICT;

CREATE TABLE sources (
  id                   TEXT PRIMARY KEY,
  title                TEXT NOT NULL,
  publisher            TEXT NOT NULL,
  homepage_url         TEXT NOT NULL,
  input_path           TEXT NOT NULL,
  sha256               TEXT NOT NULL,
  download_url         TEXT NOT NULL,
  downloaded           TEXT NOT NULL,
  download_options     TEXT NOT NULL,
  attribution          TEXT NOT NULL CHECK (attribution <> ''),
  licence_name         TEXT NOT NULL CHECK (licence_name <> ''),
  licence_url          TEXT NOT NULL CHECK (licence_url <> ''),
  licence_archive_path TEXT NOT NULL CHECK (licence_archive_path <> '')
) STRICT;

CREATE TABLE meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
) STRICT;
`;

export const TRANSLATION_SCHEMA = `
CREATE TABLE translation (
  ayah_id INTEGER PRIMARY KEY CHECK (ayah_id BETWEEN 1 AND 6236),
  text    TEXT NOT NULL
) STRICT;

-- English keyword search (ARCHITECTURE §2.5): diacritic folding is fine; this is not Quranic text.
CREATE VIRTUAL TABLE translation_fts USING fts5 (
  text,
  content = 'translation',
  content_rowid = 'ayah_id',
  tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TABLE meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
) STRICT;
`;
