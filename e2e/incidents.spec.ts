import { test, expect } from '@playwright/test';
import { randomBytes } from 'crypto';
import { createTestUser, deleteTestUser, loginWithUser, TestUser } from './helpers/auth';
import { getDb } from '../server/db.js';

const db = getDb();

test.describe('Incident deletion', () => {
  let parent: TestUser | null = null;
  let child: TestUser | null = null;
  let incidentId: string | null = null;

  const insertIncident = (userId: string) => {
    const id = `e2e_inc_${randomBytes(4).toString('hex')}`;
    db.prepare(`
      INSERT INTO incidents (id, user_id, student_name, date, type, subject, hour_num, created_at)
      VALUES (?, ?, 'E2E Student', '2026-12-01', 'E2E Incident', 'E2E Subject', 1, ?)
    `).run(id, userId, new Date().toISOString());
    return id;
  };

  const incidentExists = (id: string) => Boolean(db.prepare('SELECT 1 FROM incidents WHERE id = ?').get(id));

  test.afterEach(() => {
    if (incidentId) db.prepare('DELETE FROM incidents WHERE id = ?').run(incidentId);
    incidentId = null;
    if (parent) deleteTestUser(parent.id);
    parent = null;
    if (child) deleteTestUser(child.id);
    child = null;
  });

  test('parent deletes an incident after confirming and it stays deleted', async ({ page }) => {
    parent = createTestUser('admin');
    incidentId = insertIncident(parent.id);
    await loginWithUser(page, parent);
    await page.getByTestId('sidebar-tab-incidents').click();

    const deleteButton = page.getByTestId(`incident-delete-${incidentId}`);
    await deleteButton.click();
    await expect(page.getByText(/האם למחוק את האירוע|delete this incident/)).toBeVisible();
    await page.getByRole('button', { name: /^(מחיקה|Delete)$/ }).click();

    await expect(deleteButton).toHaveCount(0);
    await page.reload();
    await page.getByTestId('sidebar-tab-incidents').click();
    await expect(page.getByTestId('incidents-search-input')).toBeVisible();
    await expect(deleteButton).toHaveCount(0);
    expect(incidentExists(incidentId)).toBe(false);
  });

  test('child cannot delete an incident through the API', async ({ request }) => {
    child = createTestUser('user', 'child');
    incidentId = insertIncident(child.id);

    const login = await request.post('/api/auth/login', {
      data: { username: child.username, password: child.password },
    });
    const { token } = await login.json();
    const res = await request.delete(`/api/incidents/${incidentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    expect(res.status()).toBe(403);
    expect(incidentExists(incidentId)).toBe(true);
  });
});
