import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatTemperature } from '../../services/weatherService';
import { COLORS, RADIUS } from '../../theme/tokens';
import { WeatherData } from '../../types/launcher';
import { FocusableCard } from '../FocusableCard';

interface WeatherWidgetProps {
  weather: WeatherData;
  tempUnit: 'C' | 'F';
  loading: boolean;
  onRefresh: () => void;
}

export function WeatherWidget({
  weather,
  tempUnit,
  loading,
  onRefresh,
}: WeatherWidgetProps) {
  const temp = formatTemperature(weather.temperatureC, tempUnit);
  const high = formatTemperature(weather.highC, tempUnit);
  const low = formatTemperature(weather.lowC, tempUnit);

  return (
    <FocusableCard
      onPress={onRefresh}
      focusScale={1.02}
      style={styles.card}
      focusedStyle={styles.cardFocused}
      accessibilityLabel={`Weather in ${weather.city}, ${temp} ${weather.condition}. Press to refresh.`}
      testID="weather-widget"
    >
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          {loading ? (
            <ActivityIndicator size="small" color={COLORS.accentGold} />
          ) : (
            <Ionicons
              name={weather.iconName as any}
              size={20}
              color={weather.isDay ? COLORS.accentGold : COLORS.accentBlue}
            />
          )}
        </View>

        <View style={styles.main}>
          <View style={styles.topLine}>
            <Text style={styles.temp}>{temp}</Text>
            <View style={styles.conditionCol}>
              <Text style={styles.condition} numberOfLines={1}>
                {weather.condition}
              </Text>
              <Text style={styles.city} numberOfLines={1}>
                {weather.city}
                {weather.isFallback ? ' · Offline' : ''}
              </Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaText}>
              H {high}  L {low}
            </Text>
            <View style={styles.dot} />
            <Ionicons name="water-outline" size={11} color={COLORS.textMuted} />
            <Text style={styles.metaText}>{weather.humidity}%</Text>
            <View style={styles.dot} />
            <Ionicons name="leaf-outline" size={11} color={COLORS.textMuted} />
            <Text style={styles.metaText}>{weather.windKmh} km/h</Text>
          </View>
        </View>
      </View>
    </FocusableCard>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    height: 80,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bannerGlass,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  cardFocused: {
    backgroundColor: COLORS.glassStrong,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    flexShrink: 0,
  },
  main: {
    justifyContent: 'center',
    flex: 1,
    minWidth: 0,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  temp: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '400',
    letterSpacing: -0.5,
    marginRight: 9,
    fontVariant: ['tabular-nums'],
  },
  conditionCol: {
    justifyContent: 'center',
    flexShrink: 1,
    minWidth: 0,
  },
  condition: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  city: {
    color: COLORS.textSecondary,
    fontSize: 10.5,
    marginTop: 0,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  metaText: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 2,
  },
});
