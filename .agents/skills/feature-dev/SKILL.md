---
name: feature-dev
description: Guided workflow for designing and implementing full-stack or frontend features in the school repository. Use whenever developing new user-facing functionality or backend endpoints.
---

# Feature Development Runbook

Follow this step-by-step checklist when building new features in `school`:

## Phase 1: Planning & Schema Verification
1. **Analyze Requirements**: Check if the feature impacts the database, API, UI, or i18n.
2. **Database Update (if needed)**:
   - Check schema in `server/db.js`.
   - Add new columns using `ALTER TABLE ... ADD COLUMN` inside `initDb()` with default fallback values.
   - For a new table, choose family or per-user ownership (see `.agents/skills/db-migration/SKILL.md`).
3. **Type Definitions**: Update `shared/types.ts`.

## Phase 2: Backend API Implementation
1. In `server/index.js`, add the route(s).
2. Attach `authenticate` (and `requireParent` / `requireAdmin` if restricted).
3. Use parameterized queries and the family/child scoping in `.agents/rules/backend-and-db.md`.
4. Validate the payload and return clear error statuses (`400`, `404`, `500`).

## Phase 3: Internationalization (i18n)
1. Add keys to **both** `shared/locales/en.json` and `shared/locales/he.json` before writing component code.
2. Ensure Hebrew strings read naturally with correct punctuation.

## Phase 4: Shared UI & Storybook (Zero Code Duplication)
1. Build screens in `app/src/screens/` from `app/src/components/ui/` (component map in `.agents/rules/ui-and-i18n.md`).
2. Create or extend a shared component before using a new pattern in a screen.
3. Add or update its story in `app/src/stories/`.
4. Apply `useDirection()` and theme colors; handle loading, empty (`EmptyStateCard`) and error states.
5. **New tab or view**: add it to `AppTab` in `app/App.tsx`, and to `AppSidebar` and `LiquidDock`.

## Phase 5: Verification & Testing
1. **Jest**: add tests in `app/__tests__/` or `server/__tests__/`; run `npm test`.
2. **Playwright**: if a web workflow changed, add a test in `e2e/` using `createTestUser` / `deleteTestUser`; run `npm run test:e2e`.
3. **Maestro**: if a native flow changed, update `app/.maestro/`.
4. **Typecheck, Lint & Build**:
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```
