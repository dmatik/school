---
name: test-writing
description: Guide and recipes for writing unit, component, and end-to-end tests in school. Use when adding tests for new features, fixing regressions, or setting up test fixtures.
---

# Test Writing Runbook & Recipes

Follow these recipes when creating tests in `school`:

---

## 1. Jest Tests

Two suites, both run by `npm test`:

* **Server & shared modules**: `server/__tests__/*.test.ts` (Node ESM, `npm run test:server`). Use `new Database(':memory:')` with `initDb(db)`.
* **App components**: `app/__tests__/*.test.{ts,tsx}` (`jest-expo` + `@testing-library/react-native`, `npm run test:web`).

### Component template:
```tsx
import React from 'react';
import { describe, it, expect } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { BookOpen } from 'lucide-react-native';
import { TestProviders } from './testHelpers';
import { EmptyStateCard } from '../src/components/ui/Surfaces';

describe('EmptyStateCard', () => {
  it('shows its title', async () => {
    const { getByText } = await render(
      <TestProviders>
        <EmptyStateCard icon={BookOpen} title="Nothing here" />
      </TestProviders>
    );
    expect(getByText('Nothing here')).toBeTruthy();
  });
});
```

### Best Practices:
* `render`, `rerender` and `fireEvent` are async in this Testing Library version: `await` them.
* Wrap components in `TestProviders`; use `mockJsonResponse` for `fetch` mocks.
* Test edge cases: empty states, invalid submissions, disabled buttons, both languages (`setAppLanguage`).

---

## 2. Playwright E2E Tests (`e2e/*.spec.ts`)

Playwright tests run against real browsers and verify the real SQLite database and Express server.

### Template with Test User Isolation:
```ts
import { test, expect } from '@playwright/test';
import {
  createTestUser,
  deleteTestUser,
  cleanupAllTestUsers,
  loginWithUser,
  TestUser
} from './helpers/auth';

test.describe('My Feature E2E Flow', () => {
  let testUser: TestUser;

  test.beforeAll(() => {
    // Clean any orphaned records from prior aborted runs
    cleanupAllTestUsers();
  });

  test.beforeEach(async ({ page }) => {
    // Create dedicated user and log in
    testUser = createTestUser('admin');
    await loginWithUser(page, testUser);
  });

  test.afterEach(async () => {
    // Teardown: Cascading delete removes user and all associated data
    if (testUser) {
      deleteTestUser(testUser.id);
    }
  });

  test.afterAll(() => {
    cleanupAllTestUsers();
  });

  test('completes full user interaction flow', async ({ page }) => {
    // Use role-based or ID-based locators
    const actionButton = page.getByRole('button', { name: /save|שמור/i });
    await expect(actionButton).toBeVisible();
    await actionButton.click();

    // Verify persistence across page refresh
    await page.reload();
    await expect(page.locator('main')).toBeVisible();
  });
});
```

### Best Practices:
* **Never use strict CSS class chains** (e.g. `div > div > button.bg-blue`). Use accessible locators: `page.getByRole('button', { name: ... })` or `locator('#id')`.
* **Handle Strict Mode**: If a locator matches multiple elements, specify `.first()` or `.nth(i)`.
* **Headed Mode**: To watch tests execute with slow motion, run `npm run test:e2e:headed`.

