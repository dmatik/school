import React, { startTransition, useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  Platform,
  View,
  Text,
  Pressable,
  ScrollView,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Mask, Path, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeContext';
import { heeboFont } from '../../theme/typography';
import { useDirection } from '../../i18n';
import { GlassBackdrop } from './GlassBackdrop';
import { getScrollVisibilityWebStyle, useOptionalScrollHeader } from './ScrollHeaderContext';

export interface DockTabItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

export function getDockBottomMargin(insetBottom: number): number {
  return Math.max(insetBottom - 6, 4);
}

export function getDockTopBorderColor(isDark: boolean): string {
  return isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.10)';
}

export function getDockTopBorderHeight(isDark: boolean): number {
  return isDark && Platform.OS !== 'web' ? StyleSheet.hairlineWidth : 1;
}

export function getDockShadowStyle(isDark: boolean) {
  if (Platform.OS === 'web') {
    return {
      boxShadow: isDark
        ? '0 -1px 6px rgba(0, 0, 0, 0.10)'
        : '0 -1px 6px rgba(15, 23, 42, 0.025)',
    };
  }
  return undefined;
}

export function getDockShadowStopOpacity(isDark: boolean): number {
  return isDark ? 0.1 : 0.025;
}

function SettingsActiveIcon({
  size,
  color,
  fill,
}: {
  size: number;
  color: string;
  fill: string;
}) {
  const maskId = useId();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <Mask id={maskId}>
          <Rect width="24" height="24" fill="white" />
          <Circle cx="12" cy="12" r="3" fill="black" />
        </Mask>
      </Defs>
      <Path
        d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"
        fill={fill}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        mask={`url(#${maskId})`}
      />
      <Circle
        cx="12"
        cy="12"
        r="3"
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function LiquidDock({
  items,
  activeId,
  onSelect,
  hideOnScroll = true,
}: {
  items: DockTabItem[];
  activeId: string;
  onSelect: (id: string) => void;
  hideOnScroll?: boolean;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { palette, isDark } = useTheme();
  const { flexRow } = useDirection();
  const { width: screenWidth } = useWindowDimensions();
  const scrollCtx = useOptionalScrollHeader();
  const isHidden = hideOnScroll && Boolean(scrollCtx?.isScrolling);
  const visibilityStyle =
    Platform.OS === 'web'
      ? getScrollVisibilityWebStyle(isHidden, 28, 1)
      : { opacity: 1 };
  const inactiveColor = palette.foreground;
  const activeIconFill = isDark
    ? 'rgba(87, 158, 224, 0.26)'
    : 'rgba(59, 130, 196, 0.20)';

  const isScrollable = items.length > 5;
  const horizontalPadding = 8;
  const dockInnerWidth = Math.max(screenWidth - horizontalPadding * 2, 240);
  const scrollableItemWidth = Math.floor(dockInnerWidth / 5);

  const dockShadowGradientId = useId();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const tabLayouts = useRef<Record<string, { x: number; width: number }>>({});
  const [visualActive, setVisualActive] = useState(activeId);

  const scrollToLayout = useCallback(
    (layout: { x: number; width: number }) => {
      if (isScrollable && scrollRef.current) {
        const targetScroll = Math.max(0, layout.x - dockInnerWidth / 2 + layout.width / 2);
        scrollRef.current.scrollTo({ x: targetScroll, animated: true });
      }
    },
    [isScrollable, dockInnerWidth]
  );

  useEffect(() => {
    setVisualActive(activeId);
    const layout = tabLayouts.current[activeId];
    if (layout) {
      scrollToLayout(layout);
    }
  }, [activeId, scrollToLayout]);

  const handlePress = (id: string) => {
    const layout = tabLayouts.current[id];
    if (layout) {
      scrollToLayout(layout);
    }
    setVisualActive(id);
    startTransition(() => {
      onSelect(id);
    });
  };

  const renderTab = (item: DockTabItem) => {
    const Icon = item.icon;
    const active = item.id === visualActive;
    return (
      <Pressable
        key={item.id}
        testID={`dock-tab-${item.id}`}
        accessibilityLabel={item.label}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => handlePress(item.id)}
        onLayout={
          isScrollable
            ? (e) => {
                const { x, width } = e.nativeEvent.layout;
                tabLayouts.current[item.id] = { x, width };
              }
            : undefined
        }
        style={isScrollable ? { width: scrollableItemWidth } : styles.tabPressableFlex}
      >
        <View style={styles.tab}>
          {active && item.id === 'settings' ? (
            <SettingsActiveIcon
              size={24}
              color={palette.primary}
              fill={activeIconFill}
            />
          ) : (
            <Icon
              size={24}
              color={active ? palette.primary : inactiveColor}
              fill={active ? activeIconFill : 'none'}
            />
          )}
          <Text
            numberOfLines={1}
            style={[
              styles.tabLabel,
              {
                color: active ? palette.primary : inactiveColor,
              },
              heeboFont(active ? '600' : '500'),
            ]}
          >
            {item.label}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View
      testID="mobile-dock-container"
      pointerEvents={isHidden ? 'none' : 'auto'}
      accessibilityElementsHidden={isHidden}
      importantForAccessibility={isHidden ? 'no-hide-descendants' : 'yes'}
      style={[styles.wrapper, getDockShadowStyle(isDark), visibilityStyle]}
    >
      {Platform.OS !== 'web' ? (
        <Svg
          testID="mobile-dock-top-shadow"
          pointerEvents="none"
          width="100%"
          height={6}
          style={styles.topShadow}
        >
          <Defs>
            <LinearGradient id={dockShadowGradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop
                offset="0"
                stopColor={isDark ? '#000000' : '#0f172a'}
                stopOpacity={0}
              />
              <Stop
                offset="1"
                stopColor={isDark ? '#000000' : '#0f172a'}
                stopOpacity={getDockShadowStopOpacity(isDark)}
              />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="6" fill={`url(#${dockShadowGradientId})`} />
        </Svg>
      ) : null}
      <View
        testID="mobile-dock"
        accessibilityLabel={t('common.mobile_navigation')}
        style={[styles.dock, { paddingBottom: getDockBottomMargin(insets.bottom) }]}
      >
        <GlassBackdrop borderRadius={0} showBorder={false} />
        <View
          testID="mobile-dock-top-border"
          pointerEvents="none"
          style={[
            styles.topBorder,
            {
              backgroundColor: getDockTopBorderColor(isDark),
              height: getDockTopBorderHeight(isDark),
            },
          ]}
        />
        {isScrollable ? (
          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.dockScroll}
            contentContainerStyle={[styles.dockContentScrollable, { flexDirection: flexRow }]}
          >
            {items.map(renderTab)}
          </ScrollView>
        ) : (
          <View style={[styles.dockContent, { flexDirection: flexRow }]}>
            {items.map(renderTab)}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
  },
  topShadow: {
    position: 'absolute',
    top: -6,
    left: 0,
    right: 0,
    height: 6,
  },
  dock: {
    width: '100%',
    paddingTop: 6,
    overflow: 'hidden',
  },
  topBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
  dockScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  dockContent: {
    alignItems: 'center',
    paddingHorizontal: 8,
    width: '100%',
  },
  dockContentScrollable: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  tabPressableFlex: {
    flex: 1,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 2,
    gap: 2,
  },
  tabLabel: {
    fontSize: 10,
    lineHeight: 12,
    includeFontPadding: false,
  },
});
