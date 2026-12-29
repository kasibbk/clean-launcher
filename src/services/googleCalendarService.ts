import { Platform } from 'react-native';
import { CalendarEvent, CalendarSource } from '../types/launcher';

export const CALENDAR_SYNC_INTERVAL_MS = 60 * 60 * 1000;

const EVENT_COLORS = ['#38BDF8', '#34D399', '#FBBF24', '#A78BFA', '#FB7185', '#2DD4BF'] as const;

function unescapeIcsText(value: string): string {
  return value
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function parseIcsDate(
  rawValue: string,
  params: string
): { date: Date; allDay: boolean } | null {
  const value = rawValue.trim();
  const isAllDay = params.toUpperCase().includes('VALUE=DATE') || /^\d{8}$/.test(value);

  if (isAllDay && /^\d{8}/.test(value)) {
    const year = Number(value.slice(0, 4));
    const month = Number(value.slice(4, 6)) - 1;
    const day = Number(value.slice(6, 8));
    return { date: new Date(year, month, day, 0, 0, 0, 0), allDay: true };
  }

  const match = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/i);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] ?? '0');
  const isUtc = Boolean(match[7]);

  if (isUtc) {
    return {
      date: new Date(Date.UTC(year, month, day, hour, minute, second)),
      allDay: false,
    };
  }
  return {
    date: new Date(year, month, day, hour, minute, second),
    allDay: false,
  };
}

function addRecurrenceStep(date: Date, freq: string, interval: number): Date {
  const next = new Date(date.getTime());
  if (freq === 'DAILY') {
    next.setDate(next.getDate() + interval);
  } else if (freq === 'WEEKLY') {
    next.setDate(next.getDate() + interval * 7);
  } else if (freq === 'MONTHLY') {
    next.setMonth(next.getMonth() + interval);
  } else if (freq === 'YEARLY') {
    next.setFullYear(next.getFullYear() + interval);
  }
  return next;
}

function parseRRule(raw: string): {
  freq: string;
  interval: number;
  count?: number;
  until?: Date;
} | null {
  const parts = raw.split(';');
  const map: Record<string, string> = {};
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    map[part.slice(0, eqIdx).toUpperCase()] = part.slice(eqIdx + 1).trim();
  }

  const freq = map.FREQ?.toUpperCase();
  if (!freq || !['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(freq)) {
    return null;
  }

  const interval = Math.max(1, Number.parseInt(map.INTERVAL ?? '1', 10) || 1);
  const count = map.COUNT ? Math.max(1, Number.parseInt(map.COUNT, 10) || 1) : undefined;
  const untilParsed = map.UNTIL ? parseIcsDate(map.UNTIL, '') : null;

  return {
    freq,
    interval,
    count,
    until: untilParsed?.date,
  };
}

