export type WeatherSource = 'forecast' | 'historical' | 'recorded';

export interface GeocodedLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  country: string;
  countryCode: string;
  admin1?: string;
}

export type WeatherIconKey =
  | 'sun'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunder';

export interface DailyWeather {
  date: string; // YYYY-MM-DD
  source: WeatherSource;
  weatherCode: number | null;
  conditionLabel: string;
  iconKey: WeatherIconKey;
  tempMaxC: number | null;
  tempMinC: number | null;
  precipProbPct: number | null;
  precipSumMm: number | null;
  windMaxKmh: number | null;
  uvMax: number | null;
  packingTips: string[];
}

export interface ParsedTripRange {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  isPreview: boolean;
}

export interface TripWeatherResult {
  location: GeocodedLocation;
  days: Record<string, DailyWeather>;
  fetchedAt: number;
  hasHistoricalFallback: boolean;
  hasRecordedPast: boolean;
  fromCache: boolean;
  isPreview: boolean;
}

interface CacheEnvelope<T> {
  savedAt: number;
  data: T;
}

const GEOCODE_TTL_MS = 24 * 60 * 60 * 1000;
const FORECAST_TTL_MS = 30 * 60 * 1000;
const ARCHIVE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_PREFIX = 'tonecraft_meteo_v1:';
const memoryCache = new Map<string, CacheEnvelope<unknown>>();

