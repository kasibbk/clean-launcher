import { AppItem, CityResult, LauncherSettings, MediaTrack, WallpaperPreset, WeatherData } from '../types/launcher';

export const CALENDAR_COLOR_SWATCHES = [
  '#38BDF8',
  '#34D399',
  '#FBBF24',
  '#A78BFA',
  '#FB7185',
  '#2DD4BF',
] as const;

export const DEFAULT_SETTINGS: LauncherSettings = {
  city: 'San Francisco',
  latitude: 37.7749,
  longitude: -122.4194,
  tempUnit: 'C',
  use24Hour: false,
  showSeconds: false,
  backgroundImageUri: null,
  calendar: {
    design: 'full',
    calendars: [],
  },
};

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'ambient',
    label: 'Ambient Dark',
    uri: null,
    previewColor: '#0F172A',
  },
  {
    id: 'alpine-dusk',
    label: 'Alpine Dusk',
    uri: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80',
    previewColor: '#2B4C7E',
  },
  {
    id: 'midnight-ocean',
    label: 'Midnight Ocean',
    uri: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=1920&q=80',
    previewColor: '#123C4A',
  },
  {
    id: 'aurora-night',
    label: 'Aurora Night',
    uri: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1920&q=80',
    previewColor: '#10B981',
  },
  {
    id: 'desert-twilight',
    label: 'Desert Twilight',
    uri: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=1920&q=80',
    previewColor: '#C2410C',
  },
  {
    id: 'misty-forest',
    label: 'Misty Forest',
    uri: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1920&q=80',
    previewColor: '#166534',
  },
];

