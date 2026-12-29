import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/tokens';

interface StatusToastProps {
  message: string | null;
}

export function StatusToast({ message }: StatusToastProps) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: message ? 1 : 0,
      duration: message ? 180 : 220,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [message, opacity]);

  if (!message) return null;

  return (
    <View style={styles.anchor} pointerEvents="none">
      <Animated.View style={[styles.pill, { opacity }]}>
        <Text style={styles.text} numberOfLines={1}>
          {message}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 24,
    alignItems: 'center',
    zIndex: 100,
  },
  pill: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(15, 21, 34, 0.94)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  text: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
});
