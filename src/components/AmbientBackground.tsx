import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, DAY_PERIOD_GRADIENTS } from '../theme/tokens';
import { DayPeriod } from '../types/launcher';

interface AmbientBackgroundProps {
  dayPeriod: DayPeriod;
  accentColor?: string;
  backgroundImageUri?: string | null;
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

export function AmbientBackground({
  dayPeriod,
  accentColor,
  backgroundImageUri,
}: AmbientBackgroundProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [backgroundImageUri]);

  const baseGradient = DAY_PERIOD_GRADIENTS[dayPeriod];
  const glowColor = accentColor ?? COLORS.accentBlue;
  const showWallpaper = Boolean(backgroundImageUri && !imageError);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {showWallpaper ? (
        <>
          <Image
            source={{ uri: backgroundImageUri as string }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
          <View style={[StyleSheet.absoluteFill, styles.wallpaperVeil]} />
        </>
      ) : (
        <>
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
        </>
      )}

      {/* Protective top shadow overlay behind the top banner */}
      <LinearGradient
        colors={['rgba(4, 7, 12, 0.90)', 'rgba(4, 7, 12, 0.50)', 'rgba(4, 7, 12, 0)']}
        locations={[0, 0.55, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.topShadowOverlay}
      />

      {/* Protective bottom shadow overlay behind the app ribbon dock */}
      <LinearGradient
        colors={['rgba(4, 7, 12, 0)', 'rgba(4, 7, 12, 0.58)', 'rgba(4, 7, 12, 0.94)']}
        locations={[0, 0.42, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.bottomShadowOverlay}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wallpaperVeil: {
    backgroundColor: 'rgba(6, 9, 15, 0.22)',
  },
  topShadowOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 215,
  },
  bottomShadowOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 195,
  },
});