export const PRESET_CITIES: CityResult[] = [
  { name: 'San Francisco', country: 'United States', admin1: 'California', latitude: 37.7749, longitude: -122.4194 },
  { name: 'New York', country: 'United States', admin1: 'New York', latitude: 40.7128, longitude: -74.006 },
  { name: 'London', country: 'United Kingdom', admin1: 'England', latitude: 51.5072, longitude: -0.1276 },
  { name: 'Tokyo', country: 'Japan', admin1: 'Tokyo', latitude: 35.6762, longitude: 139.6503 },
  { name: 'Mumbai', country: 'India', admin1: 'Maharashtra', latitude: 19.076, longitude: 72.8777 },
  { name: 'Bengaluru', country: 'India', admin1: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Sydney', country: 'Australia', admin1: 'New South Wales', latitude: -33.8688, longitude: 151.2093 },
];

export const ACCENT_PALETTE = [
  '#EF4444',
  '#38BDF8',
  '#22C55E',
  '#F59E0B',
  '#A855F7',
  '#EC4899',
  '#14B8A6',
  '#6366F1',
  '#F97316',
  '#06B6D4',
] as const;

export const FALLBACK_APPS: AppItem[] = [
  {
    packageName: 'com.google.android.youtube.tv',
    name: 'YouTube',
    category: 'video',
    isTvApp: true,
    accentColor: '#EF4444',
    fallbackIcon: 'logo-youtube',
  },
  {
    packageName: 'com.netflix.ninja',
    name: 'Netflix',
    category: 'video',
    isTvApp: true,
    accentColor: '#E50914',
    fallbackIcon: 'film',
  },
  {
    packageName: 'com.amazon.amazonvideo.livingroom',
    name: 'Prime Video',
    category: 'video',
    isTvApp: true,
    accentColor: '#00A8E1',
    fallbackIcon: 'play-circle',
  },
  {
    packageName: 'com.disney.disneyplus',
    name: 'Disney+',
    category: 'video',
    isTvApp: true,
    accentColor: '#3B82F6',
    fallbackIcon: 'sparkles',
  },
  {
    packageName: 'com.spotify.tv.android',
    name: 'Spotify',
    category: 'music',
    isTvApp: true,
    accentColor: '#1DB954',
    fallbackIcon: 'musical-notes',
  },
  {
    packageName: 'com.plexapp.android',
    name: 'Plex',
    category: 'video',
    isTvApp: true,
    accentColor: '#E5A00D',
    fallbackIcon: 'tv',
  },
  {
    packageName: 'tv.twitch.android.app',
    name: 'Twitch',
    category: 'video',
    isTvApp: true,
    accentColor: '#9146FF',
    fallbackIcon: 'videocam',
  },
  {
    packageName: 'com.apple.atve.androidtv.appletv',
    name: 'Apple TV',
    category: 'video',
    isTvApp: true,
    accentColor: '#94A3B8',
    fallbackIcon: 'albums',
  },
  {
    packageName: 'org.jellyfin.androidtv',
    name: 'Jellyfin',
    category: 'video',
    isTvApp: true,
    accentColor: '#00A4DC',
    fallbackIcon: 'server',
  },
  {
    packageName: 'com.crunchyroll.crunchyroid',
    name: 'Crunchyroll',
    category: 'video',
    isTvApp: true,
    accentColor: '#F47521',
    fallbackIcon: 'flame',
  },
  {
    packageName: 'org.xbmc.kodi',
    name: 'Kodi',
    category: 'video',
    isTvApp: true,
    accentColor: '#17B2E7',
    fallbackIcon: 'prism',
  },
  {
    packageName: 'com.valvesoftware.steamlink',
    name: 'Steam Link',
    category: 'game',
    isTvApp: true,
    accentColor: '#66C0F4',
    fallbackIcon: 'game-controller',
  },
  {
    packageName: 'com.retroarch',
    name: 'RetroArch',
    category: 'game',
    isTvApp: true,
    accentColor: '#A855F7',
    fallbackIcon: 'hardware-chip',
  },
  {
    packageName: 'com.android.tv.settings',
    name: 'Settings',
    category: 'apps',
    isTvApp: true,
    accentColor: '#64748B',
    fallbackIcon: 'settings',
  },
  {
    packageName: 'com.cleanlauncher.files',
    name: 'Files',
    category: 'apps',
    isTvApp: true,
    accentColor: '#38BDF8',
    fallbackIcon: 'folder',
  },
  {
    packageName: 'com.cleanlauncher.browser',
    name: 'Browser',
    category: 'apps',
    isTvApp: true,
    accentColor: '#14B8A6',
    fallbackIcon: 'globe',
  },
];

export const DEFAULT_FAVORITE_PACKAGES: string[] = [
  'com.google.android.youtube.tv',
  'com.netflix.ninja',
  'com.amazon.amazonvideo.livingroom',
  'com.disney.disneyplus',
  'com.spotify.tv.android',
  'com.plexapp.android',
];

export const DEMO_MEDIA_QUEUE: MediaTrack[] = [
  {
    id: 'track-1',
    title: 'Midnight Horizon',
    artist: 'Lo-Fi Cinema',
    sourceApp: 'Spotify TV',
    accentColor: '#1DB954',
    durationSec: 214,
  },
  {
    id: 'track-2',
    title: 'Solaris Ambient Suite',
    artist: 'Quiet Signals',
    sourceApp: 'YouTube Music',
    accentColor: '#EF4444',
    durationSec: 268,
  },
  {
    id: 'track-3',
    title: 'Coastal Drive 4K',
    artist: 'Slow TV Sessions',
    sourceApp: 'Plex',
    accentColor: '#E5A00D',
    durationSec: 342,
  },
  {
    id: 'track-4',
    title: 'Nocturne in Glass',
    artist: 'Kaito Mori',
    sourceApp: 'Apple TV',
    accentColor: '#38BDF8',
    durationSec: 195,
  },
];

export function buildFallbackWeather(city: string): WeatherData {
  return {
    city,
    temperatureC: 21,
    feelsLikeC: 20,
    highC: 24,
    lowC: 16,
    humidity: 58,
    windKmh: 12,
    weatherCode: 2,
    condition: 'Partly Cloudy',
    iconName: 'partly-sunny',
    isDay: true,
    updatedAt: new Date().toISOString(),
    isFallback: true,
  };
}
