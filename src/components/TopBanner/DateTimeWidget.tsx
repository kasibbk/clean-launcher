import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FormattedTime } from '../../hooks/useClock';
import { COLORS, TYPOGRAPHY } from '../../theme/tokens';

interface DateTimeWidgetProps {
  time: FormattedTime;
  dateLabel: string;
  greeting: string;
}

export function DateTimeWidget({ time, dateLabel, greeting }: DateTimeWidgetProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.greeting} numberOfLines={1}>
        {greeting.toUpperCase()}
      </Text>
      <View style={styles.timeRow}>
        <Text style={styles.timeDigits} numberOfLines={1}>
          {time.digits}
        </Text>
        {time.period ? (
          <Text style={styles.period}>{time.period}</Text>
        ) : null}
      </View>
      <Text style={styles.date} numberOfLines={1}>
        {dateLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    paddingRight: 8,
    minWidth: 196,
  },
  greeting: {
    color: COLORS.textMuted,
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.6,
    marginBottom: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  timeDigits: {
    color: COLORS.textPrimary,
    fontSize: TYPOGRAPHY.clockSize,
    fontWeight: '300',
    letterSpacing: -2,
    lineHeight: 60,
    fontVariant: ['tabular-nums'],
  },
  period: {
    color: COLORS.accentBlue,
    fontSize: TYPOGRAPHY.clockPeriodSize,
    fontWeight: '600',
    marginLeft: 6,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  date: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.dateSize,
    fontWeight: '500',
    marginTop: 4,
  },
});
