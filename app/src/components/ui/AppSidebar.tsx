import React, { useEffect, useRef, useState } from 'react';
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
import { ModalLayer } from './ModalPortal';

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
  testID = 'desktop-sidebar',
}: AppSidebarProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const isStickyWeb = sticky && Platform.OS === 'web';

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
    !isStickyWeb && Platform.OS === 'web'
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
        isStickyWeb ? [styles.sidebarStickyWeb, { overflowY: 'auto' } as any] : styles.sidebarFullHeight,
        {
          width: SIDEBAR_WIDTH,
          backgroundColor: palette.background,
          paddingTop: isStickyWeb ? 0 : insets.top,
          paddingBottom: isStickyWeb ? 0 : insets.bottom,
        },
        drawerSafeAreaWebStyle,
      ]}
    >
      {isStickyWeb ? (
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
  const { isDark } = useTheme();
  const { isRTL } = useDirection();
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    } else if (mounted) {
      Animated.timing(progress, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (finished) {
          setMounted(false);
        }
      });
    }
  }, [visible, mounted, progress]);

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, onClose]);

  if (!mounted) {
    return null;
  }

  const closedOffset = isRTL ? SIDEBAR_WIDTH : -SIDEBAR_WIDTH;
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [closedOffset, 0],
  });

  const drawerShadowStyle =
    Platform.OS === 'web'
      ? ({
          boxShadow: isDark
            ? '0 16px 40px rgba(0, 0, 0, 0.55)'
            : '0 16px 40px rgba(15, 23, 42, 0.18)',
        } as any)
      : {
          shadowColor: '#000',
          shadowOpacity: isDark ? 0.45 : 0.18,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 8 },
          elevation: 16,
        };

  return (
    <ModalLayer
      visible={mounted}
      onRequestClose={onClose}
      animationType="none"
    >
      <View
        testID="mobile-sidebar-drawer"
        style={[
          styles.drawerRoot,
          Platform.OS === 'web' ? styles.drawerRootWeb : null,
        ]}
        pointerEvents={visible ? 'auto' : 'none'}
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.drawerBackdrop, { opacity: progress }]}>
          <Pressable
            testID="mobile-sidebar-backdrop"
            accessibilityLabel={t('common.close')}
            accessibilityRole="button"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.drawerPanel,
            isRTL ? styles.drawerPanelRight : styles.drawerPanelLeft,
            drawerShadowStyle,
            { transform: [{ translateX }] },
          ]}
        >
          <AppSidebar
            {...sidebarProps}
            onSelectTab={(id) => {
              onSelectTab(id);
              onClose();
            }}
          />
        </Animated.View>
      </View>
    </ModalLayer>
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
    flex: 1,
    position: 'relative',
  },
  drawerRootWeb: {
    position: 'fixed' as any,
    top: 0,
    left: 0,
    right: 0,
    height: '100lvh' as any,
    minHeight: '100%',
  },
  drawerBackdrop: {
    backgroundColor: 'rgba(15, 23, 42, 0.42)',
  },
  drawerPanel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    height: '100%',
    width: SIDEBAR_WIDTH,
  },
  drawerPanelLeft: {
    left: 0,
  },
  drawerPanelRight: {
    right: 0,
  },
});
