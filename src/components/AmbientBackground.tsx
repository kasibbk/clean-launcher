import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, DAY_PERIOD_GRADIENTS } from '../theme/tokens';
import { DayPeriod } from '../types/launcher';

interface AmbientBackgroundProps {
  dayPeriod: DayPeriod;
  accentColor?: string;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) {
    return `rgba(56, 189, 248, ${alpha})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(56, 189, 248, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function AmbientBackground({ dayPeriod, accentColor }: AmbientBackgroundProps) {
  const baseGradient = DAY_PERIOD_GRADIENTS[dayPeriod];
  const glowColor = accentColor ?? COLORS.accentBlue;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={baseGradient}
        locations={[0, 0.55, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[hexToRgba(glowColor, 0.22), hexToRgba(glowColor, 0.05), 'transparent']}
        locations={[0, 0.42, 0.85]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.85, y: 0.9 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['transparent', 'rgba(56, 189, 248, 0.06)', 'rgba(6, 8, 13, 0.5)']}
        locations={[0, 0.65, 1]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