export function parseIcsEvents(
  icsText: string,
  rangeStart: Date,
  rangeEnd: Date
): CalendarEvent[] {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events: CalendarEvent[] = [];
  let inEvent = false;
  let props: Record<string, { value: string; params: string }> = {};

  const flushEvent = () => {
    const dtStartProp = props.DTSTART;
    if (!dtStartProp) return;

    const startParsed = parseIcsDate(dtStartProp.value, dtStartProp.params);
    if (!startParsed) return;

    const dtEndProp = props.DTEND;
    const endParsed = dtEndProp ? parseIcsDate(dtEndProp.value, dtEndProp.params) : null;
    const durationMs = endParsed
      ? Math.max(0, endParsed.date.getTime() - startParsed.date.getTime())
      : startParsed.allDay
      ? 24 * 60 * 60 * 1000
      : 60 * 60 * 1000;

    const uid = props.UID?.value?.trim() || `${startParsed.date.getTime()}-${events.length}`;
    const title = props.SUMMARY ? unescapeIcsText(props.SUMMARY.value) : 'Untitled Event';
    const location = props.LOCATION ? unescapeIcsText(props.LOCATION.value) : undefined;
    const description = props.DESCRIPTION ? unescapeIcsText(props.DESCRIPTION.value) : undefined;
    const color = EVENT_COLORS[events.length % EVENT_COLORS.length];

    const pushIfInRange = (occStart: Date, suffix: string) => {
      const occEnd = new Date(occStart.getTime() + durationMs);
      if (occEnd.getTime() >= rangeStart.getTime() && occStart.getTime() <= rangeEnd.getTime()) {
        events.push({
          id: suffix ? `${uid}-${suffix}` : uid,
          title,
          startIso: occStart.toISOString(),
          endIso: occEnd.toISOString(),
          allDay: startParsed.allDay,
          location: location || undefined,
          description: description || undefined,
          color,
        });
      }
    };

    const rrule = props.RRULE ? parseRRule(props.RRULE.value) : null;
    if (!rrule) {
      pushIfInRange(startParsed.date, '');
      return;
    }

    let cursor = startParsed.date;
    let emitted = 0;
    const maxIterations = 365;
    const maxOccurrences = 60;

    for (let i = 0; i < maxIterations && emitted < maxOccurrences; i += 1) {
      if (rrule.count !== undefined && i >= rrule.count) break;
      if (rrule.until && cursor.getTime() > rrule.until.getTime()) break;
      if (cursor.getTime() > rangeEnd.getTime()) break;

      const occEnd = new Date(cursor.getTime() + durationMs);
      if (occEnd.getTime() >= rangeStart.getTime()) {
        pushIfInRange(cursor, String(i));
        emitted += 1;
      }

      cursor = addRecurrenceStep(cursor, rrule.freq, rrule.interval);
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.toUpperCase() === 'BEGIN:VEVENT') {
      inEvent = true;
      props = {};
      continue;
    }
    if (line.toUpperCase() === 'END:VEVENT') {
      if (inEvent) {
        flushEvent();
      }
      inEvent = false;
      props = {};
      continue;
    }
    if (!inEvent) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const head = line.slice(0, colonIdx);
    const value = line.slice(colonIdx + 1);
    const semiIdx = head.indexOf(';');
    const name = (semiIdx === -1 ? head : head.slice(0, semiIdx)).toUpperCase();
    const params = semiIdx === -1 ? '' : head.slice(semiIdx + 1);

    props[name] = { value, params };
  }

  return events.sort(
    (a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime()
  );
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchGoogleApiEvents(
  source: CalendarSource,
  rangeStart: Date,
  rangeEnd: Date
): Promise<CalendarEvent[]> {
  const calendarId = (source.googleCalendarId ?? '').trim() || 'primary';
  const apiKey = (source.googleApiKey ?? '').trim();
  const accessToken = (source.googleAccessToken ?? '').trim();

  if (!apiKey && !accessToken) {
    throw new Error('Enter a Google API Key or OAuth Access Token in Settings.');
  }

  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '100',
    timeMin: rangeStart.toISOString(),
    timeMax: rangeEnd.toISOString(),
  });
  if (apiKey) {
    params.set('key', apiKey);
  }

  const headers: Record<string, string> = {};
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
    calendarId
  )}/events?${params.toString()}`;

  const response = await fetchWithTimeout(url, { headers }, 8000);
  if (!response.ok) {
    throw new Error(`Google Calendar API error (${response.status}).`);
  }

  const data = await response.json();
  const items = Array.isArray(data?.items) ? data.items : [];

  return items
    .map((item: any, index: number): CalendarEvent | null => {
      const startRaw = item?.start?.dateTime ?? item?.start?.date;
      const endRaw = item?.end?.dateTime ?? item?.end?.date;
      if (!startRaw) return null;

      const allDay = !item?.start?.dateTime;
      const startDate = allDay
        ? new Date(
            Number(String(startRaw).slice(0, 4)),
            Number(String(startRaw).slice(5, 7)) - 1,
            Number(String(startRaw).slice(8, 10)),
            0,
            0,
            0
          )
        : new Date(startRaw);
      const endDate = endRaw
        ? allDay
          ? new Date(
              Number(String(endRaw).slice(0, 4)),
              Number(String(endRaw).slice(5, 7)) - 1,
              Number(String(endRaw).slice(8, 10)),
              0,
              0,
              0
            )
          : new Date(endRaw)
        : new Date(startDate.getTime() + (allDay ? 86400000 : 3600000));

      return {
        id: String(item.id ?? `gcal-${index}`),
        title: String(item.summary ?? 'Untitled Event'),
        startIso: startDate.toISOString(),
        endIso: endDate.toISOString(),
        allDay,
        location: item.location ? String(item.location) : undefined,
        description: item.description ? String(item.description) : undefined,
        color: EVENT_COLORS[index % EVENT_COLORS.length],
      };
    })
    .filter((ev: CalendarEvent | null): ev is CalendarEvent => ev !== null)
    .sort((a: CalendarEvent, b: CalendarEvent) =>
      new Date(a.startIso).getTime() - new Date(b.startIso).getTime()
    );
}

export function buildDemoCalendarEvents(referenceDate = new Date()): CalendarEvent[] {
  const base = new Date(referenceDate.getTime());
  const in35Min = new Date(base.getTime() + 35 * 60 * 1000);
  const in95Min = new Date(base.getTime() + 95 * 60 * 1000);

  const eveningStart = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 20, 30, 0);
  const eveningEnd = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 22, 0, 0);

  const tomorrowAllDayStart = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, 0, 0, 0);
  const tomorrowAllDayEnd = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 2, 0, 0, 0);

  const tomorrowMorningStart = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, 9, 30, 0);
  const tomorrowMorningEnd = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, 10, 30, 0);

  const day2Start = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 2, 18, 0, 0);
  const day2End = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 2, 19, 30, 0);

  const day5Start = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 5, 11, 0, 0);
  const day5End = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 5, 12, 15, 0);

  return [
    {
      id: 'demo-1',
      title: 'Team Design Sync',
      startIso: in35Min.toISOString(),
      endIso: in95Min.toISOString(),
      allDay: false,
      location: 'Google Meet',
      description: 'Review the updated living room launcher layouts and wallpaper overlays.',
      color: '#38BDF8',
    },
    {
      id: 'demo-2',
      title: 'Movie Night: Sci-Fi Classics',
      startIso: eveningStart.toISOString(),
      endIso: eveningEnd.toISOString(),
      allDay: false,
      location: 'Living Room TV',
      description: 'Stream 4K HDR feature on Plex with surround sound.',
      color: '#A78BFA',
    },
    {
      id: 'demo-3',
      title: 'Family Brunch Day',
      startIso: tomorrowAllDayStart.toISOString(),
      endIso: tomorrowAllDayEnd.toISOString(),
      allDay: true,
      location: 'Home',
      description: 'All-day reminder for weekend family plans.',
      color: '#34D399',
    },
    {
      id: 'demo-4',
      title: 'Morning Standup',
      startIso: tomorrowMorningStart.toISOString(),
      endIso: tomorrowMorningEnd.toISOString(),
      allDay: false,
      location: 'Zoom Room',
      description: 'Quick check-in on sprint milestones.',
      color: '#FBBF24',
    },
    {
      id: 'demo-5',
      title: 'Champions League Highlights',
      startIso: day2Start.toISOString(),
      endIso: day2End.toISOString(),
      allDay: false,
      location: 'Sports App',
      description: 'Catch up on mid-week match highlights.',
      color: '#FB7185',
    },
    {
      id: 'demo-6',
      title: 'Dentist Appointment',
      startIso: day5Start.toISOString(),
      endIso: day5End.toISOString(),
      allDay: false,
      location: 'Downtown Dental Care',
      description: 'Routine checkup — arrive 10 minutes early.',
      color: '#2DD4BF',
    },
  ].sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime());
}

function stampSourceEvents(
  events: CalendarEvent[],
  source: CalendarSource
): CalendarEvent[] {
  return events.map((ev) => ({
    ...ev,
    id: `${source.id}:${ev.id}`,
    color: source.color || ev.color || EVENT_COLORS[0],
    calendarName: source.name,
    sourceId: source.id,
  }));
}

export async function fetchSingleCalendarSource(
  source: CalendarSource,
  now = new Date()
): Promise<{ events: CalendarEvent[]; error: string | null }> {
  const rangeStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  const rangeEnd = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

  if (source.sourceType === 'demo') {
    return {
      events: stampSourceEvents(buildDemoCalendarEvents(now), source),
      error: null,
    };
  }

  if (source.sourceType === 'ics') {
    const icsUrl = (source.icsUrl ?? '').trim();
    if (!icsUrl) {
      return { events: [], error: 'Missing Secret iCal (.ics) URL.' };
    }
    try {
      const response = await fetchWithTimeout(icsUrl, {}, 8000);
      if (!response.ok) {
        return { events: [], error: `Calendar URL returned ${response.status}.` };
      }
      const text = await response.text();
      if (!text.includes('BEGIN:VCALENDAR')) {
        return { events: [], error: 'URL did not return a valid iCal (.ics) feed.' };
      }
      const events = parseIcsEvents(text, rangeStart, rangeEnd);
      return { events: stampSourceEvents(events, source), error: null };
    } catch {
      const hint =
        Platform.OS === 'web'
          ? 'Blocked by browser CORS. Works directly on Android TV, or try Demo Events.'
          : 'Could not reach the .ics feed. Check the URL and network.';
      return { events: [], error: hint };
    }
  }

  try {
    const events = await fetchGoogleApiEvents(source, rangeStart, rangeEnd);
    return { events: stampSourceEvents(events, source), error: null };
  } catch (err: any) {
    return {
      events: [],
      error: err?.message || 'Failed to load events from Google Calendar API.',
    };
  }
}

export async function fetchAllCalendarEvents(
  calendars: CalendarSource[],
  now = new Date()
): Promise<{
  events: CalendarEvent[];
  errors: Record<string, string>;
  errorSummary: string | null;
}> {
  const active = calendars.filter((cal) => cal.enabled);
  if (active.length === 0) {
    return { events: [], errors: {}, errorSummary: null };
  }

  const results = await Promise.all(
    active.map(async (source) => ({
      source,
      result: await fetchSingleCalendarSource(source, now),
    }))
  );

  const merged: CalendarEvent[] = [];
  const errors: Record<string, string> = {};

  for (const { source, result } of results) {
    if (result.error) {
      errors[source.id] = result.error;
    } else {
      merged.push(...result.events);
    }
  }

  merged.sort(
    (a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime()
  );

  const errorCount = Object.keys(errors).length;
  const errorSummary =
    errorCount === 0
      ? null
      : errorCount === 1
      ? Object.values(errors)[0]
      : `${errorCount} calendars failed to sync`;

  return { events: merged, errors, errorSummary };
}

export function getEventsForDate(
  events: CalendarEvent[],
  year: number,
  month: number,
  day: number
): CalendarEvent[] {
  const dayStart = new Date(year, month, day, 0, 0, 0, 0).getTime();
  const dayEnd = new Date(year, month, day + 1, 0, 0, 0, 0).getTime();

  return events.filter((event) => {
    const start = new Date(event.startIso).getTime();
    const end = new Date(event.endIso).getTime();
    if (event.allDay) {
      return start < dayEnd && end > dayStart;
    }
    return start < dayEnd && end > dayStart;
  });
}

export function getNextUpcomingEvent(
  events: CalendarEvent[],
  now: Date
): CalendarEvent | null {
  const nowMs = now.getTime();
  const upcoming = events.filter((ev) => new Date(ev.endIso).getTime() >= nowMs);
  if (upcoming.length === 0) return null;
  return upcoming.sort(
    (a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime()
  )[0];
}

export function getUpcomingEvents(
  events: CalendarEvent[],
  now: Date,
  limit = 10
): CalendarEvent[] {
  const nowMs = now.getTime();
  return events
    .filter((ev) => new Date(ev.endIso).getTime() >= nowMs)
    .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime())
    .slice(0, limit);
}

function formatShortClock(date: Date, use24Hour: boolean): string {
  const minutes = String(date.getMinutes()).padStart(2, '0');
  if (use24Hour) {
    return `${String(date.getHours()).padStart(2, '0')}:${minutes}`;
  }
  const period = date.getHours() >= 12 ? 'PM' : 'AM';
  const hour12 = date.getHours() % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

export function formatEventTimeRange(event: CalendarEvent, use24Hour: boolean): string {
  if (event.allDay) return 'All Day';
  const start = new Date(event.startIso);
  const end = new Date(event.endIso);
  return `${formatShortClock(start, use24Hour)} – ${formatShortClock(end, use24Hour)}`;
}

export function formatRelativeEventTime(event: CalendarEvent, now: Date): string {
  const start = new Date(event.startIso);
  const end = new Date(event.endIso);
  const nowMs = now.getTime();
  const startMs = start.getTime();
  const endMs = end.getTime();

  if (nowMs >= startMs && nowMs < endMs) {
    return event.allDay ? 'Today' : 'Now';
  }

  const diffMin = Math.round((startMs - nowMs) / 60000);
  if (diffMin < 0) return 'Ended';
  if (diffMin < 60) return `In ${Math.max(1, diffMin)}m`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24 && start.getDate() === now.getDate()) {
    return `In ${diffHr}h`;
  }

  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const eventMidnight = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const dayDiff = Math.round((eventMidnight - todayMidnight) / 86400000);

  if (dayDiff === 1) return 'Tomorrow';
  if (dayDiff > 1 && dayDiff <= 30) return `In ${dayDiff}d`;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[start.getMonth()]} ${start.getDate()}`;
}
