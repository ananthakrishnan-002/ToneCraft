import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  ExternalLink,
  MapPin,
  RefreshCw,
  Sun,
  Umbrella,
  Wind,
} from 'lucide-react';
import {
  DailyWeather,
  GeocodedLocation,
  TripWeatherResult,
  WeatherIconKey,
  fetchTripWeatherByRange,
  parseTripDateRange,
  searchCityCoordinates,
} from '../utils/openMeteo';

export const WeatherIcon: React.FC<{
  iconKey: WeatherIconKey;
  className?: string;
}> = ({ iconKey, className = 'h-4 w-4' }) => {
  switch (iconKey) {
    case 'sun':
      return <Sun className={`${className} text-amber-500`} />;
    case 'partly-cloudy':
      return <Cloud className={`${className} text-amber-400`} />;
    case 'fog':
      return <CloudFog className={`${className} text-slate-400`} />;
    case 'drizzle':
      return <CloudDrizzle className={`${className} text-sky-500`} />;
    case 'rain':
      return <CloudRain className={`${className} text-blue-500`} />;
    case 'snow':
      return <CloudSnow className={`${className} text-cyan-500`} />;
    case 'thunder':
      return <CloudLightning className={`${className} text-purple-500`} />;
    default:
      return <Cloud className={`${className} text-slate-500`} />;
  }
};

export interface TripWeatherStripProps {
  destination: string;
  dates: string;
  onWeatherLoaded?: (days: Record<string, DailyWeather>) => void;
}

