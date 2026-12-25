# Tri-Agent Development Implementation Strategy

This project utilizes a 3-agent expert methodology for complex feature implementations, architectural shifts, and quality enforcement:

1. **Frontend UI/UX Expert (`frontend-uiux-expert`)**:
   - Expo / React Native, React 19, TypeScript, React Native Storybook.
   - Follows [ui-and-i18n.md](ui-and-i18n.md): shared components in `app/src/components/ui/`, stories in `app/src/stories/`, `shared/locales/` in both languages, `useDirection()` for RTL/LTR.

2. **Backend & DB Expert (`backend-db-expert`)**:
   - Node.js with Express 5 REST API architecture.
   - Better-SQLite3: Strictly synchronous API execution (`db.prepare(...).run()`, `.get()`, `.all()`).
   - Safe, idempotent schema migrations in `server/db.js` (`initDb()`).
   - Shared family data scoping ([backend-and-db.md](backend-and-db.md)), JWT/WebAuthn auth, rate limiting, and cascade safety.

3. **Red Team Expert (`red-team-expert`)**:
   - Adversarial security review, stress testing, and boundary validation.
   - Authorization probing: privilege escalation (child to parent, user to admin), horizontal data leakage between children or users.
   - Input sanitization, parameter tampering, DoS prevention, and edge-case failure modes.
   - Zero-pollution test verification for Jest and Playwright.

---

## Development Lifecycle Workflow

1. **Planning & Architecture Alignment**:
   - Database schema & migration design (handled with `backend-db-expert`).
   - Shared UI component reuse, Storybook additions, & bilingual user flow design (handled with `frontend-uiux-expert`).
   - Threat modeling & authorization boundaries (audited with `red-team-expert`).

2. **Implementation**:
   - Backend schema migrations and API endpoint updates.
   - Bilingual locale synchronization (`he.json` and `en.json`).
   - Shared UI components in `app/src/components/ui/` and stories in `app/src/stories/` first, then screen integration with zero code duplication.

3. **Verification & Hardening**:
   - Unit and component tests with Jest (`npm test`).
   - End-to-end user isolation tests with Playwright (`npm run test:e2e`).
   - Build and linting verification (`npm run lint && npm run build`).

