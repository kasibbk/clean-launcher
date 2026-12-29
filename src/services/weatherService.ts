import { buildFallbackWeather } from '../data/fallbackData';
import { CityResult, WeatherData } from '../types/launcher';

export interface WeatherConditionMeta {
  condition: string;
  iconName: string;
}

export function mapWmoCode(code: number, isDay: boolean): WeatherConditionMeta {
  if (code === 0) {
    return {
      condition: isDay ? 'Clear Sky' : 'Clear Night',
      iconName: isDay ? 'sunny' : 'moon',
    };
  }
  if (code === 1) {
    return {
      condition: isDay ? 'Mainly Clear' : 'Mostly Clear',
      iconName: isDay ? 'sunny' : 'moon',
    };
  }
  if (code === 2) {
    return {
      condition: 'Partly Cloudy',
      iconName: isDay ? 'partly-sunny' : 'cloudy-night',
    };
  }
  if (code === 3) {
    return { condition: 'Overcast', iconName: 'cloudy' };
  }
  if (code === 45 || code === 48) {
    return { condition: 'Foggy', iconName: 'cloud' };
  }
  if (code >= 51 && code <= 57) {
    return { condition: 'Drizzle', iconName: 'rainy' };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { condition: 'Rain', iconName: 'rainy' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { condition: 'Snow', iconName: 'snow' };
  }
  if (code >= 95 && code <= 99) {
    return { condition: 'Thunderstorm', iconName: 'thunderstorm' };
  }
  return {
    condition: 'Cloudy',
    iconName: isDay ? 'partly-sunny' : 'cloudy-night',
  };
}

export function formatTemperature(tempC: number, unit: 'C' | 'F'): string {
  const value = unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
  return `${value}°`;
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function searchCities(query: string): Promise<CityResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=5&language=en&format=json`;

  const response = await fetchWithTimeout(url, 6000);
  if (!response.ok) {
    throw new Error(`City search failed (${response.status})`);
  }

  const data = await response.json();
  if (!Array.isArray(data?.results)) {
    return [];
  }

  return data.results.map((item: any) => ({
    name: String(item.name ?? ''),
    country: String(item.country ?? ''),
    admin1: item.admin1 ? String(item.admin1) : undefined,
    latitude: Number(item.latitude),
    longitude: Number(item.longitude),
  }));
}

export async function fetchWeather(
  latitude: number,
  longitude: number,
  city: string
): Promise<WeatherData> {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${encodeURIComponent(String(latitude))}` +
    `&longitude=${encodeURIComponent(String(longitude))}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min` +
    `&timezone=auto&forecast_days=1`;

  try {
    const response = await fetchWithTimeout(url, 6000);
    if (!response.ok) {
      throw new Error(`Weather API responded ${response.status}`);
    }

    const data = await response.json();
    const current = data?.current;
    const daily = data?.daily;
    if (!current || typeof current.temperature_2m !== 'number') {
      throw new Error('Weather payload missing current conditions');
    }

    const isDay = Number(current.is_day ?? 1) === 1;
    const weatherCode = Number(current.weather_code ?? 0);
    const meta = mapWmoCode(weatherCode, isDay);

    const highC =
      Array.isArray(daily?.temperature_2m_max) && typeof daily.temperature_2m_max[0] === 'number'
        ? daily.temperature_2m_max[0]
        : current.temperature_2m;
    const lowC =
      Array.isArray(daily?.temperature_2m_min) && typeof daily.temperature_2m_min[0] === 'number'
        ? daily.temperature_2m_min[0]
        : current.temperature_2m;

    return {
      city,
      temperatureC: current.temperature_2m,
      feelsLikeC: Number(current.apparent_temperature ?? current.temperature_2m),
      highC,
      lowC,
      humidity: Math.round(Number(current.relative_humidity_2m ?? 0)),
      windKmh: Math.round(Number(current.wind_speed_10m ?? 0)),
      weatherCode,
      condition: meta.condition,
      iconName: meta.iconName,
      isDay,
      updatedAt: new Date().toISOString(),
      isFallback: false,
    };
  } catch {
    return buildFallbackWeather(city);
  }
}
