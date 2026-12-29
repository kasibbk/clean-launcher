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
    paddingRight: 20,
    minWidth: 195,
  },
  greeting: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
    marginBottom: 2,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  timeDigits: {
    color: COLORS.textPrimary,
    fontSize: TYPOGRAPHY.clockSize,
    fontWeight: '300',
    letterSpacing: -1.5,
    lineHeight: 52,
    fontVariant: ['tabular-nums'],
  },
  period: {
    color: COLORS.accentBlue,
    fontSize: TYPOGRAPHY.clockPeriodSize,
    fontWeight: '600',
    marginLeft: 6,
    marginBottom: 9,
    letterSpacing: 0.6,
  },
  date: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.dateSize,
    fontWeight: '500',
    marginTop: 2,
  },
});
