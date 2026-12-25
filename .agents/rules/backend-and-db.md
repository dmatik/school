# Backend & SQLite Database Rules

## 1. Better-SQLite3 Synchronous Architecture

The database engine is `better-sqlite3`.

### Critical Rule: Synchronous Calls Only
* `better-sqlite3` is **100% synchronous**.
* **DO NOT** use `await` or callbacks when executing database statements.
* Correct patterns:
  ```js
  // Insert / Update / Delete
  const result = db.prepare('INSERT INTO ... VALUES (?, ?)').run(val1, val2);

  // Single row query
  const row = db.prepare('SELECT * FROM ... WHERE id = ?').get(id);

  // Multi-row query
  const rows = db.prepare('SELECT * FROM ... WHERE user_id = ?').all(userId);
  ```

---

## 2. Family Scoping & Authorization

One installation serves **one family**. Family data (`children`, `incidents`, `homework`, `exams`, `schedule_lessons`, `schedule_day_settings`, `webtop_credentials`) is shared by all of its users and stored with `user_id = 'family'`. **Do not filter family data by `req.user.id`** — parents would see nothing.

1. **Authorize by role on the server**:
   * `authenticate` sets `req.user` (`id`, `role`, `familyRole`, `linkedChildId`).
   * Writes that only parents may make use `requireParent`; user administration uses `requireAdmin`.
   * When `req.user.familyRole === 'child'`, every read and write must be restricted to `req.user.linkedChildId`, ignoring any `childId` sent by the client. With no linked child, return an empty result.
2. **Per-user data** (`authenticators`, profile, password) **must** filter by `req.user.id`.
3. **Prevent SQL Injection**:
   * **Always** use parameterized statements (`?`).
   * Never concatenate or interpolate request values into SQL strings.
4. **Foreign Keys & Cascades**:
   * `PRAGMA foreign_keys = ON;` is set in `getDb()`.
   * Only `authenticators` references `users(id) ON DELETE CASCADE`. Family data deliberately has no user foreign key, so deleting a user keeps it.

---

## 3. Express 5 & API Architecture

* **Authentication Middleware**: All `/api/*` endpoints except `/api/health`, `/api/auth/login` and the passkey login routes require `authenticate` (JWT Bearer).
* **Caching Headers**: A global `/api` middleware sends `Cache-Control: no-store`; do not override it.
* **Error Handling**: Use JSON error responses: `res.status(4xx/5xx).json({ error: '...' })`.
