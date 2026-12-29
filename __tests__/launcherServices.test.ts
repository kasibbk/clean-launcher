import { DEFAULT_SETTINGS, WALLPAPER_PRESETS } from '../src/data/fallbackData';
import { formatDate, formatTime, getDayPeriod } from '../src/hooks/useClock';
import {
  buildDemoCalendarEvents,
  CALENDAR_SYNC_INTERVAL_MS,
  fetchAllCalendarEvents,
  formatEventTimeRange,
  formatRelativeEventTime,
  getEventsForDate,
  getNextUpcomingEvent,
  parseIcsEvents,
} from '../src/services/googleCalendarService';
import {
  migrateCalendarConfig,
  moveFavorite,
  reconcileFavorites,
  toggleFavorite,
} from '../src/services/storageService';
import { formatTemperature, mapWmoCode } from '../src/services/weatherService';
import { CARD_SIZES } from '../src/theme/tokens';
import { AppItem } from '../src/types/launcher';
import { buildCalendarMonth, shiftMonth } from '../src/utils/calendar';

const SAMPLE_APPS: AppItem[] = [
  {
    packageName: 'com.google.android.youtube.tv',
    name: 'YouTube',
    category: 'video',
    isTvApp: true,
    accentColor: '#EF4444',
  },
  {
    packageName: 'com.netflix.ninja',
    name: 'Netflix',
    category: 'video',
    isTvApp: true,
    accentColor: '#E50914',
  },
  {
    packageName: 'com.spotify.tv.android',
    name: 'Spotify',
    category: 'music',
    isTvApp: true,
    accentColor: '#1DB954',
  },
];

describe('weatherService helpers', () => {
  test('maps WMO codes for day and night conditions', () => {
    expect(mapWmoCode(0, true)).toEqual({
      condition: 'Clear Sky',
      iconName: 'sunny',
    });
    expect(mapWmoCode(0, false)).toEqual({
      condition: 'Clear Night',
      iconName: 'moon',
    });
    expect(mapWmoCode(2, true).iconName).toBe('partly-sunny');
    expect(mapWmoCode(2, false).iconName).toBe('cloudy-night');
    expect(mapWmoCode(61, true)).toEqual({
      condition: 'Rain',
      iconName: 'rainy',
    });
    expect(mapWmoCode(73, true)).toEqual({
      condition: 'Snow',
      iconName: 'snow',
    });
    expect(mapWmoCode(95, false)).toEqual({
      condition: 'Thunderstorm',
      iconName: 'thunderstorm',
    });
  });

  test('formats temperatures in Celsius and Fahrenheit', () => {
    expect(formatTemperature(20.4, 'C')).toBe('20°');
    expect(formatTemperature(0, 'F')).toBe('32°');
    expect(formatTemperature(100, 'F')).toBe('212°');
  });
});

describe('clock helpers', () => {
  test('formats 12-hour and 24-hour times with optional seconds', () => {
    const sample = new Date(2026, 11, 29, 16, 40, 7);
    expect(formatTime(sample, false, false)).toEqual({
      digits: '4:40',
      period: 'PM',
    });
    expect(formatTime(sample, false, true)).toEqual({
      digits: '4:40:07',
      period: 'PM',
    });
    expect(formatTime(sample, true, false)).toEqual({
      digits: '16:40',
      period: '',
    });
    expect(formatTime(sample, true, true)).toEqual({
      digits: '16:40:07',
      period: '',
    });
  });

  test('formats date and day period', () => {
    const morning = new Date(2026, 11, 29, 9, 0, 0);
    const afternoon = new Date(2026, 11, 29, 14, 0, 0);
    const evening = new Date(2026, 11, 29, 19, 0, 0);
    const night = new Date(2026, 11, 29, 23, 0, 0);

    expect(formatDate(afternoon)).toBe('Tuesday, Dec 29');
    expect(getDayPeriod(morning)).toBe('morning');
    expect(getDayPeriod(afternoon)).toBe('afternoon');
    expect(getDayPeriod(evening)).toBe('evening');
    expect(getDayPeriod(night)).toBe('night');
  });
});

