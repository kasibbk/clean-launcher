import React, { useCallback, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { COLORS } from '../theme/tokens';

export interface FocusableCardProps {
  children: React.ReactNode | ((state: { focused: boolean }) => React.ReactNode);
  onPress?: () => void;
  onLongPress?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  hasTVPreferredFocus?: boolean;
  focusScale?: number;
  focusBorderColor?: string;
  style?: StyleProp<ViewStyle>;
  focusedStyle?: StyleProp<ViewStyle>;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  packageName?: string;
}

export function FocusableCard({
  children,
  onPress,
  onLongPress,
  onFocus,
  onBlur,
  hasTVPreferredFocus,
  focusScale = 1.05,
  focusBorderColor = COLORS.borderFocus,
  style,
  focusedStyle,
  disabled = false,
  testID,
  accessibilityLabel,
  packageName,
}: FocusableCardProps) {
  const [focused, setFocused] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = useCallback(
    (toValue: number) => {
      Animated.spring(scale, {
        toValue,
        friction: 7,
        tension: 120,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    },
    [scale]
  );

  const handleFocus = useCallback(() => {
    setFocused(true);
    animateTo(focusScale);
    onFocus?.();
  }, [animateTo, focusScale, onFocus]);

  const handleBlur = useCallback(() => {
    setFocused(false);
    animateTo(1);
    onBlur?.();
  }, [animateTo, onBlur]);

  const platformProps: Record<string, any> =
    Platform.OS === 'web'
      ? {
          dataSet: {
            tvFocusable: 'true',
            ...(packageName ? { tvPackage: packageName } : {}),
          },
          tabIndex: disabled ? -1 : 0,
        }
      : {
          hasTVPreferredFocus,
          focusable: !disabled,
          isTVSelectable: !disabled,
        };

  return (
    <Animated.View style={{ transform: [{ scale }], zIndex: focused ? 20 : 1 }}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={450}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onHoverIn={Platform.OS === 'web' ? handleFocus : undefined}
        onHoverOut={Platform.OS === 'web' ? handleBlur : undefined}
        disabled={disabled}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.base,
          style,
          focused && styles.focusedBase,
          focused && { borderColor: focusBorderColor },
          focused && focusedStyle,
          Platform.OS === 'web' && (styles.webReset as any),
        ]}
        {...platformProps}
      >
        {typeof children === 'function' ? children({ focused }) : children}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  focusedBase: {
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 10,
  },
  webReset: {
    outlineStyle: 'none',
    cursor: 'pointer',
  } as any,
});
