import { useCallback, useEffect, useState } from 'react';
import { buildFallbackWeather } from '../data/fallbackData';
import { loadCachedWeather, saveCachedWeather } from '../services/storageService';
import { fetchWeather } from '../services/weatherService';
import { LauncherSettings, WeatherData } from '../types/launcher';

const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

export function useWeather(settings: LauncherSettings) {
  const [weather, setWeather] = useState<WeatherData>(() =>
    buildFallbackWeather(settings.city)
  );
  const [loading, setLoading] = useState<boolean>(false);

  const refresh = useCallback(async (): Promise<WeatherData> => {
    setLoading(true);
    try {
      const fresh = await fetchWeather(
        settings.latitude,
        settings.longitude,
        settings.city
      );
      setWeather(fresh);
      if (!fresh.isFallback) {
        await saveCachedWeather(fresh);
      }
      return fresh;
    } finally {
      setLoading(false);
    }
  }, [settings.latitude, settings.longitude, settings.city]);

  useEffect(() => {
    let active = true;

    loadCachedWeather().then((cached) => {
      if (active && cached && cached.city === settings.city) {
        setWeather(cached);
      }
    });

    refresh();

    const timer = setInterval(() => {
      refresh();
    }, REFRESH_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [refresh, settings.city]);

  return { weather, loading, refresh };
}