describe('favorites helpers', () => {
  test('toggles favorites add and remove', () => {
    const initial = ['a', 'b'];
    expect(toggleFavorite(initial, 'c')).toEqual(['a', 'b', 'c']);
    expect(toggleFavorite(initial, 'a')).toEqual(['b']);
  });

  test('moves favorites left and right respecting boundaries', () => {
    const initial = ['a', 'b', 'c'];
    expect(moveFavorite(initial, 'a', 'left')).toEqual(['a', 'b', 'c']);
    expect(moveFavorite(initial, 'c', 'right')).toEqual(['a', 'b', 'c']);
    expect(moveFavorite(initial, 'b', 'left')).toEqual(['b', 'a', 'c']);
    expect(moveFavorite(initial, 'b', 'right')).toEqual(['a', 'c', 'b']);
  });

  test('reconciles defaults only on first run and preserves empty user list', () => {
    const seeded = reconcileFavorites(null, SAMPLE_APPS);
    expect(seeded).toEqual([
      'com.google.android.youtube.tv',
      'com.netflix.ninja',
      'com.spotify.tv.android',
    ]);

    expect(reconcileFavorites([], SAMPLE_APPS)).toEqual([]);
    expect(
      reconcileFavorites(['com.netflix.ninja', 'com.removed.app'], SAMPLE_APPS)
    ).toEqual(['com.netflix.ninja']);
  });
});

describe('layout tokens and wallpaper defaults', () => {
  test('uses 60% compact 16:9 card dimensions', () => {
    expect(CARD_SIZES.favoriteWidth).toBe(134);
    expect(CARD_SIZES.favoriteHeight).toBe(76);
    expect(CARD_SIZES.installedWidth).toBe(124);
    expect(CARD_SIZES.installedHeight).toBe(70);
  });

  test('defaults to ambient background with preset wallpaper options', () => {
    expect(DEFAULT_SETTINGS.backgroundImageUri).toBeNull();
    expect(WALLPAPER_PRESETS.length).toBeGreaterThanOrEqual(2);
    expect(WALLPAPER_PRESETS[0].uri).toBeNull();
  });
});

describe('calendar helpers', () => {
  test('builds December 2026 starting on Tuesday with 31 days', () => {
    const dec = buildCalendarMonth(2026, 11);
    expect(dec.monthLabel).toBe('December 2026');
    expect(dec.daysInMonth).toBe(31);
    expect(dec.weeks.every((week) => week.length === 7)).toBe(true);
    // Dec 1, 2026 is Tuesday (index 2)
    expect(dec.weeks[0][0]).toBeNull();
    expect(dec.weeks[0][1]).toBeNull();
    expect(dec.weeks[0][2]).toBe(1);
    const flatDays = dec.weeks.flat().filter((d): d is number => d !== null);
    expect(flatDays[flatDays.length - 1]).toBe(31);
  });

  test('handles leap year and non-leap year February', () => {
    expect(buildCalendarMonth(2024, 1).daysInMonth).toBe(29);
    expect(buildCalendarMonth(2026, 1).daysInMonth).toBe(28);
  });

  test('shifts months cleanly across year boundaries', () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftMonth(2026, 5, -2)).toEqual({ year: 2026, month: 3 });
  });
});

