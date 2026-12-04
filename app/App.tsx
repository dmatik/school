import React, { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Platform, Pressable, View, Image, StyleSheet, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  BookOpen,
  AlertCircle,
  FileCheck,
  CalendarDays,
  Settings as SettingsIcon,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import './src/i18n';
import { hydrateLanguage, useDirection } from './src/i18n';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { HEEBO_FONTS } from './src/theme/typography';
import {
  DESKTOP_SHELL_MAX_WIDTH,
  DESKTOP_SIDEBAR_GAP,
  SIDEBAR_WIDTH,
  useResponsiveLayout,
} from './src/hooks/useResponsiveLayout';
import {
  IS_COHOSTED_WEB,
  apiFetch,
  clearAuthOnly,
  hydrateSession,
  setActiveSession,
  setOnUnauthorizedHandler,
} from './src/lib/api';
import { useServerSync } from './src/hooks/useServerSync';
import {
  MobileHeader,
  MobileHeaderActionProvider,
  ScrollHeaderProvider,
  WebMobileHeaderActiveProvider,
  WebMobileHeaderProvider,
  useActiveMobileHeaderAction,
  useScrollHeader,
} from './src/components/ui/MobileHeader';
import { AppSidebar, type SidebarNavItem } from './src/components/ui/AppSidebar';
import { WebVersionFooter } from './src/components/ui/Surfaces';
import { LiquidDock, type DockTabItem } from './src/components/ui/LiquidDock';
import { AndroidBlurTarget, AndroidBlurTargetProvider } from './src/components/ui/GlassBackdrop';
import { ModalPortalProvider } from './src/components/ui/ModalPortal';
import { LoginScreen } from './src/screens/LoginScreen';
import { HomeworkScreen } from './src/screens/HomeworkScreen';
import { IncidentsScreen } from './src/screens/IncidentsScreen';
import { ExamsScreen } from './src/screens/ExamsScreen';
import { ScheduleScreen } from './src/screens/ScheduleScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { AccountScreen } from './src/screens/AccountScreen';
import type { User } from '../shared/types';

type AppTab =
  | 'homework'
  | 'incidents'
  | 'exams'
  | 'schedule'
  | 'settings'
  | 'account';

function AppShell() {
  const { t, i18n } = useTranslation();
  const { palette, isDark } = useTheme();
  const { flexRow, isRTL } = useDirection();
  const { isDesktop } = useResponsiveLayout();
  const { resetScroll, switchTabScroll } = useScrollHeader();
  const contentBlurTargetRef = useRef<ComponentRef<typeof View> | null>(null);

  const [booting, setBooting] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('homework');
  const [visitedTabs, setVisitedTabs] = useState<Set<AppTab>>(() => new Set(['homework']));
  const { webtopState, foregroundTrigger, refreshConfig } = useServerSync(Boolean(currentUser));
  const lastSyncedAt = webtopState.lastSyncedAt;

  const [syncTrigger, setSyncTrigger] = useState(0);
  const [tabSyncTriggers, setTabSyncTriggers] = useState<Record<AppTab, number>>({
    homework: 0,
    incidents: 0,
    exams: 0,
    schedule: 0,
    settings: 0,
    account: 0,
  });
  const activeTabRef = useRef<AppTab>(activeTab);
  const visitedTabsRef = useRef<Set<AppTab>>(visitedTabs);
  const activeHeaderAction = useActiveMobileHeaderAction(activeTab);
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);
  useEffect(() => {
    visitedTabsRef.current = visitedTabs;
  }, [visitedTabs]);

  // Case 2 (Return from Background): silently refresh only the currently visible tab
  useEffect(() => {
    if (foregroundTrigger === 0) return;
    const current = activeTabRef.current;
    setTabSyncTriggers((prev) => ({ ...prev, [current]: prev[current] + 1 }));
  }, [foregroundTrigger]);

  const [syncing, setSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [webDrawerPhase, setWebDrawerPhase] = useState<
    'closed' | 'opening' | 'open' | 'closing-prep' | 'closing'
  >('closed');
  const [pendingWebMobileTab, setPendingWebMobileTab] = useState<AppTab | null>(null);
  const pendingWebMobileTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncSuccessTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const webSidebarPanelRef = useRef<ComponentRef<typeof View>>(null);

  const clearPendingWebMobileNav = useCallback(() => {
    if (pendingWebMobileTimerRef.current) {
      clearTimeout(pendingWebMobileTimerRef.current);
      pendingWebMobileTimerRef.current = null;
    }
    setPendingWebMobileTab(null);
  }, []);

  const commitTabSelection = useCallback(
    (nextTab: AppTab, recordHistory = true) => {
      const currentActive = activeTabRef.current;
      switchTabScroll(nextTab);
      const alreadyVisited = visitedTabsRef.current.has(nextTab);
      if (!alreadyVisited) {
        const nextVisited = new Set(visitedTabsRef.current);
        nextVisited.add(nextTab);
        visitedTabsRef.current = nextVisited;
        setVisitedTabs(nextVisited);
      } else if (nextTab !== currentActive) {
        // Case 3 (Dock tab switch): silently refresh only the newly selected tab
        setTabSyncTriggers((prev) => ({ ...prev, [nextTab]: prev[nextTab] + 1 }));
      }
      if (recordHistory && nextTab !== currentActive) {
        tabHistoryRef.current = [...tabHistoryRef.current.slice(-15), currentActive];
      }
      activeTabRef.current = nextTab;
      setActiveTab(nextTab);
      void refreshConfig(false);
    },
    [switchTabScroll, refreshConfig]
  );

  useEffect(() => {
    if (isDesktop) {
      clearPendingWebMobileNav();
      setSidebarOpen(false);
      setWebDrawerPhase('closed');
    }
  }, [isDesktop, clearPendingWebMobileNav]);

  useEffect(() => {
    if (Platform.OS !== 'web' || isDesktop) return;
    let timer: ReturnType<typeof setTimeout> | null = null;

    if (sidebarOpen) {
      setWebDrawerPhase((prev) => (prev === 'open' ? 'open' : 'opening'));
      timer = setTimeout(() => {
        setWebDrawerPhase('open');
      }, 250);
    } else {
      clearPendingWebMobileNav();
      setWebDrawerPhase((prev) => {
        if (prev === 'closed') return 'closed';
        if (prev === 'open') return 'closing-prep';
        return 'closing';
      });
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [sidebarOpen, isDesktop, clearPendingWebMobileNav]);

  useEffect(() => {
    if (Platform.OS !== 'web' || isDesktop) return;
    if (webDrawerPhase === 'closing-prep') {
      if (typeof requestAnimationFrame === 'function') {
        const rafId = requestAnimationFrame(() => {
          setWebDrawerPhase('closing');
        });
        return () => cancelAnimationFrame(rafId);
      }
      setWebDrawerPhase('closing');
      return;
    }
    if (webDrawerPhase === 'closing') {
      const timer = setTimeout(() => {
        setWebDrawerPhase('closed');
      }, 210);
      return () => clearTimeout(timer);
    }
  }, [webDrawerPhase, isDesktop]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const node = webSidebarPanelRef.current as unknown as HTMLElement | null;
    if (!node) return;
    const visible = webDrawerPhase !== 'closed';
    if (
      !visible &&
      typeof node.contains === 'function' &&
      node.contains(document.activeElement)
    ) {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
    node.inert = !visible;
  }, [webDrawerPhase]);

  useEffect(() => {
    if (!sidebarOpen || Platform.OS !== 'web' || isDesktop || typeof window === 'undefined') {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen, isDesktop]);

  useEffect(() => {
    return () => {
      if (syncSuccessTimerRef.current) clearTimeout(syncSuccessTimerRef.current);
      if (pendingWebMobileTimerRef.current) clearTimeout(pendingWebMobileTimerRef.current);
    };
  }, []);

  useEffect(() => {
    resetScroll();
  }, [currentUser?.id, resetScroll]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = t('common.app_title');
    }
  }, [t, i18n.language]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await hydrateLanguage();
      const { serverUrl, token } = await hydrateSession();
      if ((!IS_COHOSTED_WEB && !serverUrl) || !token) {
        if (!cancelled) setBooting(false);
        return;
      }

      try {
        const res = await apiFetch('/api/auth/me');
        if (res.status === 401 || res.status === 403) {
          await clearAuthOnly();
          return;
        }
        if (!res.ok) {
          return;
        }
        const data = await res.json();
        if (!cancelled && data?.user) {
          setCurrentUser(data.user);
        }
      } catch {
        // Transient network/offline error: keep stored token for retry.
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const tabHistoryRef = useRef<AppTab[]>([]);

  const selectTab = useCallback(
    (nextTab: AppTab, recordHistory = true) => {
      const isWebMobileDrawerActive =
        Platform.OS === 'web' &&
        !isDesktop &&
        (sidebarOpen || webDrawerPhase !== 'closed');

      if (isWebMobileDrawerActive) {
        clearPendingWebMobileNav();
        // Step 1: update the sidebar item highlight immediately
        setPendingWebMobileTab(nextTab);
        // Step 2: update header & TabPane and retrieve data
        pendingWebMobileTimerRef.current = setTimeout(() => {
          commitTabSelection(nextTab, recordHistory);
          // Step 3: slide back the sidebar
          pendingWebMobileTimerRef.current = setTimeout(() => {
            pendingWebMobileTimerRef.current = null;
            setPendingWebMobileTab(null);
            setSidebarOpen(false);
          }, 40);
        }, 16);
        return;
      }

      clearPendingWebMobileNav();
      setSidebarOpen(false);
      commitTabSelection(nextTab, recordHistory);
    },
    [isDesktop, sidebarOpen, webDrawerPhase, clearPendingWebMobileNav, commitTabSelection]
  );

  const handleLoginSuccess = (serverUrl: string, token: string, user: User) => {
    resetScroll();
    setActiveSession(serverUrl, token);
    setCurrentUser(user);
    tabHistoryRef.current = [];
    clearPendingWebMobileNav();
    const initialVisited = new Set<AppTab>(['homework']);
    visitedTabsRef.current = initialVisited;
    setVisitedTabs(initialVisited);
    activeTabRef.current = 'homework';
    setActiveTab('homework');
  };

  const handleLogout = useCallback(async () => {
    resetScroll();
    clearPendingWebMobileNav();
    setSidebarOpen(false);
    await clearAuthOnly();
    setCurrentUser(null);
    tabHistoryRef.current = [];
    const initialVisited = new Set<AppTab>(['homework']);
    visitedTabsRef.current = initialVisited;
    setVisitedTabs(initialVisited);
    activeTabRef.current = 'homework';
    setActiveTab('homework');
  }, [resetScroll, clearPendingWebMobileNav]);

  useEffect(() => {
    setOnUnauthorizedHandler(() => {
      void handleLogout();
    });
    return () => setOnUnauthorizedHandler(null);
  }, [handleLogout]);

  useEffect(() => {
    if (!currentUser) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const prev = tabHistoryRef.current.pop();
      if (prev) {
        selectTab(prev, false);
        return true;
      }
      if (activeTabRef.current !== 'homework') {
        selectTab('homework', false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [currentUser, selectTab]);

  const handleGlobalSync = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncSuccess(false);
    if (syncSuccessTimerRef.current) clearTimeout(syncSuccessTimerRef.current);
    try {
      // 1. Immediately refresh internal server state across active views
      setSyncTrigger((prev) => prev + 1);
      const latestCfg = await refreshConfig(false);
      const isConfigured = latestCfg?.configured ?? webtopState.configured;

      // 2. If Webtop is configured, also sync with Webtop and refresh again
      let syncOk = true;
      if (isConfigured) {
        const res = await apiFetch('/api/webtop/sync', {
          method: 'POST',
          timeoutMs: 60000,
        });
        syncOk = res.ok;
        if (res.ok) {
          setSyncTrigger((prev) => prev + 1);
          await refreshConfig(false);
        }
      }

      if (syncOk) {
        setSyncSuccess(true);
        syncSuccessTimerRef.current = setTimeout(() => {
          setSyncSuccess(false);
        }, 2000);
      }
    } catch (err) {
      if (__DEV__) console.error('Global sync failed:', err);
    } finally {
      setSyncing(false);
    }
  };

  const dockItems: DockTabItem[] = useMemo(
    () => [
      { id: 'homework', label: t('common.homework'), icon: BookOpen },
      { id: 'incidents', label: t('common.incidents'), icon: AlertCircle },
      { id: 'exams', label: t('common.exams'), icon: FileCheck },
      { id: 'schedule', label: t('common.schedule'), icon: CalendarDays },
      { id: 'settings', label: t('common.settings_short'), icon: SettingsIcon },
    ],
    [t]
  );

  const sidebarItems: SidebarNavItem[] = useMemo(
    () => [
      { id: 'homework', label: t('common.homework'), icon: BookOpen },
      { id: 'incidents', label: t('common.incidents'), icon: AlertCircle },
      { id: 'exams', label: t('common.exams'), icon: FileCheck },
      { id: 'schedule', label: t('common.schedule'), icon: CalendarDays },
      { id: 'settings', label: t('common.settings'), icon: SettingsIcon },
    ],
    [t]
  );

  const headerTitle = useMemo(() => {
    switch (activeTab) {
      case 'homework':
        return t('homework.title');
      case 'incidents':
        return t('incidents.title');
      case 'exams':
        return t('exams.title');
      case 'schedule':
        return t('schedule.title');
      case 'settings':
        return t('settings.title');
      case 'account':
        return t('account.title');
    }
  }, [activeTab, t]);

  const isWeb = Platform.OS === 'web';
  const isWebDesktop = isWeb && isDesktop;
  const isWebMobile = isWeb && !isDesktop;

  const contentNode = useMemo(() => {
    if (!currentUser) return null;
    return (
      <AndroidBlurTarget
        targetRef={contentBlurTargetRef}
        style={isWebDesktop ? styles.desktopContent : styles.content}
      >
        {visitedTabs.has('homework') && (
          <TabPane active={activeTab === 'homework'}>
            <HomeworkScreen currentUser={currentUser} syncTrigger={syncTrigger + tabSyncTriggers.homework} />
          </TabPane>
        )}
        {visitedTabs.has('incidents') && (
          <TabPane active={activeTab === 'incidents'}>
            <IncidentsScreen currentUser={currentUser} syncTrigger={syncTrigger + tabSyncTriggers.incidents} />
          </TabPane>
        )}
        {visitedTabs.has('exams') && (
          <TabPane active={activeTab === 'exams'}>
            <ExamsScreen currentUser={currentUser} syncTrigger={syncTrigger + tabSyncTriggers.exams} />
          </TabPane>
        )}
        {visitedTabs.has('schedule') && (
          <TabPane active={activeTab === 'schedule'}>
            <ScheduleScreen
              currentUser={currentUser}
              syncTrigger={syncTrigger + tabSyncTriggers.schedule}
              isActive={activeTab === 'schedule'}
            />
          </TabPane>
        )}
        {visitedTabs.has('settings') && (
          <TabPane active={activeTab === 'settings'}>
            <SettingsScreen
              currentUser={currentUser}
              syncTrigger={syncTrigger + tabSyncTriggers.settings}
              onSyncCompleted={() => {
                setSyncTrigger((prev) => prev + 1);
                void refreshConfig(false);
              }}
            />
          </TabPane>
        )}
        {visitedTabs.has('account') && (
          <TabPane active={activeTab === 'account'}>
            <AccountScreen
              currentUser={currentUser}
              syncTrigger={syncTrigger + tabSyncTriggers.account}
              onUserUpdated={setCurrentUser}
              onLogout={handleLogout}
            />
          </TabPane>
        )}
      </AndroidBlurTarget>
    );
  }, [
    isWebDesktop,
    visitedTabs,
    activeTab,
    currentUser,
    syncTrigger,
    tabSyncTriggers,
    refreshConfig,
    handleLogout,
  ]);

  if (booting) {
    return (
      <View style={[styles.bootScreen, { backgroundColor: palette.background }]}>
        <Image
          source={require('./assets/splash-icon.png')}
          style={styles.bootSplashImage}
          resizeMode="contain"
        />
      </View>
    );
  }

  if (!currentUser) {
    return (
      <>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
      </>
    );
  }

  const openTranslateX = isRTL ? -SIDEBAR_WIDTH : SIDEBAR_WIDTH;
  const isWebDrawerSettledOpen = webDrawerPhase === 'open';
  const isWebDrawerVisible = webDrawerPhase !== 'closed';
  const webTrackStyle = (() => {
    if (webDrawerPhase === 'opening') {
      return {
        transform: [{ translateX: openTranslateX }],
        willChange: 'transform',
        transitionProperty: 'transform',
        transitionDuration: '240ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      } as any;
    }
    if (webDrawerPhase === 'closing-prep') {
      return {
        transform: [{ translateX: openTranslateX }],
        willChange: 'transform',
        transitionProperty: 'none',
      } as any;
    }
    if (webDrawerPhase === 'closing') {
      return {
        transform: [{ translateX: 0 }],
        willChange: 'transform',
        transitionProperty: 'transform',
        transitionDuration: '200ms',
        transitionTimingFunction: 'cubic-bezier(0.4, 0, 1, 1)',
      } as any;
    }
    return undefined;
  })();

  const webSidebarPanelStyle = {
    backgroundColor: palette.background,
    ...(isRTL
      ? { marginRight: isWebDrawerSettledOpen ? 0 : -SIDEBAR_WIDTH }
      : { marginLeft: isWebDrawerSettledOpen ? 0 : -SIDEBAR_WIDTH }),
    visibility: isWebDrawerVisible ? 'visible' : 'hidden',
  } as any;

  return (
    <View
      style={[
        styles.shell,
        {
          backgroundColor: palette.background,
          flexDirection: isDesktop && !isWeb ? flexRow : 'column',
        },
      ]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {isWebDesktop ? (
        <View testID="web-desktop-container" style={styles.desktopContainer}>
          <View
            testID="web-desktop-header-wrap"
            style={[styles.desktopHeaderWrap, { backgroundColor: palette.background }]}
          >
            <MobileHeader
              inline
              title={headerTitle}
              user={currentUser}
              lastSyncedAt={lastSyncedAt}
              isAccountActive={activeTab === 'account'}
              onPressAccount={() => selectTab('account')}
              onPressSync={handleGlobalSync}
              syncing={syncing}
              syncSuccess={syncSuccess}
              endAction={activeHeaderAction}
            />
          </View>
          <View style={[styles.desktopBody, { flexDirection: flexRow }]}>
            <AppSidebar
              activeTab={activeTab}
              onSelectTab={(id) => selectTab(id as AppTab)}
              navItems={sidebarItems}
              sticky
            />
            <WebMobileHeaderProvider value={null}>{contentNode}</WebMobileHeaderProvider>
          </View>
          <WebVersionFooter />
        </View>
      ) : isWebMobile ? (
        <View testID="web-mobile-container" style={styles.mobileWebContainer}>
          <View
            testID="web-mobile-header-wrap"
            style={[styles.mobileWebHeaderWrap, { backgroundColor: palette.background }]}
          >
            <MobileHeader
              inline
              title={headerTitle}
              user={currentUser}
              lastSyncedAt={lastSyncedAt}
              isAccountActive={activeTab === 'account'}
              onPressAccount={() => selectTab('account')}
              onPressSync={handleGlobalSync}
              onPressMenu={() => setSidebarOpen((prev) => !prev)}
              syncing={syncing}
              syncSuccess={syncSuccess}
              endAction={activeHeaderAction}
            />
          </View>
          <View testID="web-mobile-body" style={styles.mobileWebBody}>
            <View
              testID="web-mobile-track"
              style={[styles.mobileWebTrack, { flexDirection: flexRow }, webTrackStyle]}
            >
              <View
                ref={webSidebarPanelRef}
                testID="mobile-sidebar-panel"
                style={[styles.mobileWebSidebarPanel, webSidebarPanelStyle]}
              >
                <AppSidebar
                  activeTab={pendingWebMobileTab ?? activeTab}
                  onSelectTab={(id) => selectTab(id as AppTab)}
                  navItems={sidebarItems}
                  inDrawer
                  sticky
                />
              </View>
              <View
                testID="web-mobile-content-slider"
                style={styles.mobileWebContentSlider}
              >
                <WebMobileHeaderProvider value={null}>{contentNode}</WebMobileHeaderProvider>
                <WebVersionFooter />
                {sidebarOpen ? (
                  <Pressable
                    testID="mobile-sidebar-backdrop"
                    accessibilityLabel={t('common.close')}
                    accessibilityRole="button"
                    onPress={() => setSidebarOpen(false)}
                    style={[StyleSheet.absoluteFill, styles.mobileWebBackdrop]}
                  />
                ) : null}
              </View>
            </View>
          </View>
        </View>
      ) : (
        <>
          {isDesktop ? (
            <AppSidebar
              activeTab={activeTab}
              onSelectTab={(id) => selectTab(id as AppTab)}
              navItems={sidebarItems}
            />
          ) : null}

          <WebMobileHeaderProvider value={null}>
            {contentNode}
          </WebMobileHeaderProvider>
        </>
      )}

      {!isDesktop && !isWeb ? (
        <AndroidBlurTargetProvider value={contentBlurTargetRef}>
          <MobileHeader
            title={headerTitle}
            user={currentUser}
            lastSyncedAt={lastSyncedAt}
            isAccountActive={activeTab === 'account'}
            onPressAccount={() => selectTab('account')}
            onPressSync={handleGlobalSync}
            syncing={syncing}
            syncSuccess={syncSuccess}
            endAction={activeHeaderAction}
          />
          <LiquidDock
            items={dockItems}
            activeId={activeTab}
            onSelect={(id) => selectTab(id as AppTab)}
          />
        </AndroidBlurTargetProvider>
      ) : null}
    </View>
  );
}

const STORYBOOK_ENABLED = process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true';

function TabPane({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  const isWeb = Platform.OS === 'web';

  return (
    <WebMobileHeaderActiveProvider value={active}>
      <View
        pointerEvents={active ? 'auto' : 'none'}
        accessibilityElementsHidden={!active}
        importantForAccessibility={active ? 'yes' : 'no-hide-descendants'}
        style={
          isWeb
            ? active
              ? styles.tabPaneWeb
              : styles.tabPaneWebHidden
            : [styles.tabPane, !active && styles.tabPaneHidden]
        }
      >
        {children}
      </View>
    </WebMobileHeaderActiveProvider>
  );
}

export default function App() {
  const systemScheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts(HEEBO_FONTS);

  if (!fontsLoaded && !fontError) {
    return (
      <View
        style={[
          styles.bootScreen,
          { backgroundColor: systemScheme === 'dark' ? '#090d16' : '#f6f7fc' },
        ]}
      >
        <Image
          source={require('./assets/splash-icon.png')}
          style={styles.bootSplashImage}
          resizeMode="contain"
        />
      </View>
    );
  }

  if (STORYBOOK_ENABLED) {
    const StorybookUIRoot = require('./.rnstorybook').default;
    return <StorybookUIRoot />;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ScrollHeaderProvider>
          <MobileHeaderActionProvider>
            <ModalPortalProvider>
              <AppShell />
            </ModalPortalProvider>
          </MobileHeaderActionProvider>
        </ScrollHeaderProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  bootScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bootSplashImage: {
    width: 220,
    height: 220,
  },
  shell: {
    flex: 1,
  },
  desktopContainer: {
    width: '100%',
    maxWidth: DESKTOP_SHELL_MAX_WIDTH,
    alignSelf: 'center',
    flex: 1,
  },
  desktopHeaderWrap: {
    width: '100%',
    paddingTop: 12,
    paddingHorizontal: 24,
  },
  desktopBody: {
    flex: 1,
    width: '100%',
    alignItems: 'flex-start',
    gap: DESKTOP_SIDEBAR_GAP,
  },
  desktopContent: {
    flex: 1,
    minWidth: 0,
  },
  mobileWebContainer: {
    width: '100%',
    flex: 1,
  },
  mobileWebHeaderWrap: {
    width: '100%',
    paddingTop: 8,
    paddingHorizontal: 16,
    position: 'relative',
    zIndex: 60,
  },
  mobileWebBody: {
    flex: 1,
    width: '100%',
  },
  mobileWebTrack: {
    flex: 1,
    width: '100%',
    alignItems: 'stretch',
  },
  mobileWebSidebarPanel: {
    width: SIDEBAR_WIDTH,
    flexShrink: 0,
    alignSelf: 'stretch',
  },
  mobileWebContentSlider: {
    width: '100%',
    flexShrink: 0,
    position: 'relative',
  },
  mobileWebBackdrop: {
    backgroundColor: 'transparent',
    zIndex: 50,
  },
  content: {
    flex: 1,
  },
  tabPane: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  tabPaneHidden: {
    opacity: 0,
  },
  tabPaneWeb: {
    flex: 1,
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
  },
  tabPaneWebHidden: {
    display: 'none',
  },
});
