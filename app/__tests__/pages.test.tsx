import React from 'react';
import { Dimensions } from 'react-native';
import { render, waitFor, fireEvent, act } from '@testing-library/react-native';
import { TestProviders, mockJsonResponse } from './testHelpers';
import { HomeworkScreen } from '../src/screens/HomeworkScreen';
import { IncidentsScreen } from '../src/screens/IncidentsScreen';
import { SettingsScreen } from '../src/screens/SettingsScreen';
import { AccountScreen } from '../src/screens/AccountScreen';
import * as api from '../src/lib/api';
import * as passkeyLib from '../src/lib/passkey';
import type { User, WebtopConfig, HomeworkItem, Incident } from '../../shared/types';

const parentUser: User = {
  id: 'u-parent',
  username: 'parent1',
  firstName: 'Dana',
  lastName: 'Cohen',
  role: 'user',
  familyRole: 'parent',
};

const childUser: User = {
  id: 'u-child',
  username: 'noa',
  firstName: 'Noa',
  lastName: 'Cohen',
  role: 'user',
  familyRole: 'child',
  linkedChildId: 'c1',
};

const adminUser: User = {
  id: 'u-admin',
  username: 'admin',
  firstName: 'Admin',
  lastName: 'User',
  role: 'admin',
  familyRole: 'parent',
};

const sampleConfig: WebtopConfig = {
  configured: true,
  username: 'webtop-user',
  selectedChildId: null,
  autoSyncEnabled: true,
  lastSyncedAt: '2026-04-06T08:00:00',
  syncStatus: 'idle',
  syncError: null,
  linkedChildren: [
    {
      id: 'c1',
      firstName: 'נועה',
      lastName: 'כהן',
      classCode: 4,
      classNum: 2,
      color: 'blue',
    },
    {
      id: 'c2',
      firstName: 'יואב',
      lastName: 'כהן',
      classCode: 6,
      classNum: 1,
      color: 'emerald',
    },
  ],
};

const sampleHomework: HomeworkItem[] = [
  {
    id: 'hw-1',
    studentId: 's1',
    studentName: 'נועה כהן',
    childId: 'c1',
    subject: 'מתמטיקה',
    teacher: 'רונית',
    dueDate: '2026-04-06',
    hourNum: 2,
    description: 'עמוד 14 תרגיל 1',
    lessonSubject: 'שברים',
    completed: false,
    rawData: JSON.stringify({ homeWork: 'עמוד 14 תרגיל 1' }),
  },
  {
    id: 'hw-2',
    studentId: 's2',
    studentName: 'יואב כהן',
    childId: 'c2',
    subject: 'אנגלית',
    teacher: 'דנה',
    dueDate: '2026-04-06',
    hourNum: 3,
    description: 'Read page 8',
    lessonSubject: 'Reading',
    completed: false,
    rawData: JSON.stringify({ homeWork: 'Read page 8' }),
  },
];

const sampleIncidents: Incident[] = [
  {
    id: 'inc-1',
    studentId: 's1',
    studentName: 'נועה כהן',
    childId: 'c1',
    date: '2026-04-06',
    type: 'איחור',
    description: 'איחור של 5 דקות',
    subject: 'היסטוריה',
    teacher: 'משה',
    hourNum: 1,
    isJustified: false,
  },
  {
    id: 'inc-2',
    studentId: 's2',
    studentName: 'יואב כהן',
    childId: 'c2',
    date: '2026-04-06',
    type: 'חיסור',
    description: 'היעדרות מוצדקת',
    subject: 'מדעים',
    teacher: 'יעל',
    hourNum: 2,
    isJustified: true,
  },
];