describe('googleCalendarService helpers', () => {
  test('parses UTC timed, all-day, folded, escaped, and recurring iCal events', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:ev-1',
      'DTSTART:20261229T120000Z',
      'DTEND:20261229T133000Z',
      'SUMMARY:Team Sync\\, Q4',
      'LOCATION:Room A\\; Floor 2',
      'DESCRIPTION:Line one\\nLine two',
      ' continued line',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:ev-2',
      'DTSTART;VALUE=DATE:20261230',
      'DTEND;VALUE=DATE:20261231',
      'SUMMARY:Holiday Break',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:ev-rec',
      'DTSTART:20261229T150000Z',
      'DTEND:20261229T160000Z',
      'RRULE:FREQ=WEEKLY;COUNT=3',
      'SUMMARY:Weekly Standup',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const rangeStart = new Date(Date.UTC(2026, 11, 28, 0, 0, 0));
    const rangeEnd = new Date(Date.UTC(2027, 0, 31, 0, 0, 0));
    const parsed = parseIcsEvents(ics, rangeStart, rangeEnd);

    expect(parsed.length).toBe(5);
    const first = parsed.find((e) => e.id === 'ev-1');
    expect(first?.title).toBe('Team Sync, Q4');
    expect(first?.location).toBe('Room A; Floor 2');
    expect(first?.description).toBe('Line one\nLine twocontinued line');

    const allDay = parsed.find((e) => e.id === 'ev-2');
    expect(allDay?.allDay).toBe(true);
    expect(formatEventTimeRange(allDay!, false)).toBe('All Day');

    const recurring = parsed.filter((e) => e.title === 'Weekly Standup');
    expect(recurring.length).toBe(3);
  });

  test('filters events by date, picks next event, and formats relative time', () => {
    const now = new Date(2026, 11, 29, 10, 0, 0);
    const demo = buildDemoCalendarEvents(now);
    expect(demo.length).toBeGreaterThanOrEqual(4);

    const todayEvents = getEventsForDate(demo, 2026, 11, 29);
    expect(todayEvents.length).toBeGreaterThanOrEqual(1);

    const next = getNextUpcomingEvent(demo, now);
    expect(next).not.toBeNull();
    expect(formatRelativeEventTime(next!, now)).toBe('In 35m');
  });

  test('uses 1-hour auto-sync interval', () => {
    expect(CALENDAR_SYNC_INTERVAL_MS).toBe(60 * 60 * 1000);
  });

  test('migrates legacy single-calendar config to multi-calendar array', () => {
    const legacyIcs = migrateCalendarConfig({
      design: 'horizontal',
      sourceType: 'ics',
      icsUrl: 'https://example.com/cal.ics',
    });
    expect(legacyIcs.design).toBe('horizontal');
    expect(legacyIcs.calendars.length).toBe(1);
    expect(legacyIcs.calendars[0].sourceType).toBe('ics');
    expect(legacyIcs.calendars[0].icsUrl).toBe('https://example.com/cal.ics');
    expect(legacyIcs.calendars[0].enabled).toBe(true);

    const legacyNone = migrateCalendarConfig({ design: 'agenda', sourceType: 'none' });
    expect(legacyNone).toEqual({ design: 'agenda', calendars: [] });

    const modern = migrateCalendarConfig({
      design: 'next-event',
      calendars: [
        { id: 'c1', name: 'Work', sourceType: 'demo', enabled: true, color: '#34D399' },
      ],
    });
    expect(modern.design).toBe('next-event');
    expect(modern.calendars[0].name).toBe('Work');
  });

  test('merges multiple enabled calendars, skips disabled ones, and sorts chronologically', async () => {
    const now = new Date(2026, 11, 29, 10, 0, 0);
    const result = await fetchAllCalendarEvents(
      [
        { id: 'work', name: 'Work', sourceType: 'demo', enabled: true, color: '#38BDF8' },
        { id: 'personal', name: 'Personal', sourceType: 'demo', enabled: true, color: '#34D399' },
        { id: 'paused', name: 'Paused', sourceType: 'demo', enabled: false, color: '#FB7185' },
      ],
      now
    );

    expect(result.errorSummary).toBeNull();
    expect(result.events.some((e) => e.calendarName === 'Work' && e.color === '#38BDF8')).toBe(true);
    expect(result.events.some((e) => e.calendarName === 'Personal' && e.color === '#34D399')).toBe(true);
    expect(result.events.some((e) => e.calendarName === 'Paused')).toBe(false);

    for (let i = 1; i < result.events.length; i += 1) {
      expect(new Date(result.events[i].startIso).getTime()).toBeGreaterThanOrEqual(
        new Date(result.events[i - 1].startIso).getTime()
      );
    }
  });
});
