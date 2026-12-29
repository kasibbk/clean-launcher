import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  CALENDAR_SYNC_INTERVAL_MS,
  fetchAllCalendarEvents,
} from '../services/googleCalendarService';
import {
  loadCachedCalendarEvents,
  saveCachedCalendarEvents,
} from '../services/storageService';
import { CalendarEvent, CalendarSource } from '../types/launcher';

export function useCalendarEvents(calendars: CalendarSource[]) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorsById, setErrorsById] = useState<Record<string, string>>({});
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const lastSyncedMsRef = useRef<number>(0);

  const calendarsKey = useMemo(() => JSON.stringify(calendars), [calendars]);
  const hasEnabled = useMemo(
    () => calendars.some((cal) => cal.enabled),
    [calendars]
  );

  const refresh = useCallback(async () => {
    if (!hasEnabled) {
      setEvents([]);
      setError(null);
      setErrorsById({});
      setLastSyncedAt(null);
      lastSyncedMsRef.current = 0;
      await saveCachedCalendarEvents([]);
      return { events: [] as CalendarEvent[], errorSummary: null as string | null };
    }

    setLoading(true);
    try {
      const result = await fetchAllCalendarEvents(calendars, new Date());
      setErrorsById(result.errors);
      setError(result.errorSummary);
      // Update merged list whenever we have any events or no complete failure
      if (result.events.length > 0 || !result.errorSummary) {
        setEvents(result.events);
        await saveCachedCalendarEvents(result.events);
      }
      const syncedIso = new Date().toISOString();
      setLastSyncedAt(syncedIso);
      lastSyncedMsRef.current = Date.now();
      return { events: result.events, errorSummary: result.errorSummary };
    } finally {
      setLoading(false);
    }
  }, [calendars, hasEnabled, calendarsKey]);

  useEffect(() => {
    let active = true;

    if (!hasEnabled) {
      setEvents([]);
      setError(null);
      setErrorsById({});
      setLastSyncedAt(null);
      lastSyncedMsRef.current = 0;
      return () => {
        active = false;
      };
    }

    loadCachedCalendarEvents().then((cached) => {
      if (active && cached.length > 0) {
        setEvents(cached);
      }
    });

    refresh();

    const timer = setInterval(() => {
      refresh();
    }, CALENDAR_SYNC_INTERVAL_MS);

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (
        state === 'active' &&
        Date.now() - lastSyncedMsRef.current >= CALENDAR_SYNC_INTERVAL_MS
      ) {
        refresh();
      }
    });

    return () => {
      active = false;
      clearInterval(timer);
      appStateSub.remove();
    };
  }, [hasEnabled, calendarsKey, refresh]);

  return { events, loading, error, errorsById, lastSyncedAt, refresh };
}
