---
name: db-migration
description: Safe procedure for modifying and evolving the SQLite database schema in school. Use when adding tables, columns, indexes, or running database migrations.
---

# SQLite Database Migration Runbook

Follow these steps whenever modifying the SQLite database schema in `school`:

---

## 1. Golden Rules of Database Evolution in `school`

1. **Database Path**: `data/school.db` by default. `SCHOOL_DB_PATH` overrides it for tests; unit tests use `:memory:`. Never point a test at `data/school.db`.
2. **Synchronous Execution**: All schema statements must be executed synchronously using `db.exec(...)` or `db.prepare(...).run()`.
3. **Foreign Keys**: Always ensure `PRAGMA foreign_keys = ON;` is enabled.
4. **WAL Mode**: Always maintain `PRAGMA journal_mode = WAL;`.
5. **Ownership**: Per-user tables reference `users(id) ON DELETE CASCADE`. Family data uses `user_id TEXT DEFAULT 'family'` with **no** user foreign key, so deleting a user keeps it.

---

## 2. Adding a New Column to an Existing Table

SQLite supports `ALTER TABLE <table_name> ADD COLUMN <col_name> <type> DEFAULT <val>`.

In [`server/db.js`](../../../server/db.js), append a safe idempotent migration check inside `initDb()`:
```javascript
// Example: Add notes column if it doesn't exist
try {
  const tableInfo = db.prepare("PRAGMA table_info(exams)").all();
  const hasColumn = tableInfo.some(col => col.name === 'notes');
  if (!hasColumn) {
    db.exec("ALTER TABLE exams ADD COLUMN notes TEXT DEFAULT ''");
    console.log("Added 'notes' column to exams table");
  }
} catch (err) {
  console.error("Migration error:", err);
}
```

---

## 3. Adding a New Table

In [`server/db.js`](../../../server/db.js), add the `CREATE TABLE IF NOT EXISTS` block inside `initDb()`:
```sql
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  user_id TEXT DEFAULT 'family',
  child_id TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);
```

---

## 4. Verification

After updating `server/db.js`:
1. Verify database schema via CLI:
   ```bash
   sqlite3 data/school.db ".schema <table_name>"
   ```
2. Run the server tests (add one in `server/__tests__/` for the migration, using `new Database(':memory:')` and `initDb(db)`):
   ```bash
   npm run test:server
   ```
3. Run full E2E test suite to verify no regressions:
   ```bash
   npm run test:e2e
   ```