export const TripWeatherStrip: React.FC<TripWeatherStripProps> = ({
  destination,
  dates,
  onWeatherLoaded,
}) => {
  const parsedRange = useMemo(() => parseTripDateRange(dates), [dates]);
  const [matches, setMatches] = useState<GeocodedLocation[]>([]);
  const [selectedLoc, setSelectedLoc] = useState<GeocodedLocation | null>(null);
  const [weather, setWeather] = useState<TripWeatherResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let active = true;
    const trimmed = destination.trim();
    if (trimmed.length < 2) {
      setMatches([]);
      setSelectedLoc(null);
      setWeather(null);
      setError('');
      return;
    }

    setLoading(true);
    setError('');

    searchCityCoordinates(trimmed)
      .then((results) => {
        if (!active) return;
        setMatches(results);
        if (results.length === 0) {
          setSelectedLoc(null);
          setWeather(null);
          setError(`No weather location found for "${trimmed}". Try "City, Country".`);
          setLoading(false);
        } else {
          setSelectedLoc(results[0]);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to look up city weather.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [destination]);

  const loadWeather = async (loc: GeocodedLocation, forceRefresh = false) => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchTripWeatherByRange(loc, parsedRange, { forceRefresh });
      setWeather(result);
      onWeatherLoaded?.(result.days);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch trip weather.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedLoc) {
      loadWeather(selectedLoc, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLoc?.id, parsedRange.startDate, parsedRange.endDate, parsedRange.isPreview]);

  const dayList = weather
    ? Object.values(weather.days).sort((a, b) => a.date.localeCompare(b.date))
    : [];

  const validMax = dayList.map((d) => d.tempMaxC).filter((v): v is number => v !== null);
  const validMin = dayList.map((d) => d.tempMinC).filter((v): v is number => v !== null);
  const overallMax = validMax.length ? Math.max(...validMax) : null;
  const overallMin = validMin.length ? Math.min(...validMin) : null;
  const rainDays = dayList.filter(
    (d) => (d.precipProbPct ?? 0) >= 45 || (d.precipSumMm ?? 0) >= 2
  ).length;
  const uniqueTips = Array.from(new Set(dayList.flatMap((d) => d.packingTips))).slice(0, 3);

  const locationLabel = selectedLoc
    ? [selectedLoc.name, selectedLoc.admin1, selectedLoc.countryCode]
        .filter(Boolean)
        .join(', ')
    : destination;

  return (
    <div className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 text-[#252525] dark:border-[#323238] dark:bg-[#1E1E22] dark:text-[#F5F3EF]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {dayList[0] ? (
            <WeatherIcon iconKey={dayList[0].iconKey} className="h-4 w-4 shrink-0" />
          ) : (
            <MapPin className="h-4 w-4 shrink-0 text-[#8570B5]" />
          )}
          <span className="truncate text-xs font-semibold">{locationLabel}</span>
          {overallMin !== null && overallMax !== null && (
            <span className="shrink-0 rounded-full border border-[#E5DFD5] bg-white px-2 py-0.5 text-[11px] font-medium text-[#555555] dark:border-[#323238] dark:bg-[#252529] dark:text-[#D4D4D8]">
              {overallMin}°–{overallMax}°C
            </span>
          )}
          {weather?.hasHistoricalFallback && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
              Last-year est.
            </span>
          )}
          {!weather?.hasHistoricalFallback && weather?.hasRecordedPast && (
            <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-200">
              Past trip
            </span>
          )}
          {weather?.isPreview && (
            <span className="shrink-0 rounded-full bg-[#EEE9F6] px-2 py-0.5 text-[10px] font-medium text-[#6B549E] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
              Next {dayList.length}d preview
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {selectedLoc && (
            <button
              type="button"
              onClick={() => loadWeather(selectedLoc, true)}
              disabled={loading}
              aria-label="Refresh weather"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E5DFD5] bg-white text-[#666666] hover:border-[#8570B5] hover:text-[#8570B5] disabled:opacity-50 dark:border-[#323238] dark:bg-[#252529] dark:text-[#A1A1AA]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
          {dayList.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E5DFD5] bg-white px-2 text-[11px] font-medium text-[#555555] hover:border-[#8570B5] dark:border-[#323238] dark:bg-[#252529] dark:text-[#D4D4D8]"
            >
              {expanded ? 'Hide' : `${dayList.length}d`}
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {matches.length > 1 && (
        <div className="mt-2 flex items-center gap-2 text-[11px]">
          <span className="shrink-0 text-[#666666] dark:text-[#A1A1AA]">Match:</span>
          <select
            aria-label="Select matching city for weather"
            value={selectedLoc?.id ?? ''}
            onChange={(e) => {
              const found = matches.find((m) => m.id === Number(e.target.value));
              if (found) setSelectedLoc(found);
            }}
            className="w-full max-w-[240px] rounded-lg border border-[#E5DFD5] bg-white px-2 py-1 text-[11px] dark:border-[#323238] dark:bg-[#252529]"
          >
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {[m.name, m.admin1, m.country].filter(Boolean).join(', ')}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!error && !loading && dayList.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#666666] dark:text-[#A1A1AA]">
          <span className="inline-flex items-center gap-1">
            <Umbrella className="h-3 w-3 text-[#8570B5]" />
            {rainDays > 0 ? `${rainDays} wet day${rainDays > 1 ? 's' : ''}` : 'Mostly dry'}
          </span>
          {uniqueTips[0] && <span className="truncate">{uniqueTips[0]}</span>}
        </div>
      )}

      {expanded && dayList.length > 0 && (
        <div className="mt-2.5 space-y-2 border-t border-[#E5DFD5] pt-2.5 dark:border-[#323238]">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {dayList.map((day) => (
              <div
                key={day.date}
                className="min-w-[108px] shrink-0 rounded-lg border border-[#E5DFD5] bg-white p-2 text-[11px] dark:border-[#323238] dark:bg-[#252529]"
              >
                <div className="flex items-center justify-between gap-1 font-semibold">
                  <span>{day.date.slice(5)}</span>
                  <WeatherIcon iconKey={day.iconKey} className="h-3.5 w-3.5" />
                </div>
                <p className="mt-0.5 truncate text-[#666666] dark:text-[#A1A1AA]">
                  {day.conditionLabel}
                </p>
                <p className="mt-0.5 font-semibold">
                  {day.tempMinC ?? '–'}° / {day.tempMaxC ?? '–'}°C
                </p>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[#666666] dark:text-[#A1A1AA]">
                  {day.precipProbPct !== null ? (
                    <span>{day.precipProbPct}% rain</span>
                  ) : day.precipSumMm !== null ? (
                    <span>{day.precipSumMm} mm</span>
                  ) : null}
                  {day.windMaxKmh !== null && (
                    <span className="inline-flex items-center gap-0.5">
                      <Wind className="h-2.5 w-2.5" />
                      {day.windMaxKmh}
                    </span>
                  )}
                </div>
                {day.source === 'historical' && (
                  <p className="mt-0.5 text-[9px] font-medium text-amber-700 dark:text-amber-300">
                    Last-year est.
                  </p>
                )}
              </div>
            ))}
          </div>

          {uniqueTips.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-[#555555] dark:text-[#D4D4D8]">
              {uniqueTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD5]/70 pt-1.5 text-[10px] text-[#858585] dark:border-[#323238] dark:text-[#A1A1AA]">
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 hover:text-[#8570B5] hover:underline"
        >
          Weather data by Open-Meteo.com
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
        {weather && (
          <span>
            {weather.fromCache ? 'Cached · ' : ''}Updated{' '}
            {new Date(weather.fetchedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        )}
      </div>
    </div>
  );
};