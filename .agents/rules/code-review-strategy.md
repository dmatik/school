# Four-Agent Code Review Strategy (3 Blue Team + 1 Red Team)

When a code review is requested for changes, branches, or PRs in `school`, always execute this four-agent review protocol using 4 parallel subagents: **3 Blue Team reviewers** and **1 Red Team reviewer**.

---

## 1. Four-Agent Subagent Workflow

Whenever the user asks to "do code review", "review this PR/branch", or "review feature", dispatch four subagents in parallel:

| Reviewer | Role name | Covers |
| :--- | :--- | :--- |
| Blue Team 1 | `code-reviewer-architecture` | Architecture, duplication, types, backend, performance |
| Blue Team 2 | `code-reviewer-ui-testing` | Shared UI & Storybook, i18n, RTL, Jest & Playwright |
| Blue Team 3 | `code-reviewer-mobile` | Native iOS/Android behavior, secure storage, Maestro |
| Red Team | `red-team-reviewer` | Adversarial security and edge cases |

### A. Blue Team 1: Architecture & Code Quality (`code-reviewer-architecture`)
1. **Stack Compliance**: Expo / React Native, React 19 function components, TypeScript 6, Express 5, synchronous Better-SQLite3. No new router, styling or date library.
2. **Zero Duplication**: UI uses `app/src/components/ui/` ([ui-and-i18n.md](ui-and-i18n.md)). Flag re-implemented or duplicated markup as `CHANGES REQUESTED`.
3. **Types & Contracts**: Shared types in `shared/types.ts`; no unjustified `any`.
4. **Data Access**: Parameterized queries, role checks and family scoping per [backend-and-db.md](backend-and-db.md).
5. **Performance & Lifecycle**: Correct hook dependencies, memoization where it matters, cleanup of timers and listeners.

### B. Blue Team 2: UI/UX, i18n & Test Integrity (`code-reviewer-ui-testing`)
1. **Storybook Sync**: New or changed shared components and variants have a story in `app/src/stories/`. Screens use `Modal`/`ConfirmModal` and shared fields and buttons.
2. **i18n**: No hardcoded strings; every key in both `shared/locales/he.json` and `en.json`.
3. **RTL**: `useDirection()` drives direction; no hard-coded left/right. Light and dark both work.
4. **Jest Coverage**: `app/__tests__/` and `server/__tests__/` cover logic, edge inputs and component state.
5. **Playwright Isolation**: E2E tests only in `e2e/`, with dedicated temporary users ([testing-strategy.md](testing-strategy.md)).

### C. Blue Team 3: Native Platforms (`code-reviewer-mobile`)
1. **Expo & RN**: Matches versions in `app/package.json` and [`app/AGENTS.md`](../../app/AGENTS.md); native config in `app.json`/config plugins, not hand-edited `ios/`/`android/`.
2. **UX & Performance**: Safe area insets, keyboard handling, gesture handler and Reanimated without UI-thread stalls, smooth lists.
3. **Native RTL**: Layout is correct on device with native mirroring disabled.
4. **Secure Storage & API Parity**: Tokens go through `app/src/lib/storage.ts` (`expo-secure-store` on native), offline/network errors are handled, and requests match `server/index.js`.
5. **Maestro**: Changed user flows are covered in `app/.maestro/`.

### D. Red Team: Adversarial Security & Reliability (`red-team-reviewer`)
1. **Injection**: SQL injection, XSS, CSV/formula injection.
2. **Authorization**: Child reaching parent or sibling data, user reaching admin routes.
3. **Encoding**: Unicode, control characters, BIDI override (`\u202E`).
4. **Boundaries**: Null/empty input, malformed dates, oversized payloads.
5. **Resources & Concurrency**: Leaks, CPU stalls, rapid repeated actions, race conditions.

---

## 2. Review Output Format

The parent agent aggregates all 4 reviews into a consolidated, actionable report:
1. **Executive Verdict**: `APPROVED`, `APPROVED WITH MINOR SUGGESTIONS`, or `CHANGES REQUESTED`.
2. **Blue Team 1 (Architecture & Code Quality)**: Structural findings, stack compliance, maintainability.
3. **Blue Team 2 (UI, i18n, RTL & Testing)**: Bilingual dictionary checks, RTL layout verification, test coverage & isolation.
4. **Blue Team 3 (Native Platforms)**: iOS/Android behavior, safe areas/gestures, native RTL, secure storage & Maestro coverage.
5. **Red Team (Adversarial Security & Edge Cases)**: Vulnerability probing, injection defense, reliability risks.
6. **Actionable Recommendations & Remediation Plan**: Prioritized list of concrete fixes.
