import React from 'react';
import * as RN from 'react-native';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { render, fireEvent, act, waitFor } from '@testing-library/react-native';
import { BookOpen, AlertCircle, CalendarDays, Settings, Plus, Globe } from 'lucide-react-native';
import { TestProviders } from './testHelpers';
import { PageHeader } from '../src/components/ui/PageHeader';
import { MobileHeader } from '../src/components/ui/MobileHeader';
import { GlassBackdrop } from '../src/components/ui/GlassBackdrop';
import { DARK_PALETTE, LIGHT_PALETTE } from '../src/lib/colors';
import { AppSidebar, AppSidebarDrawer } from '../src/components/ui/AppSidebar';
import {
  LiquidDock,
  getDockBottomMargin,
  getDockShadowStopOpacity,
  getDockShadowStyle,
  getDockTopBorderColor,
  getDockTopBorderHeight,
} from '../src/components/ui/LiquidDock';
import {
  Button,
  ActionButton,
  SyncButton,
  MenuButton,
  EditButton,
  DestructiveButton,
  LiquidButton,
  HeaderActionButton,
  ModeToggleButton,
} from '../src/components/ui/Buttons';
import {
  ChildBadge,
  StatusBadge,
  SubjectIconBadge,
  UserAvatar,
} from '../src/components/ui/Badges';
import {
  SectionCard,
  InfoBox,
  InfoItem,
  EmptyStateCard,
  NoticeBanner,
  SectionDateHeader,
} from '../src/components/ui/Surfaces';
import {
  FieldLabel,
  FilledInput,
  FilledTextarea,
  IconInput,
  CounterField,
  ReadOnlyPillField,
  TimePresetInput,
  SearchInput,
  SelectField,
  SwitchField,
  ToggleSwitch,
  ColorSwatchPicker,
  LiquidTabs,
} from '../src/components/ui/FormFields';
import { setAppLanguage } from '../src/i18n';
import {
  HomeworkCard,
  IncidentCard,
  ExamCard,
  AdminUserRow,
  PasskeyAccountRow,
  RegisteredPasskeyRow,
} from '../src/components/ui/Cards';
import { ScheduleTable } from '../src/components/ui/ScheduleTable';
import { LiquidDatePicker, DatePickerField } from '../src/components/ui/LiquidDatePicker';
import { SlidingPill, PILL_COLORS } from '../src/components/ui/SlidingPill';
import i18n from '../src/i18n';
import type {
  User,
  ConsolidatedHomeworkItem,
  Incident,
  ExamItem,
  ScheduleLesson,
  ScheduleFinishTime,
} from '../../shared/types';

async function setWindowWidth(width: number) {
  await act(async () => {
    RN.Dimensions.set({
      window: { width, height: 844, scale: 1, fontScale: 1 },
      screen: { width, height: 844, scale: 1, fontScale: 1 },
    });
  });
}

