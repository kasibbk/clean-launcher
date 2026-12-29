import { formatDate, formatTime, getDayPeriod } from '../src/hooks/useClock';
import {
  moveFavorite,
  reconcileFavorites,
  toggleFavorite,
} from '../src/services/storageService';
import { formatTemperature, mapWmoCode } from '../src/services/weatherService';
import { AppItem } from '../src/types/launcher';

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
