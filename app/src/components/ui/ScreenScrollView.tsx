import React, { forwardRef } from 'react';
import {
  Animated,
  Platform,
  View,
  StyleSheet,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export interface ScreenScrollViewProps extends ScrollViewProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/**
 * Adaptive screen scroll container:
 * - On web (both mobile and desktop), renders a plain <View> in normal document flow so
 *   top-level window scrolling triggers browser chrome collapse and sticky sidebars.
 * - On native iOS/Android, renders <Animated.ScrollView>.
 */
export const ScreenScrollView = forwardRef<any, ScreenScrollViewProps>(
  function ScreenScrollView(
    { children, style, contentContainerStyle, ...scrollViewProps },
    ref
  ) {
    if (Platform.OS === 'web') {
      return (
        <View style={[styles.webContainer, contentContainerStyle, styles.webBottomPadding]}>
          {children}
        </View>
      );
    }

    return (
      <Animated.ScrollView
        ref={ref}
        style={style}
        contentContainerStyle={contentContainerStyle}
        {...scrollViewProps}
      >
        {children}
      </Animated.ScrollView>
    );
  }
);

const styles = StyleSheet.create({
  webContainer: {
    flexGrow: 1,
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
  },
  webBottomPadding: {
    paddingBottom: 24,
  },
});