function readCache<T>(key: string, ttlMs: number): CacheEnvelope<T> | null {
  const fullKey = `${CACHE_PREFIX}${key}`;
  const now = Date.now();
  const mem = memoryCache.get(fullKey) as CacheEnvelope<T> | undefined;
  if (mem && now - mem.savedAt < ttlMs) return mem;

  try {
    const raw = sessionStorage.getItem(fullKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.savedAt !== 'number') return null;
    if (now - parsed.savedAt >= ttlMs) {
      sessionStorage.removeItem(fullKey);
      return null;
    }
    memoryCache.set(fullKey, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T): number {
  const fullKey = `${CACHE_PREFIX}${key}`;
  const savedAt = Date.now();
  const envelope: CacheEnvelope<T> = { savedAt, data };
  memoryCache.set(fullKey, envelope);
  try {
    sessionStorage.setItem(fullKey, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota errors; in-memory cache still applies
  }
  return savedAt;
}

function parseIsoDateUtc(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function formatIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(iso: string, deltaDays: number): string {
  const d = parseIsoDateUtc(iso);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return formatIsoDateUtc(d);
}

function shiftYearBackIso(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const safeDay = m === 2 && d === 29 ? 28 : d;
  return `${y - 1}-${String(m).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function enumerateDates(startIso: string, endIso: string): string[] {
  const dates: string[] = [];
  let cursor = startIso;
  while (cursor <= endIso && dates.length < 31) {
    dates.push(cursor);
    cursor = addDaysIso(cursor, 1);
  }
  return dates;
}

/** Parses TripPlannerPage.dates strings into YYYY-MM-DD bounds. */
export function parseTripDateRange(datesStr: string): ParsedTripRange {
  const todayIso = getTodayIso();
  const cleaned = (datesStr || '').trim();

  // 1. ISO range: "2026-12-20 - 2026-12-24"
  const isoMatches = cleaned.match(/\b(\d{4}-\d{2}-\d{2})\b/g);
  if (isoMatches && isoMatches.length >= 1) {
    const startDate = isoMatches[0];
    const endDate =
      isoMatches[1] && isoMatches[1] >= startDate ? isoMatches[1] : startDate;
    return { startDate, endDate, isPreview: false };
  }

  // 2. Named-month range: "Oct 14 - Oct 19, 2026" or "Nov 4 - 9, 2026"
  const monthMap: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };
  const rangeMatch = cleaned.match(
    /([A-Za-z]{3,9})\s+(\d{1,2})(?:,?\s*(\d{4}))?\s*[^A-Za-z0-9\s]+\s*(?:([A-Za-z]{3,9})\s+)?(\d{1,2})(?:,?\s*(\d{4}))?/
  );
  if (rangeMatch) {
    const startMon = monthMap[rangeMatch[1].slice(0, 3).toLowerCase()];
    const startDay = parseInt(rangeMatch[2], 10);
    const explicitStartYear = rangeMatch[3] ? parseInt(rangeMatch[3], 10) : null;
    const endMon = rangeMatch[4]
      ? monthMap[rangeMatch[4].slice(0, 3).toLowerCase()]
      : startMon;
    const endDay = parseInt(rangeMatch[5], 10);
    const explicitEndYear = rangeMatch[6] ? parseInt(rangeMatch[6], 10) : null;
    const startYear = explicitStartYear ?? explicitEndYear ?? new Date().getFullYear();
    const endYear = explicitEndYear ?? startYear;

    if (startMon !== undefined && endMon !== undefined) {
      const start = new Date(Date.UTC(startYear, startMon, startDay));
      const end = new Date(Date.UTC(endYear, endMon, endDay));
      if (end < start) end.setUTCFullYear(start.getUTCFullYear() + 1);
      if (explicitStartYear === null && explicitEndYear === null && formatIsoDateUtc(end) < todayIso) {
        start.setUTCFullYear(start.getUTCFullYear() + 1);
        end.setUTCFullYear(end.getUTCFullYear() + 1);
      }
      return {
        startDate: formatIsoDateUtc(start),
        endDate: formatIsoDateUtc(end),
        isPreview: false,
      };
    }
  }

  // 3. Fallback: "N-Day Trip" or unparseable -> live preview starting today
  const numDaysMatch = cleaned.match(/(\d+)\s*-?\s*day/i);
  const count = numDaysMatch
    ? Math.min(Math.max(parseInt(numDaysMatch[1], 10), 1), 16)
    : 5;
  return {
    startDate: todayIso,
    endDate: addDaysIso(todayIso, count - 1),
    isPreview: true,
  };
}

export function describeWmoCode(code: number | null): {
  label: string;
  iconKey: WeatherIconKey;
} {
  if (code === null || Number.isNaN(code)) return { label: 'Unknown', iconKey: 'cloudy' };
  if (code === 0) return { label: 'Clear sky', iconKey: 'sun' };
  if (code === 1) return { label: 'Mainly clear', iconKey: 'partly-cloudy' };
  if (code === 2) return { label: 'Partly cloudy', iconKey: 'partly-cloudy' };
  if (code === 3) return { label: 'Overcast', iconKey: 'cloudy' };
  if (code === 45 || code === 48) return { label: 'Foggy', iconKey: 'fog' };
  if (code >= 51 && code <= 57) return { label: 'Drizzle', iconKey: 'drizzle' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: 'Rain', iconKey: 'rain' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: 'Snow', iconKey: 'snow' };
  }
  if (code === 95 || code === 96 || code === 99) {
    return { label: 'Thunderstorm', iconKey: 'thunder' };
  }
  return { label: 'Mixed', iconKey: 'cloudy' };
}

export function buildPackingTips(day: {
  weatherCode: number | null;
  tempMaxC: number | null;
  tempMinC: number | null;
  precipProbPct: number | null;
  precipSumMm: number | null;
  windMaxKmh: number | null;
  uvMax: number | null;
}): string[] {
  const tips: string[] = [];
  const { weatherCode, tempMaxC, tempMinC, precipProbPct, precipSumMm, windMaxKmh, uvMax } = day;

  const isWet =
    (precipProbPct !== null && precipProbPct >= 45) ||
    (precipSumMm !== null && precipSumMm >= 2) ||
    (weatherCode !== null &&
      ((weatherCode >= 51 && weatherCode <= 67) ||
        (weatherCode >= 80 && weatherCode <= 82) ||
        weatherCode >= 95));

  if (isWet) {
    tips.push('Pack a compact umbrella or water-resistant layer and darker bottoms.');
  }
  if (tempMaxC !== null && tempMaxC >= 30) {
    tips.push('Warm highs: prioritize breathable cotton or linen in lighter tones.');
  } else if (tempMaxC !== null && tempMaxC <= 14) {
    tips.push('Cool daytime temps: layer knitwear and closed footwear.');
  }
  if (tempMinC !== null && tempMinC <= 10) {
    tips.push('Chilly evenings: bring a jacket or scarf in your seasonal palette.');
  } else if (tempMaxC !== null && tempMinC !== null && tempMaxC - tempMinC >= 10) {
    tips.push('Wide day-to-night swing: pack one easy removable outer layer.');
  }
  if (uvMax !== null && uvMax >= 6) {
    tips.push('Elevated UV: include sunglasses and sun protection.');
  }
  if (windMaxKmh !== null && windMaxKmh >= 28) {
    tips.push('Breezy conditions: skip loose hats or ultra-light scarves.');
  }
  if (
    weatherCode !== null &&
    ((weatherCode >= 71 && weatherCode <= 77) || weatherCode === 85 || weatherCode === 86)
  ) {
    tips.push('Snow expected: pack insulated outerwear and weather-ready boots.');
  }
  if (tips.length === 0) {
    tips.push('Mild weather: standard capsule pieces from your palette fit comfortably.');
  }
  return tips.slice(0, 3);
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 10000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (res.status === 429) {
      throw new Error('Weather rate limit reached. Try again shortly.');
    }
    if (!res.ok) {
      throw new Error(`Weather request failed (${res.status}).`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function searchCityCoordinates(query: string): Promise<GeocodedLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = `geo:${trimmed.toLowerCase()}`;
  const cached = readCache<GeocodedLocation[]>(cacheKey, GEOCODE_TTL_MS);
  if (cached) return cached.data;

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=5&language=en&format=json`;

  const payload = await fetchJsonWithTimeout<{
    results?: Array<{
      id: number;
      name: string;
      latitude: number;
      longitude: number;
      timezone?: string;
      country?: string;
      country_code?: string;
      admin1?: string;
    }>;
  }>(url);

  const mapped: GeocodedLocation[] = (payload.results || []).map((r) => ({
    id: r.id,
    name: r.name,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone || 'auto',
    country: r.country || '',
    countryCode: r.country_code || '',
    admin1: r.admin1,
  }));

  writeCache(cacheKey, mapped);
  return mapped;
}

interface RawDailyPayload {
  daily?: {
    time: string[];
    weather_code?: Array<number | null>;
    temperature_2m_max?: Array<number | null>;
    temperature_2m_min?: Array<number | null>;
    precipitation_probability_max?: Array<number | null>;
    precipitation_sum?: Array<number | null>;
    wind_speed_10m_max?: Array<number | null>;
    uv_index_max?: Array<number | null>;
  };
}

function mapRawDaily(
  payload: RawDailyPayload,
  source: WeatherSource,
  targetDates?: string[]
): Record<string, DailyWeather> {
  const result: Record<string, DailyWeather> = {};
  const d = payload.daily;
  if (!d || !Array.isArray(d.time)) return result;

  d.time.forEach((isoDate, i) => {
    const outDate = targetDates ? targetDates[i] : isoDate;
    if (!outDate) return;

    const weatherCode = d.weather_code?.[i] ?? null;
    const tempMaxC = d.temperature_2m_max?.[i] ?? null;
    const tempMinC = d.temperature_2m_min?.[i] ?? null;
    const precipProbPct = d.precipitation_probability_max?.[i] ?? null;
    const precipSumMm = d.precipitation_sum?.[i] ?? null;
    const windMaxKmh = d.wind_speed_10m_max?.[i] ?? null;
    const uvMax = d.uv_index_max?.[i] ?? null;
    const { label, iconKey } = describeWmoCode(weatherCode);

    result[outDate] = {
      date: outDate,
      source,
      weatherCode,
      conditionLabel: label,
      iconKey,
      tempMaxC: tempMaxC !== null ? Math.round(tempMaxC) : null,
      tempMinC: tempMinC !== null ? Math.round(tempMinC) : null,
      precipProbPct: precipProbPct !== null ? Math.round(precipProbPct) : null,
      precipSumMm: precipSumMm !== null ? Number(precipSumMm.toFixed(1)) : null,
      windMaxKmh: windMaxKmh !== null ? Math.round(windMaxKmh) : null,
      uvMax: uvMax !== null ? Number(uvMax.toFixed(1)) : null,
      packingTips: buildPackingTips({
        weatherCode,
        tempMaxC,
        tempMinC,
        precipProbPct,
        precipSumMm,
        windMaxKmh,
        uvMax,
      }),
    };
  });

  return result;
}

export async function fetchTripWeatherByRange(
  location: GeocodedLocation,
  range: ParsedTripRange,
  options?: { forceRefresh?: boolean }
): Promise<TripWeatherResult> {
  const allDates = enumerateDates(range.startDate, range.endDate);
  const todayIso = getTodayIso();
  const minForecastIso = addDaysIso(todayIso, -5);
  const maxForecastIso = addDaysIso(todayIso, 15); // 16 inclusive days: today..today+15

  const coordKey = `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;
  const tripCacheKey = `trip:${coordKey}:${range.startDate}:${range.endDate}:${range.isPreview ? 'p' : 'd'}`;
  const isPureArchive = allDates.every((d) => d < minForecastIso || d > maxForecastIso);
  const ttl = isPureArchive ? ARCHIVE_TTL_MS : FORECAST_TTL_MS;

  if (!options?.forceRefresh) {
    const cached = readCache<Record<string, DailyWeather>>(tripCacheKey, ttl);
    if (cached) {
      const vals = Object.values(cached.data);
      return {
        location,
        days: cached.data,
        fetchedAt: cached.savedAt,
        hasHistoricalFallback: vals.some((d) => d.source === 'historical'),
        hasRecordedPast: vals.some((d) => d.source === 'recorded'),
        fromCache: true,
        isPreview: range.isPreview,
      };
    }
  }

  const pastDates = allDates.filter((d) => d < minForecastIso);
  const forecastDates = allDates.filter((d) => d >= minForecastIso && d <= maxForecastIso);
  const futureArchiveDates = allDates.filter((d) => d > maxForecastIso);

  const days: Record<string, DailyWeather> = {};
  const tasks: Promise<void>[] = [];

  if (pastDates.length > 0) {
    const pUrl =
      `https://archive-api.open-meteo.com/v1/archive` +
      `?latitude=${location.latitude}&longitude=${location.longitude}` +
      `&start_date=${pastDates[0]}&end_date=${pastDates[pastDates.length - 1]}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max` +
      `&timezone=auto`;
    tasks.push(
      fetchJsonWithTimeout<RawDailyPayload>(pUrl).then((raw) => {
        Object.assign(days, mapRawDaily(raw, 'recorded'));
      })
    );
  }

  if (forecastDates.length > 0) {
    const fUrl =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${location.latitude}&longitude=${location.longitude}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max` +
      `&timezone=auto&start_date=${forecastDates[0]}&end_date=${forecastDates[forecastDates.length - 1]}`;
    tasks.push(
      fetchJsonWithTimeout<RawDailyPayload>(fUrl).then((raw) => {
        Object.assign(days, mapRawDaily(raw, 'forecast'));
      })
    );
  }

  if (futureArchiveDates.length > 0) {
    const shiftedStart = shiftYearBackIso(futureArchiveDates[0]);
    const shiftedEnd = shiftYearBackIso(futureArchiveDates[futureArchiveDates.length - 1]);
    const aUrl =
      `https://archive-api.open-meteo.com/v1/archive` +
      `?latitude=${location.latitude}&longitude=${location.longitude}` +
      `&start_date=${shiftedStart}&end_date=${shiftedEnd}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max` +
      `&timezone=auto`;
    tasks.push(
      fetchJsonWithTimeout<RawDailyPayload>(aUrl).then((raw) => {
        Object.assign(days, mapRawDaily(raw, 'historical', futureArchiveDates));
      })
    );
  }

  await Promise.all(tasks);
  const fetchedAt = writeCache(tripCacheKey, days);

  return {
    location,
    days,
    fetchedAt,
    hasHistoricalFallback: futureArchiveDates.length > 0,
    hasRecordedPast: pastDates.length > 0,
    fromCache: false,
    isPreview: range.isPreview,
  };
}