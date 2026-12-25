---
name: code-review
description: Comprehensive inspection and code review checklist for school. Use when reviewing code changes, validating pull requests, or performing architectural and security inspections.
---

# Code Review & Inspection Checklist

Use this checklist to perform rigorous reviews of any code changes in `school`:

## 1. Security & Authentication Audit
- [ ] **No SQL Injection**: Are all database queries using Better-SQLite3 parameterized queries (`?`)? Zero string interpolation.
- [ ] **Family & Role Isolation**: Are child users restricted to `req.user.linkedChildId`, and are `requireParent` / `requireAdmin` enforced where required? (See `.agents/rules/backend-and-db.md`.)
- [ ] **Authentication Middleware**: Are all new `/api/` endpoints protected by `authenticate` (unless deliberately public)?
- [ ] **Password Security**: Are passwords hashed with `bcrypt.hashSync(password, 10)`?
- [ ] **Secret Leakage**: Are JWT secrets or private keys stored in environment variables, not hardcoded?

## 2. Shared Components, Zero Duplication & Storybook Audit
- [ ] **Zero UI Duplication**: Are screens built from `app/src/components/ui/` (component map in `.agents/rules/ui-and-i18n.md`)?
- [ ] **Modals**: Do dialogs use the shared `Modal` / `ConfirmModal`?
- [ ] **Storybook Sync**: Are new or changed shared components and variants in `app/src/stories/`?

## 3. Internationalization & RTL Check
- [ ] **Zero Hardcoded Text**: Is all visible text using `t('...')`?
- [ ] **Both Locales**: Does every key exist in `shared/locales/he.json` and `shared/locales/en.json`?
- [ ] **Direction**: Does layout come from `useDirection()`, with no hard-coded left/right?

## 4. Database & State Integrity
- [ ] **Synchronous SQLite**: No `await db...` or async wrappers around Better-SQLite3.
- [ ] **Migrations**: Are schema changes idempotent in `initDb()`?
- [ ] **State Synchronization**: Do mutations persist through their REST endpoints and update UI state?

## 5. Test Strategy & Cleanliness
- [ ] **Test Separation**: Jest tests in `app/__tests__/` or `server/__tests__/`, Playwright only in `e2e/`.
- [ ] **CI Boundaries**: Does `ci.yml` still run no Playwright or Maestro?
- [ ] **Playwright Isolation**: Does every E2E test create and delete a dedicated user (`createTestUser` / `deleteTestUser`)?
- [ ] **No Production Records**: Does no test use `admin-default` or `data/school.db`?

## 6. Native iOS / Android Audit
- [ ] **Expo Rules**: Do changes in `app/` follow `app/AGENTS.md` (`npx expo install` for dependencies)?
- [ ] **Safe Areas, Gestures & Performance**: Are insets, keyboard handling and Reanimated handled on both platforms?
- [ ] **Secure Storage**: Are tokens stored through `app/src/lib/storage.ts`?
- [ ] **Maestro**: Are changed user flows covered in `app/.maestro/`?

## 7. Verification Commands
```bash
npm run typecheck
npm run lint
npm run build
npm test
npm run test:e2e
```
