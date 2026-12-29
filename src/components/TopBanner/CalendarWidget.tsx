import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  formatEventTimeRange,
  formatRelativeEventTime,
  getEventsForDate,
  getNextUpcomingEvent,
  getUpcomingEvents,
} from '../../services/googleCalendarService';
import { COLORS, RADIUS } from '../../theme/tokens';
import { CalendarDesign, CalendarEvent } from '../../types/launcher';
import {
  buildCalendarMonth,
  shiftMonth,
  WEEKDAY_LABELS,
} from '../../utils/calendar';
import { FocusableCard } from '../FocusableCard';

export const CALENDAR_CARD_HEIGHT = 142;

interface CalendarWidgetProps {
  today: Date;
  use24Hour: boolean;
  design: CalendarDesign;
  hasConnectedCalendars: boolean;
  events: CalendarEvent[];
  loading: boolean;
  onOpenEventDetails: (selectedDate?: Date) => void;
  onOpenCalendarSettings: () => void;
}

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const DATE_PILL_WIDTH = 40;
const DATE_PILL_GAP = 5;
const DATE_ITEM_LENGTH = DATE_PILL_WIDTH + DATE_PILL_GAP;

export function CalendarWidget({
  today,
  use24Hour,
  design,
  hasConnectedCalendars,
  events,
  loading,
  onOpenEventDetails,
  onOpenCalendarSettings,
}: CalendarWidgetProps) {
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDate = today.getDate();

  const [view, setView] = useState({ year: todayYear, month: todayMonth });
  const [selectedDay, setSelectedDay] = useState(todayDate);
  const prevTodayRef = useRef({ year: todayYear, month: todayMonth, day: todayDate });
  const horizontalListRef = useRef<FlatList<number>>(null);

  useEffect(() => {
    const prev = prevTodayRef.current;
    if (prev.year !== todayYear || prev.month !== todayMonth || prev.day !== todayDate) {
      setView((current) =>
        current.year === prev.year && current.month === prev.month
          ? { year: todayYear, month: todayMonth }
          : current
      );
      if (view.year === prev.year && view.month === prev.month && selectedDay === prev.day) {
        setSelectedDay(todayDate);
      }
      prevTodayRef.current = { year: todayYear, month: todayMonth, day: todayDate };
    }
  }, [todayYear, todayMonth, todayDate, view.year, view.month, selectedDay]);

  const calendar = useMemo(
    () => buildCalendarMonth(view.year, view.month),
    [view.year, view.month]
  );

  const isViewingCurrentMonth =
    view.year === todayYear && view.month === todayMonth;

  const eventDotColorByDay = useMemo(() => {
    const map = new Map<number, string>();
    for (let d = 1; d <= calendar.daysInMonth; d += 1) {
      const dayEvents = getEventsForDate(events, view.year, view.month, d);
      if (dayEvents.length > 0) {
        map.set(d, dayEvents[0].color || COLORS.accentEmerald);
      }
    }
    return map;
  }, [events, calendar.daysInMonth, view.year, view.month]);

  const nextEvent = useMemo(
    () => getNextUpcomingEvent(events, today),
    [events, today]
  );

  const upcomingEvents = useMemo(
    () => getUpcomingEvents(events, today, 3),
    [events, today]
  );

  const selectedDateEvents = useMemo(
    () => getEventsForDate(events, view.year, view.month, selectedDay),
    [events, view.year, view.month, selectedDay]
  );

  const daysList = useMemo(
    () => Array.from({ length: calendar.daysInMonth }, (_, i) => i + 1),
    [calendar.daysInMonth]
  );

  useEffect(() => {
    if (design !== 'horizontal') return;
    const targetDay = isViewingCurrentMonth ? todayDate : 1;
    setSelectedDay(targetDay);
    const index = Math.max(0, targetDay - 1);
    const timer = setTimeout(() => {
      try {
        horizontalListRef.current?.scrollToIndex({
          index,
          animated: true,
          viewPosition: 0.35,
        });
      } catch {
        // Safe fallback if list isn't mounted yet
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [design, view.year, view.month, isViewingCurrentMonth, todayDate]);

  const handleJumpToday = () => {
    setView({ year: todayYear, month: todayMonth });
    setSelectedDay(todayDate);
  };

  const handleShiftMonth = (delta: number) => {
    setView((prev) => shiftMonth(prev.year, prev.month, delta));
  };

  const renderMonthHeader = () => (
    <View style={styles.header}>
      <FocusableCard
        onPress={handleJumpToday}
        focusScale={1.04}
        style={styles.monthBtn}
        focusedStyle={styles.btnFocused}
        accessibilityLabel={
          isViewingCurrentMonth
            ? calendar.monthLabel
            : `${calendar.monthLabel}. Press to jump to current month.`
        }
        testID="calendar-month-label"
      >
        <Text style={styles.monthLabel} numberOfLines={1}>
          {calendar.monthLabel}
        </Text>
      </FocusableCard>

      <View style={styles.navRow}>
        {loading ? (
          <ActivityIndicator size="small" color={COLORS.accentBlue} style={styles.spinner} />
        ) : null}
        <FocusableCard
          onPress={() => handleShiftMonth(-1)}
          focusScale={1.12}
          style={styles.navBtn}
          focusedStyle={styles.btnFocused}
          accessibilityLabel="Previous month"
          testID="calendar-prev-month"
        >
          <Ionicons name="chevron-back" size={12} color={COLORS.textSecondary} />
        </FocusableCard>

        <FocusableCard
          onPress={() => handleShiftMonth(1)}
          focusScale={1.12}
          style={styles.navBtn}
          focusedStyle={styles.btnFocused}
          accessibilityLabel="Next month"
          testID="calendar-next-month"
        >
          <Ionicons name="chevron-forward" size={12} color={COLORS.textSecondary} />
        </FocusableCard>
      </View>
    </View>
  );

  // Design 1: Only Next Event (uniform CALENDAR_CARD_HEIGHT)
  if (design === 'next-event') {
    if (!hasConnectedCalendars && events.length === 0) {
      return (
        <FocusableCard
          onPress={onOpenCalendarSettings}
          focusScale={1.02}
          style={[styles.card, styles.nextEventCard]}
          focusedStyle={styles.cardFocused}
          accessibilityLabel="Connect Google Calendar"
          testID="calendar-connect-card"
        >
          <View style={styles.emptyCenter}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="calendar-outline" size={24} color={COLORS.accentBlue} />
            </View>
            <Text style={styles.emptyTitle}>Connect Calendar</Text>
            <Text style={styles.emptySub}>Add one or more Google Calendars</Text>
          </View>
        </FocusableCard>
      );
    }

    if (!nextEvent) {
      return (
        <FocusableCard
          onPress={() => onOpenEventDetails()}
          focusScale={1.02}
          style={[styles.card, styles.nextEventCard]}
          focusedStyle={styles.cardFocused}
          accessibilityLabel="No upcoming events"
          testID="calendar-next-empty"
        >
          <View style={styles.emptyCenter}>
            <Ionicons name="checkmark-circle-outline" size={26} color={COLORS.accentEmerald} />
            <Text style={styles.emptyTitle}>All Clear</Text>
            <Text style={styles.emptySub}>No upcoming events scheduled</Text>
          </View>
        </FocusableCard>
      );
    }

    const accent = nextEvent.color || COLORS.accentBlue;
    const relative = formatRelativeEventTime(nextEvent, today);
    const timeRange = formatEventTimeRange(nextEvent, use24Hour);

    return (
      <FocusableCard
        onPress={() => onOpenEventDetails()}
        focusScale={1.02}
        style={[styles.card, styles.nextEventCard]}
        focusedStyle={styles.cardFocused}
        accessibilityLabel={`Next event: ${nextEvent.title}, ${relative}, ${timeRange}`}
        testID="calendar-widget-next-event"
      >
        <View>
          <View style={styles.nextTopRow}>
            <View style={styles.nextLabelRow}>
              <View style={[styles.accentDot, { backgroundColor: accent }]} />
              <Text style={styles.eyebrow}>NEXT UP</Text>
            </View>
            <View style={[styles.relativePill, { backgroundColor: `${accent}26` }]}>
              <Text style={[styles.relativeText, { color: accent }]}>{relative}</Text>
            </View>
          </View>

          <Text style={styles.nextTitle} numberOfLines={2}>
            {nextEvent.title}
          </Text>

          {nextEvent.calendarName ? (
            <View style={styles.sourceChipRow}>
              <View style={[styles.sourceChip, { borderColor: `${accent}55` }]}>
                <Text style={[styles.sourceChipText, { color: accent }]} numberOfLines={1}>
                  {nextEvent.calendarName}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.nextBottom}>
          <View style={styles.nextMetaRow}>
            <Ionicons name="time-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.nextMetaText} numberOfLines={1}>
              {timeRange}
            </Text>
          </View>
          {nextEvent.location ? (
            <View style={styles.nextMetaRow}>
              <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
              <Text style={styles.nextMetaText} numberOfLines={1}>
                {nextEvent.location}
              </Text>
            </View>
          ) : null}
          {nextEvent.description ? (
            <Text style={styles.nextDesc} numberOfLines={1}>
              {nextEvent.description}
            </Text>
          ) : null}
          <Text style={styles.tapHint}>Press for full schedule</Text>
        </View>
      </FocusableCard>
    );
  }

  // Design 2: Upcoming Agenda (uniform CALENDAR_CARD_HEIGHT)
  if (design === 'agenda') {
    return (
      <View style={styles.card} testID="calendar-widget-agenda">
        <View style={styles.header}>
          <View style={styles.nextLabelRow}>
            <Ionicons name="calendar-outline" size={13} color={COLORS.accentBlue} />
            <Text style={styles.eyebrow}>UPCOMING</Text>
          </View>
          <View style={styles.navRow}>
            {loading ? (
              <ActivityIndicator size="small" color={COLORS.accentBlue} style={styles.spinner} />
            ) : null}
            <View style={styles.countPill}>
              <Text style={styles.countText}>{events.length}</Text>
            </View>
          </View>
        </View>

        {!hasConnectedCalendars && events.length === 0 ? (
          <View style={styles.flexCenter}>
            <FocusableCard
              onPress={onOpenCalendarSettings}
              focusScale={1.03}
              style={styles.footerPill}
              focusedStyle={styles.btnFocused}
            >
              <Text style={styles.footerTextAccent}>Connect Google Calendar</Text>
            </FocusableCard>
          </View>
        ) : upcomingEvents.length === 0 ? (
          <View style={styles.flexCenter}>
            <Text style={styles.emptySub}>No upcoming events</Text>
          </View>
        ) : (
          <View style={styles.agendaList}>
            {upcomingEvents.map((ev) => {
              const accent = ev.color || COLORS.accentBlue;
              return (
                <FocusableCard
                  key={ev.id}
                  onPress={() => onOpenEventDetails()}
                  focusScale={1.02}
                  style={styles.agendaRow}
                  focusedStyle={styles.btnFocused}
                >
                  <View style={[styles.agendaBar, { backgroundColor: accent }]} />
                  <View style={styles.agendaTextCol}>
                    <Text style={styles.agendaTitle} numberOfLines={1}>
                      {ev.title}
                    </Text>
                    <Text style={styles.agendaSub} numberOfLines={1}>
                      {formatRelativeEventTime(ev, today)}
                      {ev.calendarName ? ` · ${ev.calendarName}` : ` · ${formatEventTimeRange(ev, use24Hour)}`}
                    </Text>
                  </View>
                </FocusableCard>
              );
            })}
          </View>
        )}
      </View>
    );
  }

  // Design 3: Horizontal Dates Strip + Top Month Selectors (uniform CALENDAR_CARD_HEIGHT)
  if (design === 'horizontal') {
    const previewEvents = selectedDateEvents.slice(0, 2);
    return (
      <View style={styles.card} testID="calendar-widget-horizontal">
        {renderMonthHeader()}

        <View style={styles.stripWrap}>
          <FlatList
            ref={horizontalListRef}
            data={daysList}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(d) => `${view.year}-${view.month}-${d}`}
            getItemLayout={(_, index) => ({
              length: DATE_ITEM_LENGTH,
              offset: DATE_ITEM_LENGTH * index,
              index,
            })}
            contentContainerStyle={styles.stripContent}
            onScrollToIndexFailed={({ index }) => {
              setTimeout(() => {
                horizontalListRef.current?.scrollToIndex({
                  index,
                  animated: true,
                  viewPosition: 0.35,
                });
              }, 120);
            }}
            renderItem={({ item: day }) => {
              const dow = new Date(view.year, view.month, day).getDay();
              const isToday = isViewingCurrentMonth && day === todayDate;
              const isSelected = day === selectedDay;
              const dotColor = eventDotColorByDay.get(day);

              return (
                <FocusableCard
                  onPress={() => setSelectedDay(day)}
                  onFocus={() => setSelectedDay(day)}
                  focusScale={1.06}
                  style={[
                    styles.datePill,
                    isToday && styles.datePillToday,
                    isSelected && styles.datePillSelected,
                  ]}
                  focusedStyle={styles.btnFocused}
                  accessibilityLabel={`${SHORT_WEEKDAYS[dow]} ${day}${dotColor ? ', has events' : ''}`}
                >
                  <Text
                    style={[
                      styles.datePillDow,
                      (isToday || isSelected) && styles.datePillTextBright,
                    ]}
                  >
                    {SHORT_WEEKDAYS[dow]}
                  </Text>
                  <Text
                    style={[
                      styles.datePillNum,
                      isToday && styles.datePillNumToday,
                      isSelected && !isToday && styles.datePillTextBright,
                    ]}
                  >
                    {day}
                  </Text>
                  <View
                    style={[
                      styles.eventDot,
                      dotColor ? { backgroundColor: isToday ? COLORS.accentGold : dotColor } : styles.eventDotHidden,
                    ]}
                  />
                </FocusableCard>
              );
            }}
          />
        </View>

        <FocusableCard
          onPress={() => {
            if (!hasConnectedCalendars && events.length === 0) {
              onOpenCalendarSettings();
            } else {
              onOpenEventDetails(new Date(view.year, view.month, selectedDay));
            }
          }}
          focusScale={1.02}
          style={styles.horizontalSummaryCard}
          focusedStyle={styles.btnFocused}
          testID="calendar-horizontal-summary"
        >
          {!hasConnectedCalendars && events.length === 0 ? (
            <View style={styles.footerRow}>
              <Ionicons name="add-circle-outline" size={13} color={COLORS.accentBlue} />
              <Text style={styles.footerTextAccent} numberOfLines={1}>
                Connect Google Calendar
              </Text>
            </View>
          ) : previewEvents.length > 0 ? (
            <View style={styles.summaryList}>
              {previewEvents.map((ev) => (
                <View key={ev.id} style={styles.summaryItem}>
                  <View
                    style={[
                      styles.miniAccentDot,
                      { backgroundColor: ev.color || COLORS.accentEmerald },
                    ]}
                  />
                  <Text style={styles.footerEventText} numberOfLines={1}>
                    {ev.title}
                  </Text>
                  <Text style={styles.footerMore} numberOfLines={1}>
                    {ev.allDay ? 'All day' : formatEventTimeRange(ev, use24Hour).split(' – ')[0]}
                  </Text>
                </View>
              ))}
              {selectedDateEvents.length > 2 ? (
                <Text style={styles.summaryOverflow}>
                  +{selectedDateEvents.length - 2} more on {selectedDay}
                </Text>
              ) : null}
            </View>
          ) : (
            <Text style={styles.footerTextMuted} numberOfLines={1}>
              No events on {selectedDay} · Press for agenda
            </Text>
          )}
        </FocusableCard>
      </View>
    );
  }

  // Design 4 (Default): Full Month Calendar (uniform CALENDAR_CARD_HEIGHT)
  return (
    <View style={styles.card} testID="calendar-widget">
      {renderMonthHeader()}

      <View style={styles.monthGridWrap}>
        <View style={styles.weekRow}>
          {WEEKDAY_LABELS.map((label, idx) => (
            <View key={`wd-${idx}`} style={styles.cell}>
              <Text style={styles.weekdayText}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.grid}>
          {calendar.weeks.map((week, wIdx) => (
            <View key={`week-${wIdx}`} style={styles.weekRow}>
              {week.map((day, dIdx) => {
                const isToday =
                  isViewingCurrentMonth && day !== null && day === todayDate;
                const dotColor = day !== null ? eventDotColorByDay.get(day) : undefined;
                return (
                  <View key={`cell-${wIdx}-${dIdx}`} style={styles.cell}>
                    {day !== null ? (
                      <View style={styles.dayCellInner}>
                        <View style={[styles.dayBadge, isToday && styles.todayBadge]}>
                          <Text style={[styles.dayText, isToday && styles.todayText]}>
                            {day}
                          </Text>
                        </View>
                        {dotColor ? (
                          <View
                            style={[
                              styles.gridEventDot,
                              { backgroundColor: isToday ? COLORS.background : dotColor },
                            ]}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <FocusableCard
        onPress={() => {
          if (!hasConnectedCalendars && events.length === 0) {
            onOpenCalendarSettings();
          } else {
            onOpenEventDetails();
          }
        }}
        focusScale={1.03}
        style={styles.footerPill}
        focusedStyle={styles.btnFocused}
        testID="calendar-full-footer"
      >
        {!hasConnectedCalendars && events.length === 0 ? (
          <View style={styles.footerRow}>
            <Ionicons name="add-circle-outline" size={12} color={COLORS.accentBlue} />
            <Text style={styles.footerTextAccent} numberOfLines={1}>
              Connect Google Calendar
            </Text>
          </View>
        ) : nextEvent ? (
          <View style={styles.footerRow}>
            <View
              style={[
                styles.miniAccentDot,
                { backgroundColor: nextEvent.color || COLORS.accentEmerald },
              ]}
            />
            <Text style={styles.footerEventText} numberOfLines={1}>
              {nextEvent.title}
            </Text>
            <Text style={styles.footerMore}>
              {formatRelativeEventTime(nextEvent, today)}
            </Text>
          </View>
        ) : (
          <Text style={styles.footerTextMuted} numberOfLines={1}>
            No upcoming events
          </Text>
        )}
      </FocusableCard>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 244,
    height: CALENDAR_CARD_HEIGHT,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bannerGlass,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  cardFocused: {
    backgroundColor: COLORS.glassStrong,
  },
  nextEventCard: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 18,
  },
  monthBtn: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: RADIUS.sm,
    flexShrink: 1,
  },
  monthLabel: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  spinner: {
    transform: [{ scale: 0.6 }],
  },
  navBtn: {
    width: 18,
    height: 18,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnFocused: {
    backgroundColor: COLORS.glassStrong,
  },
  monthGridWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  grid: {
    gap: 0,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cell: {
    flex: 1,
    height: 13.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayText: {
    color: COLORS.textMuted,
    fontSize: 8.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  dayBadge: {
    width: 13,
    height: 13,
    borderRadius: 6.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBadge: {
    backgroundColor: COLORS.accentBlue,
  },
  dayText: {
    color: COLORS.textSecondary,
    fontSize: 8.5,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  todayText: {
    color: COLORS.background,
    fontWeight: '700',
  },
  gridEventDot: {
    position: 'absolute',
    bottom: -1.5,
    width: 2.5,
    height: 2.5,
    borderRadius: 1.25,
  },
  footerPill: {
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 7,
    paddingVertical: 2,
    justifyContent: 'center',
    minHeight: 20,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniAccentDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    flexShrink: 0,
  },
  footerEventText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '600',
    flex: 1,
  },
  footerMore: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '600',
    flexShrink: 0,
  },
  footerTextAccent: {
    color: COLORS.accentBlue,
    fontSize: 10,
    fontWeight: '600',
  },
  footerTextMuted: {
    color: COLORS.textMuted,
    fontSize: 9.5,
    textAlign: 'center',
  },
  flexCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  emptyIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  emptySub: {
    color: COLORS.textMuted,
    fontSize: 10,
    textAlign: 'center',
  },
  nextTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  nextLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  accentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrow: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  relativePill: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
  },
  relativeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  nextTitle: {
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 17,
    marginTop: 5,
  },
  sourceChipRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  sourceChip: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  sourceChipText: {
    fontSize: 8.5,
    fontWeight: '600',
  },
  nextBottom: {
    gap: 2,
  },
  nextMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  nextMetaText: {
    color: COLORS.textSecondary,
    fontSize: 10.5,
    flex: 1,
  },
  nextDesc: {
    color: COLORS.textMuted,
    fontSize: 9.5,
  },
  tapHint: {
    color: COLORS.textMuted,
    fontSize: 8.5,
    opacity: 0.7,
  },
  countPill: {
    paddingHorizontal: 6,
    paddingVertical: 0,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  countText: {
    color: COLORS.textSecondary,
    fontSize: 9.5,
    fontWeight: '600',
  },
  agendaList: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
    marginTop: 2,
  },
  agendaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: COLORS.borderSubtle,
  },
  agendaBar: {
    width: 3,
    height: 18,
    borderRadius: 2,
  },
  agendaTextCol: {
    flex: 1,
    minWidth: 0,
  },
  agendaTitle: {
    color: COLORS.textPrimary,
    fontSize: 10.5,
    fontWeight: '600',
  },
  agendaSub: {
    color: COLORS.textMuted,
    fontSize: 9,
    marginTop: 0,
  },
  stripWrap: {
    height: 50,
    justifyContent: 'center',
  },
  stripContent: {
    gap: DATE_PILL_GAP,
    alignItems: 'center',
  },
  datePill: {
    width: DATE_PILL_WIDTH,
    height: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  datePillToday: {
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    borderColor: 'rgba(56, 189, 248, 0.5)',
  },
  datePillSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  datePillDow: {
    color: COLORS.textMuted,
    fontSize: 8.5,
    fontWeight: '600',
  },
  datePillNum: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  datePillNumToday: {
    color: COLORS.accentBlue,
    fontWeight: '700',
  },
  datePillTextBright: {
    color: COLORS.textPrimary,
  },
  eventDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    marginTop: 1,
  },
  eventDotHidden: {
    opacity: 0,
  },
  horizontalSummaryCard: {
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 8,
    paddingVertical: 5,
    justifyContent: 'center',
  },
  summaryList: {
    gap: 3,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  summaryOverflow: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '600',
  },
});
