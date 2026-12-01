import React, { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  Easing,
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeContext';
import { heeboFont } from '../../theme/typography';
import { useDirection } from '../../i18n';
import { SIDEBAR_WIDTH } from '../../hooks/useResponsiveLayout';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

export interface AppSidebarProps {
  activeTab: string;
  onSelectTab: (id: string) => void;
  navItems: SidebarNavItem[];
  sticky?: boolean;
  inDrawer?: boolean;
  testID?: string;
}

export function SidebarNavButton({
  active,
  onPress,
  icon: Icon,
  label,
  testID,
}: {
  active: boolean;
  onPress: () => void;
  icon: LucideIcon;
  label: string;
  testID?: string;
}) {
  const { palette, isDark } = useTheme();
  const { flexRow, textAlign } = useDirection();
  const hoverBg = isDark
    ? 'rgba(255, 255, 255, 0.06)'
    : 'rgba(15, 23, 42, 0.05)';
  const activeBg = palette.card;
  const activeIconFill = isDark
    ? 'rgba(87, 158, 224, 0.24)'
    : 'rgba(59, 130, 196, 0.18)';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.navButton,
        {
          flexDirection: flexRow,
          backgroundColor: active
            ? activeBg
            : hovered
            ? hoverBg
            : 'transparent',
          borderColor: active ? palette.border : 'transparent',
          opacity: pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null,
      ]}
    >
      <Icon
        size={18}
        strokeWidth={active ? 2.2 : 1.85}
        color={active ? palette.primary : palette.mutedForeground}
        fill={active ? activeIconFill : 'none'}
      />
      <Text
        numberOfLines={1}
        style={[
          styles.navLabel,
          heeboFont(active ? '700' : '600'),
          {
            color: active ? palette.primary : palette.mutedForeground,
            textAlign,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function AppSidebar({
  activeTab,
  onSelectTab,
  navItems,
  sticky = false,
  inDrawer = false,
  testID = 'desktop-sidebar',
}: AppSidebarProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === 'web';
  const isStickyWeb = sticky && isWeb;
  const isWebDrawer = inDrawer && isWeb;

  const navButtons = navItems.map((item) => (
    <SidebarNavButton
      key={item.id}
      testID={`sidebar-tab-${item.id}`}
      active={activeTab === item.id}
      onPress={() => onSelectTab(item.id)}
      icon={item.icon}
      label={item.label}
    />
  ));

  const drawerSafeAreaWebStyle =
    !isStickyWeb && !isWebDrawer && isWeb
      ? ({
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        } as any)
      : null;

  return (
    <View
      testID={testID}
      style={[
        styles.sidebar,
        isWebDrawer
          ? isStickyWeb
            ? styles.sidebarStickyWebDrawer
            : styles.sidebarWebDrawer
          : isStickyWeb
          ? [styles.sidebarStickyWeb, { overflowY: 'auto' } as any]
          : styles.sidebarFullHeight,
        {
          width: SIDEBAR_WIDTH,
          backgroundColor: palette.background,
          paddingTop: isStickyWeb || isWebDrawer ? 0 : insets.top,
          paddingBottom: isStickyWeb || isWebDrawer ? 0 : insets.bottom,
        },
        drawerSafeAreaWebStyle,
      ]}
    >
      {isStickyWeb || isWebDrawer ? (
        <View style={styles.navList}>{navButtons}</View>
      ) : (
        <ScrollView
          style={styles.navScroll}
          contentContainerStyle={styles.navList}
          showsVerticalScrollIndicator={false}
        >
          {navButtons}
        </ScrollView>
      )}
    </View>
  );
}

export function AppSidebarDrawer({
  visible,
  onClose,
  onSelectTab,
  ...sidebarProps
}: AppSidebarProps & {
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const { isRTL } = useDirection();
  const isWeb = Platform.OS === 'web';
  const [mounted, setMounted] = useState(visible);
  const [settledOpen, setSettledOpen] = useState(visible);
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const drawerRef = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (!isWeb || typeof document === 'undefined') return;
    const node = drawerRef.current as unknown as HTMLElement | null;
    if (!node) return;
    if (!visible && typeof node.contains === 'function' && node.contains(document.activeElement)) {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
    node.inert = !visible;
  }, [isWeb, visible]);

  useEffect(() => {
    if (isWeb) {
      if (!visible) {
        setSettledOpen(false);
        return;
      }
      const openTimer = setTimeout(() => {
        setSettledOpen(true);
      }, 250);
      return () => clearTimeout(openTimer);
    }

    if (visible) {
      setMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (mounted) {
      Animated.timing(progress, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setMounted(false);
        }
      });
    }
  }, [isWeb, visible, mounted, progress]);

  useEffect(() => {
    if (!visible || !isWeb || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, isWeb, onClose]);

  if (!isWeb && !mounted) {
    return null;
  }

  const closedOffset = isRTL ? SIDEBAR_WIDTH : -SIDEBAR_WIDTH;
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [closedOffset, 0],
  });

  const webRootStyle = isWeb
    ? ({
        overflowX: 'clip',
        visibility: visible ? 'visible' : 'hidden',
        transitionProperty: 'visibility',
        transitionDuration: '0s',
        transitionTimingFunction: 'linear',
        transitionDelay: visible ? '0s' : '200ms',
      } as any)
    : null;

  const isSettledOpen = visible && settledOpen;

  const webPanelStyle = isWeb
    ? ({
        ...(isSettledOpen
          ? {}
          : {
              transform: [{ translateX: visible ? 0 : closedOffset }],
              willChange: 'transform',
            }),
        transitionProperty: 'transform',
        transitionDuration: visible ? '240ms' : '200ms',
        transitionTimingFunction: visible
          ? 'cubic-bezier(0.22, 1, 0.36, 1)'
          : 'cubic-bezier(0.4, 0, 1, 1)',
      } as any)
    : { transform: [{ translateX }] };

  const PanelContainer = isWeb ? View : Animated.View;

  return (
    <View
      ref={drawerRef}
      testID="mobile-sidebar-drawer"
      style={[styles.drawerRoot, webRootStyle]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      <Pressable
        testID="mobile-sidebar-backdrop"
        accessibilityLabel={t('common.close')}
        accessibilityRole="button"
        onPress={onClose}
        style={[StyleSheet.absoluteFill, styles.drawerBackdrop]}
      />

      <PanelContainer
        testID="mobile-sidebar-panel"
        style={[
          styles.drawerPanel,
          isRTL ? styles.drawerPanelRight : styles.drawerPanelLeft,
          { backgroundColor: palette.background },
          webPanelStyle,
        ]}
      >
        <AppSidebar
          {...sidebarProps}
          inDrawer
          sticky
          onSelectTab={(id) => {
            onSelectTab(id);
            onClose();
          }}
        />
      </PanelContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    flexShrink: 0,
  },
  sidebarFullHeight: {
    height: '100%',
  },
  sidebarStickyWeb: {
    position: 'sticky' as any,
    top: 0,
    alignSelf: 'flex-start',
    maxHeight: '100dvh' as any,
  },
  sidebarWebDrawer: {
    alignSelf: 'flex-start',
  },
  sidebarStickyWebDrawer: {
    position: 'sticky' as any,
    top: 0,
    alignSelf: 'flex-start',
  },
  navScroll: {
    flex: 1,
  },
  navList: {
    padding: 12,
    gap: 4,
  },
  navButton: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    gap: 12,
  },
  navLabel: {
    flex: 1,
    fontSize: 14,
  },
  drawerRoot: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 50,
  },
  drawerBackdrop: {
    backgroundColor: 'transparent',
  },
  drawerPanel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
  },
  drawerPanelLeft: {
    left: 0,
  },
  drawerPanelRight: {
    right: 0,
  },
});
