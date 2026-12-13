/**
 * Canonical logical dump (ARCHITECTURE §2.3 step 7, PLAN 1a AC6): schema plus rows sorted by every
 * column, as text. SQLite builds may lay out file bytes differently; this dump can't differ.
 *
 * FTS5 shadow tables are left out: they are an index derived from the content tables (which are
 * dumped), and their internal format is not part of our schema.
 */
import type Database from 'better-sqlite3';

type Obj = { type: string; name: string; tbl_name: string; sql: string | null };

function quote(value: unknown): string {
  if (value === null) return 'NULL';
  if (typeof value === 'number' || typeof value === 'bigint') return String(value);
  if (Buffer.isBuffer(value)) return `X'${value.toString('hex')}'`;
  if (typeof value === 'string') {
    // Control characters would make the dump ambiguous to read; emit those values as hex.
    if (/[\u0000-\u001f\u007f]/.test(value)) {
      return `CAST(X'${Buffer.from(value, 'utf8').toString('hex')}' AS TEXT)`;
    }
    return `'${value.replaceAll("'", "''")}'`;
  }
  throw new Error(`cannot dump value of type ${typeof value}`);
}

export function canonicalDump(db: Database.Database): string {
  const objects = db
    .prepare(
      `SELECT type, name, tbl_name, sql FROM sqlite_schema
       WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name`,
    )
    .all() as Obj[];

  const fts = objects
    .filter((o) => o.type === 'table' && /CREATE VIRTUAL TABLE/i.test(o.sql ?? ''))
    .map((o) => o.name);
  const isShadow = (name: string) => fts.some((f) => name !== f && name.startsWith(`${f}_`));

  const lines: string[] = [`PRAGMA user_version = ${db.pragma('user_version', { simple: true })};`];
  const kept = objects.filter((o) => o.sql && !isShadow(o.name) && !isShadow(o.tbl_name));
  for (const o of kept) lines.push(`${o.sql!.trim()};`);

  for (const o of kept) {
    if (o.type !== 'table' || fts.includes(o.name)) continue;
    const cols = (
      db.prepare(`SELECT name FROM pragma_table_info(?)`).all(o.name) as { name: string }[]
    ).map((c) => c.name);
    const order = cols.map((_, i) => i + 1).join(', ');
    const rows = db
      .prepare(`SELECT * FROM "${o.name}" ORDER BY ${order}`)
      .raw()
      .all() as unknown[][];
    for (const row of rows) {
      lines.push(`INSERT INTO "${o.name}" VALUES (${row.map(quote).join(', ')});`);
    }
  }
  return `${lines.join('\n')}\n`;
}
