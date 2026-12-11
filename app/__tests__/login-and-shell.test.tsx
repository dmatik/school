import React from 'react';
import { Dimensions, Platform } from 'react-native';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { TestProviders, mockJsonResponse } from './testHelpers';
import App from '../App';
import { LoginScreen } from '../src/screens/LoginScreen';
import { AppSidebar } from '../src/components/ui/AppSidebar';
import { LiquidDock } from '../src/components/ui/LiquidDock';
import { BookOpen, AlertCircle } from 'lucide-react-native';
import * as api from '../src/lib/api';
import type { User } from '../../shared/types';

describe('LoginScreen & Responsive Shell', () => {
  const origFetch = globalThis.fetch;

  afterEach(async () => {
    globalThis.fetch = origFetch;
    await act(async () => {
      Dimensions.set({
        window: { width: 390, height: 844, scale: 1, fontScale: 1 },
        screen: { width: 390, height: 844, scale: 1, fontScale: 1 },
      });
    });
    jest.restoreAllMocks();
  });

  it('submits username and password login and calls onLoginSuccess', async () => {
    const mockUser: User = {
      id: 'u1',
      username: 'parent1',
      firstName: 'Dana',
      lastName: 'Cohen',
      role: 'user',
      familyRole: 'parent',
    };

    jest.spyOn(api, 'verifyServerConnection').mockResolvedValue(true);
    jest.spyOn(api, 'persistSession').mockResolvedValue(undefined);
    globalThis.fetch = jest.fn().mockResolvedValue(
      mockJsonResponse({
        token: 'jwt-123',
        user: mockUser,
      })
    );

    const onLoginSuccess = jest.fn();
    const { getByTestId } = await render(
      <TestProviders>
        <LoginScreen onLoginSuccess={onLoginSuccess} />
      </TestProviders>
    );

    await fireEvent.changeText(getByTestId('server-url-input'), 'https://school.example.com');
    await fireEvent.changeText(getByTestId('username-input'), 'parent1');
    await fireEvent.changeText(getByTestId('password-input'), 'secret123');

    await fireEvent.press(getByTestId('login-submit-button'));

    await waitFor(() => {
      expect(onLoginSuccess).toHaveBeenCalledWith(
        'https://school.example.com',
        'jwt-123',
        mockUser
      );
    });
  });

  it('shows error notice when login fails with 401', async () => {
    jest.spyOn(api, 'verifyServerConnection').mockResolvedValue(true);
    globalThis.fetch = jest.fn().mockResolvedValue(
      mockJsonResponse({ error: 'Invalid credentials' }, false, 401)
    );

    const onLoginSuccess = jest.fn();
    const { getByTestId } = await render(
      <TestProviders>
        <LoginScreen onLoginSuccess={onLoginSuccess} />
      </TestProviders>
    );

    await fireEvent.changeText(getByTestId('server-url-input'), 'https://school.example.com');
    await fireEvent.changeText(getByTestId('username-input'), 'parent1');
    await fireEvent.changeText(getByTestId('password-input'), 'wrong');

    await fireEvent.press(getByTestId('login-submit-button'));

    await waitFor(() => {
      expect(getByTestId('login-error-box')).toBeTruthy();
    });
    expect(onLoginSuccess).not.toHaveBeenCalled();
  });

  it('shows error notice when server is unreachable', async () => {
    jest.spyOn(api, 'verifyServerConnection').mockResolvedValue(false);
    const fetchSpy = jest.fn();
    globalThis.fetch = fetchSpy;

    const { getByTestId } = await render(
      <TestProviders>
        <LoginScreen onLoginSuccess={jest.fn()} />
      </TestProviders>
    );

    await fireEvent.changeText(getByTestId('server-url-input'), 'https://unreachable.example.com');
    await fireEvent.changeText(getByTestId('username-input'), 'parent1');
    await fireEvent.changeText(getByTestId('password-input'), 'secret123');

    await fireEvent.press(getByTestId('login-submit-button'));

    await waitFor(() => {
      expect(getByTestId('login-error-box')).toBeTruthy();
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('prevents submission and shows error when username or password is empty', async () => {
    const fetchSpy = jest.fn();
    globalThis.fetch = fetchSpy;

    const { getByTestId } = await render(
      <TestProviders>
        <LoginScreen onLoginSuccess={jest.fn()} />
      </TestProviders>
    );

    await fireEvent.changeText(getByTestId('server-url-input'), 'https://school.example.com');
    await fireEvent.press(getByTestId('login-submit-button'));

    await waitFor(() => {
      expect(getByTestId('login-error-box')).toBeTruthy();
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('switches navigation chrome between AppSidebar (desktop) and LiquidDock (mobile)', async () => {
    const navItems = [
      { id: 'homework', label: 'Homework', icon: BookOpen },
      { id: 'incidents', label: 'Incidents', icon: AlertCircle },
    ];

    const onSelectDesktop = jest.fn();
    await act(async () => {
      Dimensions.set({
        window: { width: 1280, height: 800, scale: 1, fontScale: 1 },
        screen: { width: 1280, height: 800, scale: 1, fontScale: 1 },
      });
    });

    const desktopView = await render(
      <TestProviders>
        <AppSidebar
          activeTab="homework"
          onSelectTab={onSelectDesktop}
          navItems={navItems}
        />
      </TestProviders>
    );
    expect(desktopView.getByTestId('desktop-sidebar')).toBeTruthy();
    await fireEvent.press(desktopView.getByText('Incidents'));
    expect(onSelectDesktop).toHaveBeenCalledWith('incidents');

    const onSelectMobile = jest.fn();
    await act(async () => {
      Dimensions.set({
        window: { width: 390, height: 844, scale: 1, fontScale: 1 },
        screen: { width: 390, height: 844, scale: 1, fontScale: 1 },
      });
    });

    const mobileView = await render(
      <TestProviders>
        <LiquidDock items={navItems} activeId="homework" onSelect={onSelectMobile} />
      </TestProviders>
    );
    expect(mobileView.getByText('Homework')).toBeTruthy();
    await fireEvent.press(mobileView.getByText('Incidents'));
    expect(onSelectMobile).toHaveBeenCalledWith('incidents');
  });

  it('closes schedule edit mode when switching tabs and when pressing header sync button', async () => {
    const origPlatform = Platform.OS;
    const origAddEventListener = window.addEventListener;
    const origRemoveEventListener = window.removeEventListener;
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' });
    if (typeof window.addEventListener !== 'function') {
      window.addEventListener = jest.fn();
      window.removeEventListener = jest.fn();
    }

    const mockUser: User = {
      id: 'u1',
      username: 'parent1',
      firstName: 'Dana',
      lastName: 'Cohen',
      role: 'user',
      familyRole: 'parent',
    };

    let unmountApp: (() => Promise<void>) | undefined;
    try {
      await act(async () => {
        Dimensions.set({
          window: { width: 1280, height: 800, scale: 1, fontScale: 1 },
          screen: { width: 1280, height: 800, scale: 1, fontScale: 1 },
        });
      });

      jest.spyOn(api, 'hydrateSession').mockImplementation(async () => {
        api.setActiveSession('https://school.example.com', 'jwt-123');
        return {
          serverUrl: 'https://school.example.com',
          token: 'jwt-123',
        };
      });

      jest.spyOn(api, 'apiFetch').mockImplementation(async (path: string) => {
        if (path.includes('/api/auth/me')) {
          return mockJsonResponse({ user: mockUser });
        }
        if (path.includes('/api/webtop/config')) {
          return mockJsonResponse({
            configured: false,
            lastSyncedAt: null,
            linkedChildren: [
              {
                id: 'c1',
                firstName: 'Noa',
                lastName: 'Cohen',
                classCode: 4,
                classNum: 2,
                color: 'blue',
              },
            ],
          });
        }
        if (path.includes('/api/schedule')) {
          return mockJsonResponse({ lessons: [], finishTimes: [] });
        }
        if (path.includes('/api/homework')) {
          return mockJsonResponse({ items: [], children: [] });
        }
        return mockJsonResponse({});
      });

      const { getByTestId, unmount } = await render(<App />);
      unmountApp = unmount;

      await waitFor(() => {
        expect(getByTestId('sidebar-tab-schedule')).toBeTruthy();
      });

      await fireEvent.press(getByTestId('sidebar-tab-schedule'));

      await waitFor(() => {
        expect(getByTestId('schedule-edit-header-btn')).toBeTruthy();
      });

      // Enable edit mode
      await fireEvent.press(getByTestId('schedule-edit-header-btn'));
      expect(getByTestId('schedule-edit-header-btn').props.accessibilityLabel).toMatch(
        /סיום עריכה|Finish editing/
      );

      // Switch to Homework and back to Schedule -> edit mode must be closed
      await fireEvent.press(getByTestId('sidebar-tab-homework'));
      await fireEvent.press(getByTestId('sidebar-tab-schedule'));

      await waitFor(() => {
        expect(getByTestId('schedule-edit-header-btn').props.accessibilityLabel).toMatch(
          /הפעל מצב עריכה|Enable edit mode/
        );
      });

      // Re-enable edit mode and press header sync button -> edit mode must be closed
      await fireEvent.press(getByTestId('schedule-edit-header-btn'));
      expect(getByTestId('schedule-edit-header-btn').props.accessibilityLabel).toMatch(
        /סיום עריכה|Finish editing/
      );

      await fireEvent.press(getByTestId('header-sync-button'));

      await waitFor(() => {
        expect(getByTestId('schedule-edit-header-btn').props.accessibilityLabel).toMatch(
          /הפעל מצב עריכה|Enable edit mode/
        );
      });
    } finally {
      if (unmountApp) await unmountApp();
      Object.defineProperty(Platform, 'OS', { configurable: true, value: origPlatform });
      window.addEventListener = origAddEventListener;
      window.removeEventListener = origRemoveEventListener;
    }
  });

  it('runs web mobile sidebar navigation in 3 steps: highlight, data/header update, then slide-back', async () => {
    const origPlatform = Platform.OS;
    const origAddEventListener = window.addEventListener;
    const origRemoveEventListener = window.removeEventListener;
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' });
    if (typeof window.addEventListener !== 'function') {
      window.addEventListener = jest.fn();
      window.removeEventListener = jest.fn();
    }

    const mockUser: User = {
      id: 'u1',
      username: 'parent1',
      firstName: 'Dana',
      lastName: 'Cohen',
      role: 'user',
      familyRole: 'parent',
    };

    let unmountApp: (() => Promise<void>) | undefined;
    try {
      await act(async () => {
        Dimensions.set({
          window: { width: 390, height: 844, scale: 1, fontScale: 1 },
          screen: { width: 390, height: 844, scale: 1, fontScale: 1 },
        });
      });

      jest.spyOn(api, 'hydrateSession').mockImplementation(async () => {
        api.setActiveSession('https://school.example.com', 'jwt-123');
        return {
          serverUrl: 'https://school.example.com',
          token: 'jwt-123',
        };
      });

      const fetchedUrls: string[] = [];
      globalThis.fetch = jest.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        fetchedUrls.push(url);
        if (url.includes('/api/auth/me')) {
          return mockJsonResponse({ user: mockUser });
        }
        if (url.includes('/api/webtop/config')) {
          return mockJsonResponse({ configured: false, lastSyncedAt: null });
        }
        if (url.includes('/api/homework')) {
          return mockJsonResponse({ items: [], children: [] });
        }
        if (url.includes('/api/incidents')) {
          return mockJsonResponse({ items: [], children: [] });
        }
        if (url.includes('/api/exams')) {
          return mockJsonResponse({ items: [], children: [] });
        }
        return mockJsonResponse({});
      });

      const { getByTestId, queryByTestId, unmount } = await render(<App />);
      unmountApp = unmount;

      await waitFor(() => {
        expect(getByTestId('header-menu-button')).toBeTruthy();
      });

      jest.useFakeTimers();
      const initialTitle = getByTestId('mobile-header-title').props.children;

      // Open web mobile sidebar and let open animation settle (250ms)
      await fireEvent.press(getByTestId('header-menu-button'));
      await act(async () => {
        jest.advanceTimersByTime(260);
      });
      expect(getByTestId('mobile-sidebar-backdrop')).toBeTruthy();

      fetchedUrls.length = 0;

      // Step 1: Select Incidents -> sidebar item highlights immediately; header, data & close wait
      await fireEvent.press(getByTestId('sidebar-tab-incidents'));

      expect(getByTestId('sidebar-tab-incidents').props.accessibilityState).toEqual({
        selected: true,
      });
      expect(getByTestId('mobile-header-title').props.children).toBe(initialTitle);
      expect(fetchedUrls.some((u) => u.includes('/api/incidents'))).toBe(false);
      expect(getByTestId('mobile-sidebar-backdrop')).toBeTruthy();

      // Step 2 (16ms): header & data update while sidebar is still open
      await act(async () => {
        jest.advanceTimersByTime(20);
      });

      expect(getByTestId('mobile-header-title').props.children).not.toBe(initialTitle);
      expect(fetchedUrls.some((u) => u.includes('/api/incidents'))).toBe(true);
      expect(getByTestId('mobile-sidebar-backdrop')).toBeTruthy();

      // Step 3 (+40ms): sidebar slides back closed
      await act(async () => {
        jest.advanceTimersByTime(45);
      });
      expect(queryByTestId('mobile-sidebar-backdrop')).toBeNull();

      // Let slide-back animation finish
      await act(async () => {
        jest.advanceTimersByTime(250);
      });

      const incidentsTitle = getByTestId('mobile-header-title').props.children;

      // Re-open sidebar, select Exams, then manually close via backdrop before Step 2 fires
      await fireEvent.press(getByTestId('header-menu-button'));
      await act(async () => {
        jest.advanceTimersByTime(260);
      });

      fetchedUrls.length = 0;
      await fireEvent.press(getByTestId('sidebar-tab-exams'));
      await fireEvent.press(getByTestId('mobile-sidebar-backdrop'));

      await act(async () => {
        jest.advanceTimersByTime(300);
      });

      expect(getByTestId('mobile-header-title').props.children).toBe(incidentsTitle);
      expect(fetchedUrls.some((u) => u.includes('/api/exams'))).toBe(false);
    } finally {
      if (unmountApp) await unmountApp();
      jest.useRealTimers();
      Object.defineProperty(Platform, 'OS', { configurable: true, value: origPlatform });
      window.addEventListener = origAddEventListener;
      window.removeEventListener = origRemoveEventListener;
    }
  });
});
