import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatDate } from '../hooks/useClock';
import {
  formatEventTimeRange,
  formatRelativeEventTime,
  getEventsForDate,
  getUpcomingEvents,
} from '../services/googleCalendarService';
import { COLORS, RADIUS } from '../theme/tokens';
import { CalendarEvent } from '../types/launcher';
import { FocusableCard } from './FocusableCard';

interface CalendarEventsModalProps {
  visible: boolean;
  selectedDate: Date | null;
  today: Date;
  use24Hour: boolean;
  events: CalendarEvent[];
  hasConnectedCalendars: boolean;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onClearSelectedDate: () => void;
  onRefresh: () => void;
  onOpenSettings: () => void;
}

export function CalendarEventsModal({
  visible,
  selectedDate,
  today,
  use24Hour,
  events,
  hasConnectedCalendars,
  loading,
  error,
  onClose,
  onClearSelectedDate,
  onRefresh,
  onOpenSettings,
}: CalendarEventsModalProps) {
  const visibleEvents = useMemo(() => {
    if (selectedDate) {
      return getEventsForDate(
        events,
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate()
      );
    }
    return getUpcomingEvents(events, today, 20);
  }, [events, selectedDate, today]);

  const title = selectedDate ? formatDate(selectedDate) : 'Upcoming Events';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panel} onPress={() => {}}>
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <Ionicons name="calendar" size={20} color={COLORS.accentBlue} />
              <Text style={styles.title}>{title}</Text>
              {selectedDate ? (
                <FocusableCard
                  focusScale={1.04}
                  onPress={onClearSelectedDate}
                  style={styles.smallPill}
                  focusedStyle={styles.btnFocused}
                >
                  <Text style={styles.smallPillText}>Show All Upcoming</Text>
                </FocusableCard>
              ) : null}
            </View>

            <View style={styles.headerActions}>
              <FocusableCard
                focusScale={1.06}
                onPress={onRefresh}
                style={styles.iconBtn}
                focusedStyle={styles.btnFocused}
                accessibilityLabel="Sync calendar events"
              >
                {loading ? (
                  <ActivityIndicator size="small" color={COLORS.accentBlue} />
                ) : (
                  <Ionicons name="refresh" size={18} color={COLORS.textPrimary} />
                )}
              </FocusableCard>

              <FocusableCard
                focusScale={1.06}
                onPress={() => {
                  onClose();
                  onOpenSettings();
                }}
                style={styles.iconBtn}
                focusedStyle={styles.btnFocused}
                accessibilityLabel="Open calendar settings"
              >
                <Ionicons name="settings-outline" size={18} color={COLORS.textPrimary} />
              </FocusableCard>

              <FocusableCard
                hasTVPreferredFocus
                focusScale={1.06}
                onPress={onClose}
                style={styles.iconBtn}
                focusedStyle={styles.btnFocused}
                accessibilityLabel="Close calendar events"
              >
                <Ionicons name="close" size={20} color={COLORS.textPrimary} />
              </FocusableCard>
            </View>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={16} color={COLORS.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            {!hasConnectedCalendars && visibleEvents.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={32} color={COLORS.accentBlue} />
                <Text style={styles.emptyTitle}>No Calendars Connected</Text>
                <Text style={styles.emptySub}>
                  Add one or more Google Calendar iCal (.ics) links, API keys, or Demo Events in Calendar Settings.
                </Text>
                <FocusableCard
                  focusScale={1.04}
                  onPress={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  style={styles.connectBtn}
                  focusedStyle={styles.connectBtnFocused}
                >
                  <Text style={styles.connectBtnText}>Open Calendar Settings</Text>
                </FocusableCard>
              </View>
            ) : visibleEvents.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="checkmark-circle-outline" size={30} color={COLORS.accentEmerald} />
                <Text style={styles.emptyTitle}>No events found</Text>
                <Text style={styles.emptySub}>
                  {selectedDate
                    ? 'Nothing scheduled for this day.'
                    : 'You are all clear for the upcoming weeks.'}
                </Text>
              </View>
            ) : (
              visibleEvents.map((ev) => {
                const accent = ev.color || COLORS.accentBlue;
                const startDate = new Date(ev.startIso);
                return (
                  <View key={ev.id} style={styles.eventCard}>
                    <View style={[styles.eventAccent, { backgroundColor: accent }]} />
                    <View style={styles.eventContent}>
                      <View style={styles.eventTop}>
                        <Text style={styles.eventTitle}>{ev.title}</Text>
                        <View style={[styles.badge, { backgroundColor: `${accent}26` }]}>
                          <Text style={[styles.badgeText, { color: accent }]}>
                            {formatRelativeEventTime(ev, today)}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.metaRow}>
                        <Ionicons name="time-outline" size={13} color={COLORS.textMuted} />
                        <Text style={styles.metaText}>
                          {formatDate(startDate)} · {formatEventTimeRange(ev, use24Hour)}
                        </Text>
                        {ev.calendarName ? (
                          <View style={[styles.sourceTag, { borderColor: `${accent}55` }]}>
                            <Text style={[styles.sourceTagText, { color: accent }]}>
                              {ev.calendarName}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      {ev.location ? (
                        <View style={styles.metaRow}>
                          <Ionicons name="location-outline" size={13} color={COLORS.textMuted} />
                          <Text style={styles.metaText}>{ev.location}</Text>
                        </View>
                      ) : null}

                      {ev.description ? (
                        <Text style={styles.description} numberOfLines={3}>
                          {ev.description}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 12, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  panel: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '84%',
    backgroundColor: '#101521',
    borderRadius: RADIUS.banner,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    flex: 1,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '600',
  },
  smallPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glass,
    borderColor: COLORS.borderSubtle,
  },
  smallPillText: {
    color: COLORS.accentBlue,
    fontSize: 11.5,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glass,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnFocused: {
    backgroundColor: COLORS.glassStrong,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(251, 113, 133, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.35)',
    marginBottom: 12,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    flex: 1,
  },
  scrollBody: {
    gap: 10,
    paddingBottom: 6,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '600',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  connectBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.textPrimary,
  },
  connectBtnFocused: {
    backgroundColor: COLORS.accentBlue,
  },
  connectBtnText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: '700',
  },
  eventCard: {
    flexDirection: 'row',
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    overflow: 'hidden',
  },
  eventAccent: {
    width: 4,
  },
  eventContent: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 5,
  },
  eventTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  eventTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  sourceTag: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  sourceTagText: {
    fontSize: 10,
    fontWeight: '600',
  },
  description: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
});