describe('Mobile & Desktop Shared UI Components', () => {
  afterEach(async () => {
    await setWindowWidth(390);
    await act(async () => {
      await i18n.changeLanguage('he');
    });
    jest.restoreAllMocks();
  });

  describe('PageHeader', () => {
    it('renders on desktop width (>= 768) with title, description, and actions', async () => {
      await setWindowWidth(1280);
      const { getByTestId, getByText } = await render(
        <TestProviders>
          <PageHeader
            title="Homework"
            description="Upcoming tasks"
            actions={<Text>HeaderAction</Text>}
          />
        </TestProviders>
      );
      expect(getByTestId('desktop-page-header')).toBeTruthy();
      expect(getByText('Homework')).toBeTruthy();
      expect(getByText('Upcoming tasks')).toBeTruthy();
      expect(getByText('HeaderAction')).toBeTruthy();
    });

    it('renders without description or border when omitted', async () => {
      await setWindowWidth(1280);
      const { getByTestId, getByText } = await render(
        <TestProviders>
          <PageHeader title="Minimal" border={false} />
        </TestProviders>
      );
      expect(getByTestId('desktop-page-header')).toBeTruthy();
      expect(getByText('Minimal')).toBeTruthy();
    });

    it('returns null on mobile width (< 768)', async () => {
      await setWindowWidth(390);
      const { queryByTestId } = await render(
        <TestProviders>
          <PageHeader title="Homework" />
        </TestProviders>
      );
      expect(queryByTestId('desktop-page-header')).toBeNull();
    });

    it('returns null on web even at desktop width (>= 768)', async () => {
      await setWindowWidth(1280);
      const originalPlatform = Platform.OS;
      Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' });
      try {
        const { queryByTestId } = await render(
          <TestProviders>
            <PageHeader title="Homework" />
          </TestProviders>
        );
        expect(queryByTestId('desktop-page-header')).toBeNull();
      } finally {
        Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatform });
      }
    });
  });

  describe('MobileHeader', () => {
    const user: User = {
      id: 'u1',
      username: 'parent1',
      firstName: 'Dana',
      lastName: 'Cohen',
      role: 'user',
      familyRole: 'parent',
    };

    it('renders title, formatted lastSyncedAt, and handles account/sync presses', async () => {
      const onPressAccount = jest.fn();
      const onPressSync = jest.fn();
      const { getByText, getByTestId } = await render(
        <TestProviders>
          <MobileHeader
            title="שיעורי בית"
            user={user}
            lastSyncedAt="2026-04-06T09:15:00"
            onPressAccount={onPressAccount}
            onPressSync={onPressSync}
          />
        </TestProviders>
      );

      expect(getByText('שיעורי בית')).toBeTruthy();
      expect(getByText(/06\/04\/2026 09:15/)).toBeTruthy();

      await fireEvent.press(getByTestId('header-account-button'));
      expect(onPressAccount).toHaveBeenCalledTimes(1);

      await fireEvent.press(getByTestId('header-sync-button'));
      expect(onPressSync).toHaveBeenCalledTimes(1);
    });

    it('supports missing lastSyncedAt and active account state', async () => {
      const { getByText } = await render(
        <TestProviders>
          <MobileHeader
            title="מבחנים"
            user={user}
            isAccountActive={true}
            onPressAccount={jest.fn()}
            onPressSync={jest.fn()}
          />
        </TestProviders>
      );
      expect(getByText('מבחנים')).toBeTruthy();
    });

    it('renders optional endAction in header alongside sync button', async () => {
      const onEndAction = jest.fn();
      const { getByTestId } = await render(
        <TestProviders>
          <MobileHeader
            title="מבחנים"
            user={user}
            onPressAccount={jest.fn()}
            onPressSync={jest.fn()}
            endAction={{
              testID: 'header-end-action',
              icon: Plus,
              accessibilityLabel: 'Add exam',
              onPress: onEndAction,
            }}
          />
        </TestProviders>
      );
      const btn = getByTestId('header-end-action');
      expect(btn).toBeTruthy();
      expect(getByTestId('header-sync-button')).toBeTruthy();
      await fireEvent.press(btn);
      expect(onEndAction).toHaveBeenCalledTimes(1);
    });

    it('renders scroll-animated GlassBackdrop without solid bg on native mobile', async () => {
      const originalOS = RN.Platform.OS;
      RN.Platform.OS = 'ios';
      try {
        const { getByTestId } = await render(
          <TestProviders>
            <MobileHeader
              title="שיעורי בית"
              user={user}
              onPressAccount={jest.fn()}
              onPressSync={jest.fn()}
            />
          </TestProviders>
        );
        const header = getByTestId('mobile-header');
        const flatStyle = RN.StyleSheet.flatten(header.props.style);
        expect(flatStyle.backgroundColor).toBeUndefined();
        expect(getByTestId('mobile-header-glass')).toBeTruthy();
        expect(getByTestId('mobile-header-bottom-border')).toBeTruthy();
      } finally {
        RN.Platform.OS = originalOS;
      }
    });

    it('renders solid background without bottom border on web mobile', async () => {
      const originalOS = RN.Platform.OS;
      RN.Platform.OS = 'web';
      try {
        const { getByTestId, queryByTestId } = await render(
          <TestProviders>
            <MobileHeader
              title="שיעורי בית"
              user={user}
              onPressAccount={jest.fn()}
              onPressSync={jest.fn()}
            />
          </TestProviders>
        );
        const header = getByTestId('mobile-header');
        const flatStyle = RN.StyleSheet.flatten(header.props.style);
        expect(flatStyle.backgroundColor).toBe(LIGHT_PALETTE.background);
        expect(queryByTestId('mobile-header-glass')).toBeNull();
        expect(queryByTestId('mobile-header-bottom-border')).toBeNull();
      } finally {
        RN.Platform.OS = originalOS;
      }
    });
  });

  describe('GlassBackdrop', () => {
    it('renders border by default and omits it when showBorder is false', async () => {
      const withBorder = await render(
        <TestProviders>
          <GlassBackdrop />
        </TestProviders>
      );
      const withoutBorder = await render(
        <TestProviders>
          <GlassBackdrop borderRadius={0} showBorder={false} />
        </TestProviders>
      );

      const hasBorderStyle = (tree: any): boolean => {
        const flat = RN.StyleSheet.flatten(tree?.props?.style);
        if (flat?.borderWidth === 1 && flat?.borderColor === LIGHT_PALETTE.glassBorder) {
          return true;
        }
        const children = Array.isArray(tree?.children) ? tree.children : [];
        return children.some(hasBorderStyle);
      };

      expect(hasBorderStyle(withBorder.toJSON())).toBe(true);
      expect(hasBorderStyle(withoutBorder.toJSON())).toBe(false);
    });

    it('uses light app background RGB with 0.58 transparency in light mode', async () => {
      expect(LIGHT_PALETTE.background).toBe('#f6f7fc');
      expect(LIGHT_PALETTE.glassBg).toBe('rgba(246, 247, 252, 0.58)');

      const tree = (await render(
        <TestProviders>
          <GlassBackdrop borderRadius={0} showBorder={false} />
        </TestProviders>
      )).toJSON();

      const hasBgStyle = (node: any): boolean => {
        const flat = RN.StyleSheet.flatten(node?.props?.style);
        if (flat?.backgroundColor === LIGHT_PALETTE.glassBg) {
          return true;
        }
        const children = Array.isArray(node?.children) ? node.children : [];
        return children.some(hasBgStyle);
      };

      expect(hasBgStyle(tree)).toBe(true);
    });

    it('uses dark app background RGB with 0.56 transparency in dark mode', async () => {
      const schemeSpy = jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
      try {
        expect(DARK_PALETTE.background).toBe('#090d16');
        expect(DARK_PALETTE.glassBg).toBe('rgba(9, 13, 22, 0.56)');

        const tree = (await render(
          <TestProviders>
            <GlassBackdrop borderRadius={0} showBorder={false} />
          </TestProviders>
        )).toJSON();

        const hasBgStyle = (node: any): boolean => {
          const flat = RN.StyleSheet.flatten(node?.props?.style);
          if (flat?.backgroundColor === DARK_PALETTE.glassBg) {
            return true;
          }
          const children = Array.isArray(node?.children) ? node.children : [];
          return children.some(hasBgStyle);
        };

        expect(hasBgStyle(tree)).toBe(true);
      } finally {
        schemeSpy.mockRestore();
      }
    });
  });

  describe('AppSidebar, LiquidDock & LiquidTabs', () => {
    const sampleUser: User = {
      id: 'u1',
      username: 'parent1',
      firstName: 'Dana',
      lastName: 'Cohen',
      role: 'user',
      familyRole: 'parent',
    };

    const navItems = [
      { id: 'homework', label: 'Homework', icon: BookOpen },
      { id: 'incidents', label: 'Incidents', icon: AlertCircle },
      { id: 'schedule', label: 'Schedule', icon: CalendarDays },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];

    it('renders AppSidebar with nav tabs only, app background, no border, and card-colored active pill', async () => {
      await setWindowWidth(1280);
      const onSelectTab = jest.fn();

      const { getByTestId, getByText, queryByTestId } = await render(
        <TestProviders>
          <AppSidebar
            activeTab="homework"
            onSelectTab={onSelectTab}
            navItems={navItems}
          />
        </TestProviders>
      );

      const sidebar = getByTestId('desktop-sidebar');
      expect(sidebar).toBeTruthy();
      expect(queryByTestId('sidebar-account-button')).toBeNull();
      expect(queryByTestId('sidebar-sync-button')).toBeNull();

      const flatSidebarStyle = StyleSheet.flatten(sidebar.props.style);
      expect(flatSidebarStyle.backgroundColor).toBe(LIGHT_PALETTE.background);
      expect(flatSidebarStyle.borderLeftWidth).toBeUndefined();
      expect(flatSidebarStyle.borderRightWidth).toBeUndefined();

      const activeTabStyle = StyleSheet.flatten(
        typeof getByTestId('sidebar-tab-homework').props.style === 'function'
          ? getByTestId('sidebar-tab-homework').props.style({ pressed: false, hovered: false })
          : getByTestId('sidebar-tab-homework').props.style
      );
      expect(activeTabStyle.backgroundColor).toBe(LIGHT_PALETTE.card);
      expect(activeTabStyle.borderWidth).toBe(1);
      expect(activeTabStyle.borderColor).toBe(LIGHT_PALETTE.border);

      await fireEvent.press(getByText('Incidents'));
      expect(onSelectTab).toHaveBeenCalledWith('incidents');
    });

    it('renders MenuButton and MobileHeader hamburger menu button only when onPressMenu is provided', async () => {
      const onPressMenu = jest.fn();
      const { getByTestId, rerender, queryByTestId } = await render(
        <TestProviders>
          <MenuButton testID="menu-btn" onPress={onPressMenu} />
        </TestProviders>
      );
      await fireEvent.press(getByTestId('menu-btn'));
      expect(onPressMenu).toHaveBeenCalledTimes(1);

      const onHeaderMenu = jest.fn();
      await rerender(
        <TestProviders>
          <MobileHeader
            title="Homework"
            user={sampleUser}
            onPressAccount={jest.fn()}
            onPressSync={jest.fn()}
          />
        </TestProviders>
      );
      expect(queryByTestId('header-menu-button')).toBeNull();

      await rerender(
        <TestProviders>
          <MobileHeader
            title="Homework"
            user={sampleUser}
            onPressAccount={jest.fn()}
            onPressSync={jest.fn()}
            onPressMenu={onHeaderMenu}
          />
        </TestProviders>
      );
      await fireEvent.press(getByTestId('header-menu-button'));
      expect(onHeaderMenu).toHaveBeenCalledTimes(1);
    });

    it('renders AppSidebarDrawer when visible and closes on tab select or backdrop press', async () => {
      const onClose = jest.fn();
      const onSelectTab = jest.fn();
      const { getByTestId, getByText } = await render(
        <TestProviders>
          <AppSidebarDrawer
            visible={true}
            onClose={onClose}
            activeTab="homework"
            onSelectTab={onSelectTab}
            navItems={navItems}
          />
        </TestProviders>
      );

      expect(getByTestId('mobile-sidebar-drawer')).toBeTruthy();
      expect(getByTestId('mobile-sidebar-panel')).toBeTruthy();
      expect(getByTestId('desktop-sidebar')).toBeTruthy();
      expect(getByTestId('mobile-sidebar-backdrop')).toHaveStyle({
        backgroundColor: 'transparent',
      });

      await fireEvent.press(getByText('Incidents'));
      expect(onSelectTab).toHaveBeenCalledWith('incidents');
      expect(onClose).toHaveBeenCalledTimes(1);

      await fireEvent.press(getByTestId('mobile-sidebar-backdrop'));
      expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('renders LiquidDock as a footer dock with light top border, 5+ scrollable items, and clamped bottom margin', async () => {
      await setWindowWidth(390);
      expect(getDockBottomMargin(0)).toBe(4);
      expect(getDockBottomMargin(34)).toBe(28);
      expect(getDockTopBorderColor(false)).toBe('rgba(15, 23, 42, 0.13)');
      expect(getDockTopBorderColor(true)).toBe('rgba(255, 255, 255, 0.16)');
      expect(getDockShadowStyle(false)).toBeUndefined();
      expect(getDockShadowStopOpacity(false)).toBe(0.012);
      expect(getDockShadowStopOpacity(true)).toBe(0.05);

      const onSelect = jest.fn();
      const fiveItems = [
        ...navItems,
        { id: 'admin', label: 'Admin', icon: Settings },
      ];
      const { getByText, getByTestId } = await render(
        <TestProviders>
          <LiquidDock items={fiveItems} activeId="homework" onSelect={onSelect} />
        </TestProviders>
      );

      const topBorder = getByTestId('mobile-dock-top-border');
      expect(StyleSheet.flatten(topBorder.props.style).backgroundColor).toBe(
        getDockTopBorderColor(false)
      );
      expect(StyleSheet.flatten(topBorder.props.style).height).toBe(StyleSheet.hairlineWidth);
      expect(getByText('Homework')).toBeTruthy();
      expect(getByText('Admin')).toBeTruthy();
      await fireEvent.press(getByText('Schedule'));
      expect(onSelect).toHaveBeenCalledWith('schedule');
    });

    it('uses hairline top border on native mobile in both modes and 1px on web', async () => {
      const originalOS = RN.Platform.OS;
      RN.Platform.OS = 'ios';
      const schemeSpy = jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
      try {
        expect(getDockTopBorderHeight()).toBe(StyleSheet.hairlineWidth);

        const { getByTestId } = await render(
          <TestProviders>
            <LiquidDock items={navItems} activeId="homework" onSelect={jest.fn()} />
          </TestProviders>
        );
        const topBorder = getByTestId('mobile-dock-top-border');
        const flat = StyleSheet.flatten(topBorder.props.style);
        expect(flat.backgroundColor).toBe('rgba(255, 255, 255, 0.16)');
        expect(flat.height).toBe(StyleSheet.hairlineWidth);

        RN.Platform.OS = 'web';
        expect(getDockTopBorderHeight()).toBe(1);
      } finally {
        schemeSpy.mockRestore();
        RN.Platform.OS = originalOS;
      }
    });

    it('renders LiquidTabs and invokes onChange when switching tabs', async () => {
      const onChange = jest.fn();
      const { getByText } = await render(
        <TestProviders>
          <LiquidTabs
            tabs={[
              { label: 'All', value: 'all' },
              { label: 'Noa', value: 'c1' },
            ]}
            value="all"
            onChange={onChange}
          />
        </TestProviders>
      );
      await fireEvent.press(getByText('Noa'));
      await waitFor(() => {
        expect(onChange).toHaveBeenCalledWith('c1');
      });
    });

    it('renders SlidingPill in dark mode with app background color', async () => {
      expect(PILL_COLORS.dark).toEqual({
        color: 'rgb(9, 13, 22)',
        alpha: 1,
        rgba: 'rgba(9, 13, 22, 1)',
      });

      const tree = (await render(
        <SlidingPill x={0} width={80} height={32} isDark={true} />
      )).toJSON();

      const hasPillBg = (node: any): boolean => {
        const flat = RN.StyleSheet.flatten(node?.props?.style);
        if (flat?.backgroundColor === 'rgb(9, 13, 22)') {
          return true;
        }
        const children = Array.isArray(node?.children) ? node.children : [];
        return children.some(hasPillBg);
      };

      expect(hasPillBg(tree)).toBe(true);
    });
  });

  describe('Buttons & SyncButton States', () => {
    it('renders Button variants and respects disabled & loading', async () => {
      const onPress = jest.fn();
      const { getByText, rerender } = await render(
        <TestProviders>
          <Button label="Save" variant="primary" onPress={onPress} />
        </TestProviders>
      );
      await fireEvent.press(getByText('Save'));
      expect(onPress).toHaveBeenCalledTimes(1);

      await rerender(
        <TestProviders>
          <Button label="Save" variant="outline" onPress={onPress} disabled={true} />
        </TestProviders>
      );
      await fireEvent.press(getByText('Save'));
      expect(onPress).toHaveBeenCalledTimes(1);

      await rerender(
        <TestProviders>
          <Button label="Deleting" variant="destructive" loading={true} onPress={onPress} />
        </TestProviders>
      );
      expect(getByText('Deleting')).toBeTruthy();
    });

    it('renders SyncButton across icon, outline, pill, syncing, and success states', async () => {
      const onSync = jest.fn();
      const { getByTestId, getByText, rerender } = await render(
        <TestProviders>
          <SyncButton variant="pill" syncing={false} onPress={onSync} testID="sync-btn" />
        </TestProviders>
      );
      await fireEvent.press(getByTestId('sync-btn'));
      expect(onSync).toHaveBeenCalledTimes(1);

      await rerender(
        <TestProviders>
          <SyncButton
            variant="outline"
            syncing={true}
            syncingLabel="Syncing..."
            onPress={onSync}
            testID="sync-btn"
          />
        </TestProviders>
      );
      expect(getByText('Syncing...')).toBeTruthy();
      await fireEvent.press(getByTestId('sync-btn'));
      expect(onSync).toHaveBeenCalledTimes(1);

      await rerender(
        <TestProviders>
          <SyncButton
            variant="pill"
            syncing={false}
            success={true}
            successLabel="Done!"
            onPress={onSync}
            testID="sync-btn"
          />
        </TestProviders>
      );
      expect(getByText('Done!')).toBeTruthy();
    });

    it('renders ActionButton, EditButton, DestructiveButton, LiquidButton, HeaderActionButton, and ModeToggleButton', async () => {
      const onEdit = jest.fn();
      const onDelete = jest.fn();
      const onLiquid = jest.fn();
      const onHeaderAction = jest.fn();

      const { getByLabelText, getByText } = await render(
        <TestProviders>
          <View>
            <ActionButton label="Copy" onPress={onLiquid} />
            <EditButton onPress={onEdit} accessibilityLabel="Edit item" />
            <DestructiveButton onPress={onDelete} accessibilityLabel="Delete item" />
            <LiquidButton label="Share" onPress={onLiquid} active={true} />
            <HeaderActionButton icon={Plus} onPress={onHeaderAction} accessibilityLabel="Add item" />
            <HeaderActionButton icon={Plus} variant="success" onPress={onHeaderAction} accessibilityLabel="Active item" />
            <ModeToggleButton />
          </View>
        </TestProviders>
      );

      await fireEvent.press(getByText('Copy'));
      await fireEvent.press(getByText('Share'));
      await fireEvent.press(getByLabelText('Edit item'));
      await fireEvent.press(getByLabelText('Delete item'));
      await fireEvent.press(getByLabelText('Add item'));
      await fireEvent.press(getByLabelText('Active item'));
      await fireEvent.press(getByLabelText(/ערכת נושא|theme/i));

      expect(onLiquid).toHaveBeenCalledTimes(2);
      expect(onEdit).toHaveBeenCalledTimes(1);
      expect(onDelete).toHaveBeenCalledTimes(1);
      expect(onHeaderAction).toHaveBeenCalledTimes(2);
    });
  });

  describe('Badges & Surfaces', () => {
    it('renders ChildBadge variants, StatusBadge variants, SubjectIconBadge, and UserAvatar', async () => {
      const user: User = {
        id: 'u1',
        username: 'noa',
        firstName: 'Noa',
        lastName: 'Levi',
        role: 'user',
        familyRole: 'child',
      };
      const { getByText } = await render(
        <TestProviders>
          <View>
            <ChildBadge name="Noa" colorId="emerald" variant="dot" size="xs" />
            <ChildBadge name="Yoav" colorId="purple" variant="solid" size="sm" />
            <StatusBadge label="Synced" variant="success" />
            <StatusBadge label="Admin" variant="admin" />
            <StatusBadge label="Warning" variant="warning" />
            <StatusBadge label="Error" variant="destructive" />
            <SubjectIconBadge subject="מתמטיקה" variant="solid" />
            <SubjectIconBadge subject="אנגלית" variant="tinted" />
            <UserAvatar user={user} />
          </View>
        </TestProviders>
      );

      expect(getByText('Noa')).toBeTruthy();
      expect(getByText('Yoav')).toBeTruthy();
      expect(getByText('Synced')).toBeTruthy();
      expect(getByText('Admin')).toBeTruthy();
      expect(getByText('NL')).toBeTruthy();
    });

    it('renders SectionCard (divided & plain), InfoBox, InfoItem, EmptyStateCard, NoticeBanner, SectionDateHeader', async () => {
      const onAction = jest.fn();
      const { getByText } = await render(
        <TestProviders>
          <View>
            <SectionCard title="Profile" description="Manage user" divided={true}>
              <Text>Row 1</Text>
              <Text>Row 2</Text>
            </SectionCard>
            <InfoBox columns={2}>
              <InfoItem label="Username" value="dana" />
              <InfoItem label="Role" value="Parent" />
            </InfoBox>
            <EmptyStateCard
              icon={BookOpen}
              title="Nothing here"
              description="No items found"
              action={<Button label="Retry" onPress={onAction} />}
            />
            <NoticeBanner variant="warning" title="Heads up" description="Check settings" />
            <SectionDateHeader title="Monday, 06/04/2026" />
          </View>
        </TestProviders>
      );

      expect(getByText('Profile')).toBeTruthy();
      expect(getByText('Row 1')).toBeTruthy();
      expect(getByText('Row 2')).toBeTruthy();
      expect(getByText('Username')).toBeTruthy();
      expect(getByText('dana')).toBeTruthy();
      expect(getByText('Nothing here')).toBeTruthy();
      expect(getByText('Heads up')).toBeTruthy();
      expect(getByText('Monday, 06/04/2026')).toBeTruthy();
      await fireEvent.press(getByText('Retry'));
      expect(onAction).toHaveBeenCalledTimes(1);
    });

    it('renders collapsible SectionCard collapsed by default and toggles on header press', async () => {
      const { queryByText, getByTestId, getByText } = await render(
        <TestProviders>
          <SectionCard
            title="Collapsible"
            description="Tap to expand"
            collapsible
            headerTestID="collapsible-header"
          >
            <Text>Hidden Content</Text>
          </SectionCard>
        </TestProviders>
      );

      expect(getByText('Collapsible')).toBeTruthy();
      expect(queryByText('Hidden Content')).toBeNull();

      await fireEvent.press(getByTestId('collapsible-header'));
      expect(getByText('Hidden Content')).toBeTruthy();

      await fireEvent.press(getByTestId('collapsible-header'));
      expect(queryByText('Hidden Content')).toBeNull();
    });

    it('stacks action below description in collapsible SectionCard on mobile', async () => {
      await setWindowWidth(390);
      const { getByTestId, queryByTestId, rerender } = await render(
        <TestProviders>
          <SectionCard
            title="Webtop"
            description="Auto sync"
            collapsible
            headerTestID="webtop-header"
            action={<Text testID="webtop-badge">Connected</Text>}
          >
            <Text>Body</Text>
          </SectionCard>
        </TestProviders>
      );

      expect(getByTestId('section-card-stacked-action')).toBeTruthy();
      expect(getByTestId('webtop-badge')).toBeTruthy();

      await setWindowWidth(800);
      await rerender(
        <TestProviders>
          <SectionCard
            title="Webtop"
            description="Auto sync"
            collapsible
            headerTestID="webtop-header"
            action={<Text testID="webtop-badge">Connected</Text>}
          >
            <Text>Body</Text>
          </SectionCard>
        </TestProviders>
      );

      expect(queryByTestId('section-card-stacked-action')).toBeNull();
      expect(getByTestId('webtop-badge')).toBeTruthy();
    });
  });

  describe('FormFields', () => {
    it('renders text inputs, counter bounds, time presets, search, select, switch, and color picker', async () => {
      const onChangeText = jest.fn();
      const onTimeChange = jest.fn();
      const onSearchChange = jest.fn();
      const onSelectChange = jest.fn();
      const onSwitchChange = jest.fn();
      const onColorSelect = jest.fn();

      const { getByText, getByPlaceholderText, getByLabelText, getByRole } = await render(
        <TestProviders>
          <View>
            <FieldLabel label="Subject" description="Enter name" />
            <FilledInput value="Math" onChangeText={onChangeText} placeholder="Subject..." />
            <FilledTextarea value="Notes" onChangeText={onChangeText} placeholder="Notes..." />
            <IconInput icon={Globe} value="" onChangeText={onChangeText} placeholder="URL..." />
            <CounterField label="Hour" currentLength={2} maxLength={10}>
              <Text>Inner</Text>
            </CounterField>
            <ReadOnlyPillField label="Role" value="Parent" />
            <TimePresetInput label="Finish" value="13:30" onChange={onTimeChange} />
            <SearchInput value="math" onChangeText={onSearchChange} placeholder="Search..." />
            <SelectField
              label="Child"
              value="c1"
              options={[
                { label: 'Noa', value: 'c1' },
                { label: 'Yoav', value: 'c2' },
              ]}
              onValueChange={onSelectChange}
            />
            <SwitchField
              label="Auto sync"
              value={false}
              onValueChange={onSwitchChange}
            />
            <ColorSwatchPicker selectedColorId="blue" onSelectColor={onColorSelect} />
          </View>
        </TestProviders>
      );

      expect(getByText('Subject')).toBeTruthy();
      expect(getByText('Parent')).toBeTruthy();

      await fireEvent.changeText(getByPlaceholderText('Subject...'), 'Science');
      expect(onChangeText).toHaveBeenCalledWith('Science');

      expect(getByText('2/10')).toBeTruthy();

      await fireEvent.press(getByLabelText(/נקה חיפוש|clear/i));
      expect(onSearchChange).toHaveBeenCalledWith('');

      await fireEvent.press(getByText('Noa'));
      await fireEvent.press(getByText('Yoav'));
      expect(onSelectChange).toHaveBeenCalledWith('c2');

      await fireEvent.press(getByRole('switch'));
      expect(onSwitchChange).toHaveBeenCalledWith(true);

      await fireEvent.press(getByText('15:00'));
      expect(onTimeChange).toHaveBeenCalledWith('15:00');
    });

    it('ToggleSwitch supports toggle, disabled state, accessibility state, and RTL/LTR direction', async () => {
      const onChange = jest.fn();
      await act(async () => {
        await setAppLanguage('en');
      });

      const { getByRole, rerender } = await render(
        <TestProviders>
          <ToggleSwitch
            value={false}
            onValueChange={onChange}
            accessibilityLabel="Auto sync"
          />
        </TestProviders>
      );

      const switchEl = getByRole('switch');
      expect(switchEl.props.accessibilityState).toEqual({ checked: false, disabled: false });

      await fireEvent.press(switchEl);
      expect(onChange).toHaveBeenCalledWith(true);

      await rerender(
        <TestProviders>
          <ToggleSwitch
            value
            onValueChange={onChange}
            accessibilityLabel="Auto sync"
          />
        </TestProviders>
      );
      expect(getByRole('switch').props.accessibilityState).toEqual({
        checked: true,
        disabled: false,
      });

      await fireEvent.press(getByRole('switch'));
      expect(onChange).toHaveBeenCalledWith(false);

      onChange.mockClear();
      await rerender(
        <TestProviders>
          <ToggleSwitch
            value={false}
            disabled
            onValueChange={onChange}
            accessibilityLabel="Auto sync"
          />
        </TestProviders>
      );
      expect(getByRole('switch').props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
      await fireEvent.press(getByRole('switch'));
      expect(onChange).not.toHaveBeenCalled();

      await act(async () => {
        await setAppLanguage('he');
      });
    });
  });

  describe('Cards (HomeworkCard, IncidentCard, ExamCard, Admin & Passkey Rows)', () => {
    it('renders HomeworkCard with single/multiple hours and optional child badge', async () => {
      const item: ConsolidatedHomeworkItem = {
        id: 'hw-1',
        ids: ['hw-1'],
        studentId: 's1',
        studentName: 'Noa Levi',
        childId: 'c1',
        subject: 'מתמטיקה',
        teacher: 'רונית כהן',
        dueDate: '2026-04-06',
        hourNum: 2,
        hourNums: [2, 3],
        description: 'תרגיל 4',
        lessonSubject: 'שברים',
        completed: false,
        rawData: JSON.stringify({ homeWork: 'עמוד 24 תרגילים 1-5' }),
      };

      const { getByText, queryByText, rerender } = await render(
        <TestProviders>
          <HomeworkCard item={item} childColor="blue" childFirstName="Noa" />
        </TestProviders>
      );

      expect(getByText('מתמטיקה')).toBeTruthy();
      expect(getByText('רונית כהן')).toBeTruthy();
      expect(getByText('Noa')).toBeTruthy();
      expect(getByText(/עמוד 24 תרגילים 1-5/)).toBeTruthy();

      await rerender(
        <TestProviders>
          <HomeworkCard item={item} showChildBadge={false} />
        </TestProviders>
      );
      expect(queryByText('Noa')).toBeNull();
    });

    it('renders IncidentCard with subject and description', async () => {
      const incident: Incident = {
        id: 'inc-1',
        studentId: 's1',
        studentName: 'Noa Levi',
        childId: 'c1',
        date: '2026-04-06',
        type: 'מילה טובה',
        description: 'השתתפות מצוינת בשיעור',
        subject: 'אנגלית',
        teacher: 'דנה',
        hourNum: 1,
        isJustified: true,
      };

      const { getByText } = await render(
        <TestProviders>
          <IncidentCard item={incident} childColor="purple" childFirstName="Noa" />
        </TestProviders>
      );

      expect(getByText('אנגלית')).toBeTruthy();
      expect(getByText('Noa')).toBeTruthy();
      expect(getByText(/השתתפות מצוינת בשיעור/)).toBeTruthy();
    });

    it('shows the IncidentCard delete action only when onDelete is passed', async () => {
      const onDelete = jest.fn();
      const incident: Incident = {
        id: 'inc-del',
        studentId: 's1',
        studentName: 'Noa Levi',
        childId: 'c1',
        date: '2026-04-06',
        type: 'איחור',
        description: '',
        subject: 'אנגלית',
        hourNum: 1,
        isJustified: false,
      };

      const { queryByTestId, getByTestId, rerender } = await render(
        <TestProviders>
          <IncidentCard item={incident} />
        </TestProviders>
      );
      expect(queryByTestId('incident-delete-inc-del')).toBeNull();

      await rerender(
        <TestProviders>
          <IncidentCard item={incident} onDelete={onDelete} />
        </TestProviders>
      );
      await fireEvent.press(getByTestId('incident-delete-inc-del'));
      expect(onDelete).toHaveBeenCalledTimes(1);
    });

    it('renders ExamCard with edit action only when canEdit=true', async () => {
      const onEdit = jest.fn();
      const exam: ExamItem = {
        id: 'ex-1',
        childId: 'c1',
        studentName: 'Noa Levi',
        name: 'מתמטיקה',
        date: '2026-04-10',
        description: 'פרק 3',
        grade: '95',
      };

      const { getByText, getByLabelText, queryByLabelText, rerender } = await render(
        <TestProviders>
          <ExamCard
            exam={exam}
            childColor="emerald"
            childFirstName="Noa"
            canEdit={true}
            onEdit={onEdit}
          />
        </TestProviders>
      );

      expect(getByText('מתמטיקה')).toBeTruthy();
      expect(getByText('10/04/2026')).toBeTruthy();
      expect(getByText(/95/)).toBeTruthy();
      await fireEvent.press(getByLabelText(/ערוך מבחן|edit exam/i));
      expect(onEdit).toHaveBeenCalledTimes(1);

      await rerender(
        <TestProviders>
          <ExamCard
            exam={exam}
            childColor="emerald"
            childFirstName="Noa"
            canEdit={false}
            onEdit={onEdit}
          />
        </TestProviders>
      );
      expect(queryByLabelText(/ערוך מבחן|edit exam/i)).toBeNull();
    });

    it('renders AdminUserRow, PasskeyAccountRow, and RegisteredPasskeyRow', async () => {
      const user: User = {
        id: 'u-1',
        username: 'dana',
        firstName: 'Dana',
        lastName: 'Cohen',
        role: 'admin',
        familyRole: 'parent',
      };
      const onEdit = jest.fn();
      const onReset = jest.fn();
      const onDelete = jest.fn();
      const onPasskey = jest.fn();

      const { getByText } = await render(
        <TestProviders>
          <View>
            <AdminUserRow
              user={user}
              isSelf={false}
              embedded
              onEdit={onEdit}
              onResetPassword={onReset}
              onDelete={onDelete}
            />
            <PasskeyAccountRow
              username="dana-passkey"
              firstName="Passkey"
              lastName="User"
              onPress={onPasskey}
            />
            <RegisteredPasskeyRow
              deviceName="iPhone"
              createdAtLabel="01/04/2026"
              deleteAccessibilityLabel="Delete passkey"
              onDelete={onDelete}
            />
          </View>
        </TestProviders>
      );

      expect(getByText('@dana')).toBeTruthy();
      expect(getByText('iPhone')).toBeTruthy();
      await fireEvent.press(getByText('Passkey User'));
      expect(onPasskey).toHaveBeenCalledTimes(1);
    });
  });

  describe('ScheduleTable & LiquidDatePicker', () => {
    it('renders ScheduleTable lessons and finish times, and only fires edit callbacks when isEditMode=true', async () => {
      const onPressCell = jest.fn();
      const onPressFinishTime = jest.fn();
      const lessons: ScheduleLesson[] = [
        {
          id: 'l-1',
          childId: 'c1',
          dayOfWeek: 0,
          hourNum: 1,
          subject: 'מתמטיקה',
          teacher: 'רונית',
        },
      ];
      const finishTimes: ScheduleFinishTime[] = [
        { id: 'ft-1', childId: 'c1', dayOfWeek: 0, finishTime: '13:30' },
      ];

      const { getByText, rerender } = await render(
        <TestProviders>
          <ScheduleTable
            lessons={lessons}
            finishTimes={finishTimes}
            childColorId="blue"
            currentDayOfWeek={0}
            isEditMode={false}
            onPressCell={onPressCell}
            onPressFinishTime={onPressFinishTime}
          />
        </TestProviders>
      );

      await fireEvent.press(getByText('מתמטיקה'));
      expect(onPressCell).not.toHaveBeenCalled();

      await rerender(
        <TestProviders>
          <ScheduleTable
            lessons={lessons}
            finishTimes={finishTimes}
            childColorId="blue"
            currentDayOfWeek={0}
            isEditMode={true}
            onPressCell={onPressCell}
            onPressFinishTime={onPressFinishTime}
          />
        </TestProviders>
      );

      await fireEvent.press(getByText('מתמטיקה'));
      expect(onPressCell).toHaveBeenCalledWith(0, 1, lessons[0]);

      await fireEvent.press(getByText('13:30'));
      expect(onPressFinishTime).toHaveBeenCalledWith(0, '13:30');
    });

    it('renders LiquidDatePicker, opens calendar modal, and selects Today or Clear', async () => {
      const setDate = jest.fn();
      const { getByText, rerender } = await render(
        <TestProviders>
          <LiquidDatePicker setDate={setDate} />
        </TestProviders>
      );
      expect(getByText('הכל')).toBeTruthy();

      await fireEvent.press(getByText('הכל'));
      await fireEvent.press(getByText('היום'));
      expect(setDate).toHaveBeenCalled();
      expect(setDate.mock.calls[0][0]).toBeInstanceOf(Date);

      await rerender(
        <TestProviders>
          <LiquidDatePicker date={new Date(2026, 9, 28)} setDate={setDate} />
        </TestProviders>
      );
      expect(getByText(/28\/10/)).toBeTruthy();
    });

    it('renders DatePickerField with label and opens modal', async () => {
      const setDate = jest.fn();
      const { getByText } = await render(
        <TestProviders>
          <DatePickerField label="Exam Date" date={new Date(2026, 9, 28)} setDate={setDate} />
        </TestProviders>
      );
      expect(getByText('Exam Date')).toBeTruthy();
      expect(getByText(/28\/10\/2026/)).toBeTruthy();
    });
  });
});