describe('Mobile & Web Application Screens', () => {
  let apiFetchSpy: jest.SpyInstance;

  beforeEach(async () => {
    await act(async () => {
      Dimensions.set({
        window: { width: 390, height: 844, scale: 1, fontScale: 1 },
        screen: { width: 390, height: 844, scale: 1, fontScale: 1 },
      });
    });

    apiFetchSpy = jest.spyOn(api, 'apiFetch').mockImplementation(async (path: string, opts?: any) => {
      if (path === '/api/webtop/config') return mockJsonResponse(sampleConfig);
      if (path.startsWith('/api/homework')) return mockJsonResponse(sampleHomework);
      if (path.startsWith('/api/incidents')) return mockJsonResponse(sampleIncidents);
      if (path === '/api/passkeys') return mockJsonResponse([]);
      if (path === '/api/admin/users') return mockJsonResponse([parentUser, adminUser]);
      if (path === '/api/webtop/sync' && opts?.method === 'POST') {
        return mockJsonResponse({ synced: true, lastSyncedAt: '2026-04-06T10:00:00' });
      }
      if (path === '/api/webtop/auto-sync' && opts?.method === 'PUT') {
        return mockJsonResponse({ autoSyncEnabled: false });
      }
      if (path === '/api/auth/profile' && opts?.method === 'PUT') {
        return mockJsonResponse({ ...parentUser, firstName: 'Dina' });
      }
      return mockJsonResponse({});
    });
  });

  afterEach(async () => {
    apiFetchSpy.mockRestore();
  });

  describe('HomeworkScreen', () => {
    it('renders homework items and filters by search query and child tab', async () => {
      const { getByText, getByRole, queryByText, getByPlaceholderText } = await render(
        <TestProviders>
          <HomeworkScreen currentUser={parentUser} syncTrigger={0} />
        </TestProviders>
      );

      await waitFor(() => {
        expect(getByText('מתמטיקה')).toBeTruthy();
        expect(getByText('אנגלית')).toBeTruthy();
      });

      await fireEvent.press(getByRole('tab', { name: 'נועה' }));

      await waitFor(
        () => {
          expect(getByText('מתמטיקה')).toBeTruthy();
          expect(queryByText('אנגלית')).toBeNull();
        },
        { timeout: 3000 }
      );

      await fireEvent.press(getByRole('tab', { name: 'הכל' }));
      await fireEvent.changeText(getByPlaceholderText(/חיפוש|search/i), 'אנגלית');

      await waitFor(() => {
        expect(getByText('אנגלית')).toBeTruthy();
        expect(queryByText('מתמטיקה')).toBeNull();
      });
    });

    it('renders empty state when homework list is empty', async () => {
      apiFetchSpy.mockImplementation(async (path: string) => {
        if (path === '/api/webtop/config') return mockJsonResponse(sampleConfig);
        if (path.startsWith('/api/homework')) return mockJsonResponse([]);
        return mockJsonResponse({});
      });

      const { getByText } = await render(
        <TestProviders>
          <HomeworkScreen currentUser={parentUser} syncTrigger={0} />
        </TestProviders>
      );

      await waitFor(() => {
        expect(getByText(/אין שיעורי בית|no homework/i)).toBeTruthy();
      });
    });
  });

  describe('IncidentsScreen', () => {
    it('renders incidents and filters by child tab and search query', async () => {
      const { getByText, getByRole, queryByText, getByPlaceholderText } = await render(
        <TestProviders>
          <IncidentsScreen currentUser={parentUser} syncTrigger={0} />
        </TestProviders>
      );

      await waitFor(() => {
        expect(getByText('היסטוריה')).toBeTruthy();
        expect(getByText('מדעים')).toBeTruthy();
      });

      await fireEvent.press(getByRole('tab', { name: 'יואב' }));

      await waitFor(
        () => {
          expect(getByText('מדעים')).toBeTruthy();
          expect(queryByText('היסטוריה')).toBeNull();
        },
        { timeout: 3000 }
      );

      await fireEvent.press(getByRole('tab', { name: 'הכל' }));
      await fireEvent.changeText(getByPlaceholderText(/חיפוש|search/i), '5 דקות');

      await waitFor(() => {
        expect(getByText('היסטוריה')).toBeTruthy();
        expect(queryByText('מדעים')).toBeNull();
      });
    });

    it('renders empty state when incidents list is empty', async () => {
      apiFetchSpy.mockImplementation(async (path: string) => {
        if (path === '/api/webtop/config') return mockJsonResponse(sampleConfig);
        if (path.startsWith('/api/incidents')) return mockJsonResponse([]);
        return mockJsonResponse({});
      });

      const { getByText } = await render(
        <TestProviders>
          <IncidentsScreen currentUser={parentUser} syncTrigger={0} />
        </TestProviders>
      );

      await waitFor(() => {
        expect(getByText(/אין אירועים|no incidents/i)).toBeTruthy();
      });
    });
  });

  describe('IncidentsScreen delete', () => {
    const mockDelete = (status: number) => {
      let remaining = sampleIncidents;
      apiFetchSpy.mockImplementation(async (path: string, opts?: any) => {
        if (path === '/api/webtop/config') return mockJsonResponse(sampleConfig);
        if (opts?.method === 'DELETE') {
          if (status !== 500) remaining = sampleIncidents.slice(1);
          return mockJsonResponse({}, status === 200, status);
        }
        if (path.startsWith('/api/incidents')) return mockJsonResponse(remaining);
        return mockJsonResponse({});
      });
    };

    const renderScreen = (user: User) =>
      render(
        <TestProviders>
          <IncidentsScreen currentUser={user} syncTrigger={0} />
        </TestProviders>
      );

    const deleteCalls = () =>
      apiFetchSpy.mock.calls.filter(([, opts]) => opts?.method === 'DELETE');

    it.each([200, 404])('deletes after confirmation and reloads the list (status %i)', async (status) => {
      mockDelete(status);
      const { getByTestId, getByText, queryByText } = await renderScreen(parentUser);

      await waitFor(() => expect(getByText('היסטוריה')).toBeTruthy());
      await fireEvent.press(getByTestId('incident-delete-inc-1'));
      expect(getByText(/האם למחוק את האירוע/)).toBeTruthy();
      await fireEvent.press(getByText('מחיקה'));

      await waitFor(() => expect(queryByText('היסטוריה')).toBeNull());
      expect(getByText('מדעים')).toBeTruthy();
      expect(deleteCalls()).toEqual([['/api/incidents/inc-1', { method: 'DELETE' }]]);
    });

    it('sends nothing when the popup is cancelled', async () => {
      mockDelete(200);
      const { getByTestId, getByText, queryByText } = await renderScreen(parentUser);

      await waitFor(() => expect(getByText('היסטוריה')).toBeTruthy());
      await fireEvent.press(getByTestId('incident-delete-inc-1'));
      await fireEvent.press(getByText('ביטול'));

      await waitFor(() => expect(queryByText(/האם למחוק את האירוע/)).toBeNull());
      expect(deleteCalls()).toHaveLength(0);
      expect(getByText('היסטוריה')).toBeTruthy();
    });

    it('keeps the popup open and shows an error when deleting fails', async () => {
      mockDelete(500);
      const { getByTestId, getByText } = await renderScreen(parentUser);

      await waitFor(() => expect(getByText('היסטוריה')).toBeTruthy());
      await fireEvent.press(getByTestId('incident-delete-inc-1'));
      await fireEvent.press(getByText('מחיקה'));

      await waitFor(() => expect(getByText('שגיאה במחיקת האירוע')).toBeTruthy());
      expect(getByText('היסטוריה')).toBeTruthy();
    });

    it('shows no delete action to a child', async () => {
      const { getByText, queryByTestId } = await renderScreen(childUser);

      await waitFor(() => expect(getByText('היסטוריה')).toBeTruthy());
      expect(queryByTestId('incident-delete-inc-1')).toBeNull();
    });
  });

  describe('SettingsScreen', () => {
    it('renders sections collapsed by default, expands Webtop config, and triggers manual sync', async () => {
      const onSyncCompleted = jest.fn();
      const { getByText, queryByText, getByTestId } = await render(
        <TestProviders>
          <SettingsScreen
            currentUser={parentUser}
            syncTrigger={0}
            onSyncCompleted={onSyncCompleted}
          />
        </TestProviders>
      );

      expect(queryByText(/נועה כהן/)).toBeNull();
      await fireEvent.press(getByTestId('settings-webtop-header'));

      await waitFor(() => {
        expect(getByText(/נועה כהן/)).toBeTruthy();
        expect(getByText(/יואב כהן/)).toBeTruthy();
      });

      await fireEvent.press(getByText(/סנכרן עכשיו|sync now|סנכרן/i));

      await waitFor(() => {
        expect(apiFetchSpy).toHaveBeenCalledWith(
          '/api/webtop/sync',
          expect.objectContaining({ method: 'POST' })
        );
      });
    });

    it('hides Webtop integration and Users sections for child accounts', async () => {
      const { queryByTestId } = await render(
        <TestProviders>
          <SettingsScreen
            currentUser={childUser}
            syncTrigger={0}
            onSyncCompleted={jest.fn()}
          />
        </TestProviders>
      );

      await waitFor(() => {
        expect(queryByTestId('settings-appearance-card')).toBeTruthy();
        expect(queryByTestId('settings-webtop-card')).toBeNull();
        expect(queryByTestId('settings-users-card')).toBeNull();
      });
    });

    it('hides Users section for regular parent accounts', async () => {
      const { queryByTestId } = await render(
        <TestProviders>
          <SettingsScreen
            currentUser={parentUser}
            syncTrigger={0}
            onSyncCompleted={jest.fn()}
          />
        </TestProviders>
      );

      await waitFor(() => {
        expect(queryByTestId('settings-webtop-card')).toBeTruthy();
        expect(queryByTestId('settings-users-card')).toBeNull();
      });
    });

    it('renders Users section for admin accounts, expands user list, and opens add-user modal', async () => {
      const { getByText, queryByText, getByTestId } = await render(
        <TestProviders>
          <SettingsScreen
            currentUser={adminUser}
            syncTrigger={0}
            onSyncCompleted={jest.fn()}
          />
        </TestProviders>
      );

      expect(queryByText(/Dana Cohen/)).toBeNull();
      await fireEvent.press(getByTestId('settings-users-header'));

      await waitFor(() => {
        expect(getByText(/Dana Cohen/)).toBeTruthy();
        expect(getByText(/Admin User/)).toBeTruthy();
      });

      await fireEvent.press(getByTestId('add-user-btn'));

      await waitFor(() => {
        expect(getByText(/שם משתמש|username/i)).toBeTruthy();
      });
    });
  });

  describe('AccountScreen', () => {
    it('renders sections collapsed by default, expands profile to update via PUT /api/auth/profile, and triggers logout', async () => {
      const onLogout = jest.fn();
      const onUserUpdated = jest.fn();
      const { getByDisplayValue, queryByDisplayValue, getByTestId, getAllByText } = await render(
        <TestProviders>
          <AccountScreen
            currentUser={parentUser}
            onUserUpdated={onUserUpdated}
            onLogout={onLogout}
          />
        </TestProviders>
      );

      expect(getByTestId('account-profile-card')).toBeTruthy();
      expect(getByTestId('account-password-card')).toBeTruthy();
      expect(queryByDisplayValue('Dana')).toBeNull();

      await fireEvent.press(getByTestId('account-profile-header'));

      await waitFor(() => {
        expect(getByDisplayValue('Dana')).toBeTruthy();
        expect(getByDisplayValue('Cohen')).toBeTruthy();
      });

      await fireEvent.changeText(getByDisplayValue('Dana'), 'Dina');
      await fireEvent.press(getAllByText(/שמירה|save/i)[0]);

      await waitFor(() => {
        expect(apiFetchSpy).toHaveBeenCalledWith(
          '/api/auth/profile',
          expect.objectContaining({ method: 'PUT' })
        );
      });

      await fireEvent.press(getByTestId('logout-button'));
      expect(onLogout).toHaveBeenCalledTimes(1);
    });

    it('expands password and passkeys sections and opens add-passkey modal from toolbar button', async () => {
      const isSupportedSpy = jest
        .spyOn(passkeyLib, 'isPasskeySupported')
        .mockResolvedValue(true);
      const fetchPasskeysSpy = jest
        .spyOn(passkeyLib, 'fetchUserPasskeys')
        .mockResolvedValue([]);

      try {
        const { getByTestId, queryByTestId, getByText } = await render(
          <TestProviders>
            <AccountScreen
              currentUser={parentUser}
              onUserUpdated={jest.fn()}
              onLogout={jest.fn()}
            />
          </TestProviders>
        );

        await waitFor(() => {
          expect(getByTestId('account-passkeys-card')).toBeTruthy();
        });

        expect(queryByTestId('add-passkey-button')).toBeNull();
        await fireEvent.press(getByTestId('account-password-header'));
        expect(getByText(/סיסמה נוכחית|current password/i)).toBeTruthy();

        await fireEvent.press(getByTestId('account-passkeys-header'));

        await waitFor(() => {
          expect(getByTestId('add-passkey-button')).toBeTruthy();
        });

        await fireEvent.press(getByTestId('add-passkey-button'));

        await waitFor(() => {
          expect(getByTestId('passkey-name-input')).toBeTruthy();
        });
      } finally {
        isSupportedSpy.mockRestore();
        fetchPasskeysSpy.mockRestore();
      }
    });
  });
});
