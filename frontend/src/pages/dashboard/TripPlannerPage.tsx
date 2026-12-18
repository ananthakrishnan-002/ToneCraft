import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Check,
  CheckSquare,
  CloudSun,
  Layers,
  MapPin,
  Plus,
  Shirt,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES } from '../../data/demoData';
import { ClothingCategory, Season } from '../../types';
import { TripWeatherStrip, WeatherIcon } from '../../components/TripWeatherStrip';
import { DailyWeather, parseTripDateRange } from '../../utils/openMeteo';

interface LocalPackingItem {
  id: string;
  name: string;
  category: ClothingCategory;
  colorHex: string;
  packed: boolean;
}

interface DayOutfitEntry {
  id: string;
  label: string;
  detail?: string;
  colorHex: string;
  backendOutfitId?: number;
}

interface SavedOutfitOption {
  id: number;
  name?: string;
  title?: string;
  occasion?: string;
  colorHex?: string;
  color_hex?: string;
  imageUrl?: string;
  image_url?: string;
  thumbnailUrl?: string;
  thumbnail_url?: string;
  previewImageUrl?: string;
  preview_image_url?: string;
}

interface OutfitListOption {
  value: string;
  label: string;
  detail: string;
  group: 'Saved Outfits' | 'Trip Packing Items' | 'Outfit Rack' | 'Virtual Closet';
  colorHex: string;
  imageUrl?: string;
  backendOutfitId?: number;
}

function addDaysToIso(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addLocalDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function formatDateRangeLabel(startIso: string, endIso: string): string {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const s = new Date(sy, (sm || 1) - 1, sd || 1);
  const e = new Date(ey, (em || 1) - 1, ed || 1);
  const sText = s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const eText = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (sy === ey) {
    return `${sText} \u2013 ${eText}, ${ey}`;
  }
  return `${sText}, ${sy} \u2013 ${eText}, ${ey}`;
}

function parseTripDayLabels(datesStr: string, extraDays = 0): string[] {
  const labels: string[] = [];

  // ISO range: "2026-12-20 - 2026-12-24"
  const isoMatches = datesStr.match(/\b(\d{4})-(\d{2})-(\d{2})\b/g);
  if (isoMatches && isoMatches.length >= 1) {
    const [sy, sm, sd] = isoMatches[0].split('-').map(Number);
    const [ey, em, ed] = (isoMatches[1] || isoMatches[0]).split('-').map(Number);
    const start = new Date(sy, (sm || 1) - 1, sd || 1);
    const end = new Date(ey, (em || 1) - 1, ed || 1);
    const diff = end >= start ? Math.round((end.getTime() - start.getTime()) / 86400000) + 1 : 1;
    const total = Math.min(Math.max(diff, 1), 30) + extraDays;
    for (let i = 0; i < total; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      labels.push(`Day ${i + 1} (${datePart})`);
    }
    return labels;
  }

  const monthMap: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };

  // Named-month range: "Dec 20 - Dec 24, 2026", "Dec 30, 2026 - Jan 3, 2027", or "Nov 4 - 9"
  const rangeMatch = datesStr.match(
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
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startYear = explicitStartYear ?? explicitEndYear ?? now.getFullYear();
    const endYear = explicitEndYear ?? startYear;

    if (startMon !== undefined && endMon !== undefined) {
      const start = new Date(startYear, startMon, startDay);
      const end = new Date(endYear, endMon, endDay);
      if (end < start) end.setFullYear(start.getFullYear() + 1);
      // Roll yearless dates that already passed into next year
      if (explicitStartYear === null && explicitEndYear === null && end < todayStart) {
        start.setFullYear(start.getFullYear() + 1);
        end.setFullYear(end.getFullYear() + 1);
      }
      const diff = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
      const total = Math.min(Math.max(diff, 1), 30) + extraDays;
      for (let i = 0; i < total; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        labels.push(`Day ${i + 1} (${datePart})`);
      }
      return labels;
    }
  }

  const numDaysMatch = datesStr.match(/(\d+)\s*-?\s*day/i);
  const baseCount = numDaysMatch ? Math.min(Math.max(parseInt(numDaysMatch[1], 10), 1), 30) : 3;
  for (let i = 1; i <= baseCount + extraDays; i++) {
    labels.push(`Day ${i}`);
  }
  return labels;
}
interface LocalTripPlan {
  id: string;
  destination: string;
  dates: string;
  climate: string;
  season: Season;
  paletteHexes: string[];
  packingList: LocalPackingItem[];
  dayOutfits: Record<string, DayOutfitEntry[]>;
  extraDays: number;
  notes?: string;
}

const CLIMATE_OPTIONS = [
  'Mild & Breezy (16–22°C)',
  'Warm & Sunny (24–32°C)',
  'Crisp & Cool (8–15°C)',
  'Formal City & Evening',
];

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

function resolveMediaUrl(raw?: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${API_BASE_URL}${trimmed}`;
  return `${API_BASE_URL}/${trimmed}`;
}

function pickItemImage(obj: unknown): string | undefined {
  if (!obj || typeof obj !== 'object') return undefined;
  const rec = obj as Record<string, unknown>;
  const keys = [
    'imageUrl',
    'image_url',
    'thumbnailUrl',
    'thumbnail_url',
    'previewImageUrl',
    'preview_image_url',
    'previewUrl',
    'preview_url',
    'photoUrl',
    'photo_url',
    'garmentImageUrl',
    'garment_image_url',
    'resultImageUrl',
    'result_image_url',
    'image',
    'photo',
    'src',
  ];
  for (const key of keys) {
    const resolved = resolveMediaUrl(rec[key]);
    if (resolved) return resolved;
  }
  return undefined;
}

function isLightHex(hex: string): boolean {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return false;
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}

const OutfitThumb: React.FC<{
  src?: string;
  alt: string;
  colorHex: string;
  sizeClass?: string;
}> = ({ src, alt, colorHex, sizeClass = 'h-10 w-10' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`${sizeClass} shrink-0 rounded-lg border border-[#DDD5C8] bg-white object-cover dark:border-[#383840] dark:bg-[#1E1E22]`}
      />
    );
  }

  return (
    <span
      title={alt}
      className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-lg border border-black/15`}
      style={{ backgroundColor: colorHex || '#8570B5' }}
    >
      <Shirt className={`h-4 w-4 ${isLightHex(colorHex) ? 'text-[#444444]' : 'text-white'}`} />
    </span>
  );
};

export const TripPlannerPage: React.FC = () => {
  const ctx = useToneCraft();
  const { user, trips, closetItems, activeRack, showToast } = ctx;
  const isMen = user.gender === 'men';
  const seasonProfile = SEASON_PROFILES[user.season];

  // Normalize context trips into interactive state safely
  const mapContextTrip = (t: (typeof trips)[number]): LocalTripPlan => {
    const raw = t as unknown as Record<string, unknown>;
    const rawItems = Array.isArray(raw.packingList)
      ? (raw.packingList as Record<string, unknown>[])
      : Array.isArray(raw.items)
      ? (raw.items as Record<string, unknown>[])
      : [];

    const resolvedDates =
      typeof raw.dates === 'string' && raw.dates
        ? raw.dates
        : typeof raw.dateRange === 'string' && raw.dateRange
        ? raw.dateRange
        : typeof raw.startDate === 'string' && typeof raw.endDate === 'string'
        ? `${raw.startDate} \u2013 ${raw.endDate}`
        : 'Upcoming Trip';

    const resolvedPalette = Array.isArray(raw.paletteHexes)
      ? (raw.paletteHexes as string[])
      : Array.isArray(raw.colors)
      ? (raw.colors as string[])
      : seasonProfile.recommendedColors.slice(0, 4).map((s) => s.hex);

    const hasToken = Boolean(localStorage.getItem('tonecraft_access_token'));
    const isBackendId = /^\d+$/.test(t.id);

    const resolvedTripDates =
      hasToken && isBackendId
        ? resolvedDates
        : (() => {
            try {
              return localStorage.getItem(`tonecraft_trip_dates_${t.id}`) || resolvedDates;
            } catch {
              return resolvedDates;
            }
          })();

    const backendDayOutfits =
      raw.dayOutfits && typeof raw.dayOutfits === 'object'
        ? (raw.dayOutfits as Record<string, DayOutfitEntry[]>)
        : {};

    const resolvedDayOutfits =
      hasToken && isBackendId
        ? backendDayOutfits
        : (() => {
            try {
              const cached = localStorage.getItem(`tonecraft_trip_days_${t.id}`);
              if (cached) return JSON.parse(cached) as Record<string, DayOutfitEntry[]>;
            } catch {}
            return backendDayOutfits;
          })();

    return {
      id: t.id,
      destination: t.destination,
      dates: resolvedTripDates,
      climate: t.climate,
      season: (raw.season as Season) || user.season,
      paletteHexes: resolvedPalette,
      dayOutfits: resolvedDayOutfits,
      extraDays: 0,
      notes: typeof raw.notes === 'string' ? raw.notes : undefined,
      packingList: rawItems.map((item, idx) => ({
        id:
          typeof item.id === 'string' && item.id
            ? item.id
            : `${t.id}-item-${idx}`,
        name:
          typeof item.name === 'string' && item.name
            ? item.name
            : typeof item.label === 'string'
            ? item.label
            : 'Capsule Piece',
        category: (item.category as ClothingCategory) || 'Tops',
        colorHex:
          typeof item.colorHex === 'string' && item.colorHex
            ? item.colorHex
            : '#B98E62',
        packed: Boolean(item.packed),
      })),
    };
  };

  const [tripList, setTripList] = useState<LocalTripPlan[]>(() =>
    trips.map(mapContextTrip)
  );

  const [selectedTripId, setSelectedTripId] = useState<string>(
    tripList[0]?.id || ''
  );
  const [weatherByDate, setWeatherByDate] = useState<Record<string, DailyWeather>>({});

  useEffect(() => {
    setWeatherByDate({});
    setConfirmDeleteTrip(false);
  }, [selectedTripId]);

  // Keep local tripList synced with ToneCraftContext / SQLite loads, additions, and deletions
  useEffect(() => {
    setTripList((prev) => {
      const prevById = new Map(prev.map((item) => [item.id, item]));
      return trips.map((t) => {
        const mapped = mapContextTrip(t);
        const existing = prevById.get(t.id);
        if (!existing) return mapped;
        return {
          ...existing,
          dates: mapped.dates,
          dayOutfits: mapped.dayOutfits,
          extraDays: existing.extraDays || 0,
        };
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trips]);

  useEffect(() => {
    if (tripList.length === 0) {
      if (selectedTripId !== '') setSelectedTripId('');
      return;
    }
    if (!tripList.some((t) => t.id === selectedTripId)) {
      setSelectedTripId(tripList[0].id);
    }
  }, [tripList, selectedTripId]);

  // Add new packing item input state
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] =
    useState<ClothingCategory>('Tops');

  // Day-by-Day Outfit Planner state
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfitOption[]>([]);
  const [daySelection, setDaySelection] = useState<Record<string, string>>({});
  const [customDayLook, setCustomDayLook] = useState<Record<string, string>>({});
  const [openPickerDay, setOpenPickerDay] = useState<string | null>(null);

  useEffect(() => {
    setDaySelection({});
    setOpenPickerDay(null);
    setEditingDates(false);
  }, [selectedTripId]);

  useEffect(() => {
    const ctxAny = ctx as unknown as Record<string, unknown>;
    const contextOutfits = Array.isArray(ctxAny.savedOutfits)
      ? (ctxAny.savedOutfits as SavedOutfitOption[])
      : Array.isArray(ctxAny.outfits)
      ? (ctxAny.outfits as SavedOutfitOption[])
      : [];
    if (contextOutfits.length > 0) {
      setSavedOutfits(contextOutfits);
    }

    const token = localStorage.getItem('tonecraft_access_token');
    if (!token) return;

    const headers = { Authorization: `Bearer ${token}` };
    fetch(`${API_BASE_URL}/api/outfits`, { headers })
      .then((res) => {
        if (res.status === 404) {
          return fetch(`${API_BASE_URL}/api/wardrobe/outfits`, { headers }).then((r) =>
            r.ok ? r.json() : []
          );
        }
        return res.ok ? res.json() : [];
      })
      .then((rows: SavedOutfitOption[]) => {
        if (Array.isArray(rows) && rows.length > 0) {
          setSavedOutfits(rows);
        }
      })
      .catch(() => {});
  }, [user.id]);

  // Plan New Trip modal state (defaults to upcoming 5-day trip inside 16d forecast window)
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [destination, setDestination] = useState('');
  const [tripStartDate, setTripStartDate] = useState(() => addLocalDaysIso(getLocalTodayIso(), 2));
  const [tripEndDate, setTripEndDate] = useState(() => addLocalDaysIso(getLocalTodayIso(), 6));
  const [editingDates, setEditingDates] = useState(false);
  const [confirmDeleteTrip, setConfirmDeleteTrip] = useState(false);
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [climate, setClimate] = useState(CLIMATE_OPTIONS[0]);
  const [tripNotes, setTripNotes] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (
      tripList.length > 0 &&
      !tripList.some((trip) => trip.id === selectedTripId)
    ) {
      setSelectedTripId(tripList[0].id);
    }
  }, [tripList, selectedTripId]);

  const activeTrip = useMemo(
    () =>
      tripList.find((trip) => trip.id === selectedTripId) ||
      tripList[0] ||
      null,
    [tripList, selectedTripId]
  );

  const activeTripRange = useMemo(
    () => (activeTrip ? parseTripDateRange(activeTrip.dates) : null),
    [activeTrip]
  );

  const weatherSuggestions = useMemo(() => {
    const days = Object.values(weatherByDate);
    if (days.length === 0) return [];
    const items: Array<{ name: string; category: ClothingCategory; colorHex: string }> = [];
    const accent = activeTrip?.paletteHexes[0] || seasonProfile.recommendedColors[0]?.hex || '#8570B5';
    if (days.some((d) => (d.precipProbPct ?? 0) >= 45 || (d.precipSumMm ?? 0) >= 2)) {
      items.push({ name: 'Compact Umbrella', category: 'Accessories', colorHex: '#2F3640' });
    }
    if (days.some((d) => d.tempMinC !== null && d.tempMinC <= 14)) {
      items.push({
        name: isMen ? 'Packable Wool Layer' : 'Packable Cashmere Cardigan',
        category: 'Outerwear',
        colorHex: accent,
      });
    }
    if (days.some((d) => d.uvMax !== null && d.uvMax >= 6)) {
      items.push({ name: 'UV Sunglasses', category: 'Accessories', colorHex: '#4A3728' });
    }
    if (days.some((d) => d.tempMaxC !== null && d.tempMaxC >= 30)) {
      items.push({ name: 'Breathable Linen Top', category: 'Tops', colorHex: '#F3EFE8' });
    }
    return items;
  }, [weatherByDate, activeTrip, isMen, seasonProfile]);

  // Gender-safe closet items for quick packing imports
  const eligibleCloset = useMemo(() => {
    if (!isMen) return closetItems;
    return closetItems.filter(
      (item) =>
        item.gender !== 'women' &&
        item.category !== 'Dresses' &&
        !/dress|blouse|skirt/i.test(item.name)
    );
  }, [closetItems, isMen]);

  // Gender-safe visible packing items on the active trip
  const visiblePackingList = useMemo(() => {
    if (!activeTrip) return [];
    if (!isMen) return activeTrip.packingList;
    return activeTrip.packingList.filter(
      (item) =>
        item.category !== 'Dresses' &&
        !/dress|blouse|skirt/i.test(item.name)
    );
  }, [activeTrip, isMen]);

  const packedCount = visiblePackingList.filter((item) => item.packed).length;

  const eligibleRack = useMemo(() => {
    if (!isMen) return activeRack;
    return activeRack.filter(
      (item) =>
        item.category !== 'Dresses' &&
        !/dress|blouse|skirt/i.test(item.name)
    );
  }, [activeRack, isMen]);

  const outfitListOptions = useMemo<OutfitListOption[]>(() => {
    const defaultHex =
      activeTrip?.paletteHexes[0] ||
      seasonProfile.recommendedColors[0]?.hex ||
      '#8570B5';
    const seen = new Set<string>();
    const options: OutfitListOption[] = [];

    const pushUnique = (opt: OutfitListOption) => {
      const key = opt.label.trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      options.push(opt);
    };

    const itemImageByName = new Map<string, string>();
    [...eligibleRack, ...eligibleCloset].forEach((piece) => {
      const key = piece.name.trim().toLowerCase();
      const url = pickItemImage(piece);
      if (key && url && !itemImageByName.has(key)) {
        itemImageByName.set(key, url);
      }
    });

    savedOutfits.forEach((outfit) => {
      const label = (outfit.name || outfit.title || `Outfit #${outfit.id}`).trim();
      pushUnique({
        value: `outfit:${outfit.id}`,
        label,
        detail: outfit.occasion || 'Saved Outfit',
        group: 'Saved Outfits',
        colorHex: outfit.colorHex || outfit.color_hex || defaultHex,
        imageUrl: pickItemImage(outfit),
        backendOutfitId: outfit.id,
      });
    });

    visiblePackingList.forEach((item) => {
      pushUnique({
        value: `pack:${item.id}`,
        label: item.name,
        detail: `Packed \u00B7 ${item.category}`,
        group: 'Trip Packing Items',
        colorHex: item.colorHex || defaultHex,
        imageUrl:
          pickItemImage(item) ||
          itemImageByName.get(item.name.trim().toLowerCase()),
      });
    });

    eligibleRack.forEach((item) => {
      pushUnique({
        value: `rack:${item.id}`,
        label: item.name,
        detail: `Rack \u00B7 ${item.category}`,
        group: 'Outfit Rack',
        colorHex: item.colorHex || defaultHex,
        imageUrl: pickItemImage(item),
      });
    });

    eligibleCloset.forEach((item) => {
      pushUnique({
        value: `closet:${item.id}`,
        label: item.name,
        detail: `Closet \u00B7 ${item.category}`,
        group: 'Virtual Closet',
        colorHex: item.colorHex || defaultHex,
        imageUrl: pickItemImage(item),
      });
    });

    return options;
  }, [
    savedOutfits,
    visiblePackingList,
    eligibleRack,
    eligibleCloset,
    activeTrip,
    seasonProfile,
  ]);

  const groupedOutfitOptions = useMemo(() => {
    const order: OutfitListOption['group'][] = [
      'Saved Outfits',
      'Trip Packing Items',
      'Outfit Rack',
      'Virtual Closet',
    ];
    return order
      .map((group) => ({
        group,
        items: outfitListOptions.filter((o) => o.group === group),
      }))
      .filter((entry) => entry.items.length > 0);
  }, [outfitListOptions]);

  const resolveAssignedImage = (entry: DayOutfitEntry): string | undefined => {
    const direct = pickItemImage(entry);
    if (direct) return direct;
    const match = outfitListOptions.find(
      (o) =>
        (entry.backendOutfitId !== undefined &&
          o.backendOutfitId === entry.backendOutfitId) ||
        o.label.trim().toLowerCase() === entry.label.trim().toLowerCase()
    );
    return match?.imageUrl;
  };
  const totalCount = visiblePackingList.length;
  const packedPercent =
    totalCount === 0 ? 0 : Math.round((packedCount / totalCount) * 100);

  // Toggle packed status for an item
  const handleToggleItemPacked = (itemId: string) => {
    if (!activeTrip) return;

    setTripList((prev) =>
      prev.map((trip) => {
        if (trip.id !== activeTrip.id) return trip;
        return {
          ...trip,
          packingList: trip.packingList.map((item) =>
            item.id === itemId ? { ...item, packed: !item.packed } : item
          ),
        };
      })
    );

    const contextAny = ctx as unknown as {
      toggleTripItem?: (tripId: string, itemId: string) => void;
      togglePackingItem?: (tripId: string, itemId: string) => void;
    };
    contextAny.toggleTripItem?.(activeTrip.id, itemId);
    contextAny.togglePackingItem?.(activeTrip.id, itemId);
  };

  // Add a custom item to the active trip's packing checklist
  const handleAddCustomPackingItem = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeTrip || !newItemName.trim()) return;

    const safeCategory =
      isMen && newItemCategory === 'Dresses' ? 'Outerwear' : newItemCategory;
    const defaultHex =
      seasonProfile.recommendedColors[0]?.hex || '#B98E62';

    const createdItem: LocalPackingItem = {
      id: `pack-${Date.now()}`,
      name: newItemName.trim(),
      category: safeCategory,
      colorHex: defaultHex,
      packed: false,
    };

    setTripList((prev) =>
      prev.map((trip) =>
        trip.id === activeTrip.id
          ? { ...trip, packingList: [...trip.packingList, createdItem] }
          : trip
      )
    );

    setNewItemName('');
    showToast(`Added "${createdItem.name}" to ${activeTrip.destination}`);
  };

  // Import a piece from Virtual Closet or Outfit Rack into the trip checklist
  const handleImportPiece = (piece: {
    name: string;
    category: ClothingCategory;
    colorHex: string;
  }) => {
    if (!activeTrip) return;

    const alreadyAdded = activeTrip.packingList.some(
      (item) => item.name.toLowerCase() === piece.name.toLowerCase()
    );
    if (alreadyAdded) {
      showToast(`"${piece.name}" is already in this packing list.`, 'info');
      return;
    }

    const safeCategory =
      isMen && piece.category === 'Dresses' ? 'Outerwear' : piece.category;

    const importedItem: LocalPackingItem = {
      id: `pack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: piece.name,
      category: safeCategory,
      colorHex: piece.colorHex,
      packed: false,
    };

    setTripList((prev) =>
      prev.map((trip) =>
        trip.id === activeTrip.id
          ? { ...trip, packingList: [...trip.packingList, importedItem] }
          : trip
      )
    );
    showToast(`Packed "${piece.name}" into ${activeTrip.destination}`);
  };

  const handleRemovePackingItem = (itemId: string) => {
    if (!activeTrip) return;
    setTripList((prev) =>
      prev.map((trip) =>
        trip.id === activeTrip.id
          ? {
              ...trip,
              packingList: trip.packingList.filter((i) => i.id !== itemId),
            }
          : trip
      )
    );
  };

  const syncTripDayOutfits = (tripId: string, updatedMap: Record<string, DayOutfitEntry[]>) => {
    const token = localStorage.getItem('tonecraft_access_token');
    if (/^\d+$/.test(tripId) && token) {
      const updateFn = (ctx as unknown as {
        updateTrip?: (id: string, u: Record<string, unknown>) => Promise<boolean>;
      }).updateTrip;
      if (updateFn) {
        void updateFn(tripId, { dayOutfits: updatedMap });
        return;
      }
      void fetch(`${API_BASE_URL}/api/trips/${tripId}/day-outfits`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ day_outfits: updatedMap }),
      }).then((res) => {
        if (!res.ok) {
          showToast('Could not save assigned outfits to database.', 'info');
        }
      }).catch(() => {
        showToast('Could not save assigned outfits to database.', 'info');
      });
      return;
    }
    try {
      localStorage.setItem(`tonecraft_trip_days_${tripId}`, JSON.stringify(updatedMap));
    } catch {}
  };

  const handleToggleDayOption = (dayLabel: string, opt: OutfitListOption) => {
    if (!activeTrip) return;
    const existing = activeTrip.dayOutfits[dayLabel] || [];
    const match = existing.find(
      (e) =>
        (opt.backendOutfitId !== undefined && e.backendOutfitId === opt.backendOutfitId) ||
        e.label.trim().toLowerCase() === opt.label.trim().toLowerCase()
    );

    const nextEntries = match
      ? existing.filter((e) => e.id !== match.id)
      : [
          ...existing,
          {
            id: `day-${opt.value.replace(/[^a-zA-Z0-9_-]/g, '-')}-${Date.now()}`,
            label: opt.label,
            detail: opt.detail,
            colorHex: opt.colorHex,
            backendOutfitId: opt.backendOutfitId,
          },
        ];

    const updatedMap = {
      ...activeTrip.dayOutfits,
      [dayLabel]: nextEntries,
    };
    setTripList((prev) =>
      prev.map((t) => (t.id === activeTrip.id ? { ...t, dayOutfits: updatedMap } : t))
    );
    syncTripDayOutfits(activeTrip.id, updatedMap);
    showToast(
      match
        ? `Removed "${opt.label}" from ${dayLabel}`
        : `Assigned "${opt.label}" to ${dayLabel}`
    );
  };

  const handleAssignDayOutfit = (dayLabel: string) => {
    if (!activeTrip) return;

    const customText = (customDayLook[dayLabel] || '').trim();
    const chosenValue = daySelection[dayLabel] || '';
    const existing = activeTrip.dayOutfits[dayLabel] || [];
    const defaultHex =
      activeTrip.paletteHexes[0] || seasonProfile.recommendedColors[0]?.hex || '#8570B5';

    let newEntry: DayOutfitEntry | null = null;

    if (customText) {
      if (existing.some((e) => e.label.trim().toLowerCase() === customText.toLowerCase())) {
        showToast(`"${customText}" is already assigned to ${dayLabel}.`, 'info');
        return;
      }
      newEntry = {
        id: `day-look-${Date.now()}`,
        label: customText,
        detail: 'Custom Day Look',
        colorHex: defaultHex,
      };
    } else if (chosenValue) {
      const found = outfitListOptions.find((o) => o.value === chosenValue);
      if (found) {
        const dup = existing.some(
          (e) =>
            (found.backendOutfitId !== undefined &&
              e.backendOutfitId === found.backendOutfitId) ||
            e.label.trim().toLowerCase() === found.label.trim().toLowerCase()
        );
        if (dup) {
          showToast(`"${found.label}" is already assigned to ${dayLabel}.`, 'info');
          setDaySelection((prev) => ({ ...prev, [dayLabel]: '' }));
          return;
        }
        newEntry = {
          id: `day-${found.value.replace(/[^a-zA-Z0-9_-]/g, '-')}-${Date.now()}`,
          label: found.label,
          detail: found.detail,
          colorHex: found.colorHex,
          backendOutfitId: found.backendOutfitId,
        };
      }
    }

    if (!newEntry) {
      showToast('Select an outfit from the list or type a custom look first.', 'info');
      return;
    }

    const updatedMap = {
      ...activeTrip.dayOutfits,
      [dayLabel]: [...existing, newEntry],
    };

    setTripList((prev) =>
      prev.map((t) => (t.id === activeTrip.id ? { ...t, dayOutfits: updatedMap } : t))
    );
    setCustomDayLook((prev) => ({ ...prev, [dayLabel]: '' }));
    setDaySelection((prev) => ({ ...prev, [dayLabel]: '' }));
    syncTripDayOutfits(activeTrip.id, updatedMap);
    showToast(`Assigned "${newEntry.label}" to ${dayLabel}`);
  };

  const handleRemoveDayOutfit = (dayLabel: string, entryId: string) => {
    if (!activeTrip) return;
    const existing = activeTrip.dayOutfits[dayLabel] || [];
    const updatedMap = {
      ...activeTrip.dayOutfits,
      [dayLabel]: existing.filter((e) => e.id !== entryId),
    };
    setTripList((prev) =>
      prev.map((t) => (t.id === activeTrip.id ? { ...t, dayOutfits: updatedMap } : t))
    );
    syncTripDayOutfits(activeTrip.id, updatedMap);
  };

  const handleAddExtraTripDay = () => {
    if (!activeTrip) return;
    setTripList((prev) =>
      prev.map((t) =>
        t.id === activeTrip.id ? { ...t, extraDays: (t.extraDays || 0) + 1 } : t
      )
    );
  };

  const handleOpenEditDates = () => {
    if (!activeTrip) return;
    const todayIso = getLocalTodayIso();
    const fallbackStart = addLocalDaysIso(todayIso, 2);
    const startVal =
      activeTripRange && !activeTripRange.isPreview ? activeTripRange.startDate : fallbackStart;
    const endVal =
      activeTripRange && !activeTripRange.isPreview
        ? activeTripRange.endDate
        : addLocalDaysIso(startVal, 4);
    setEditStartDate(startVal);
    setEditEndDate(endVal >= startVal ? endVal : startVal);
    setEditingDates(true);
  };

  const handleSaveEditedDates = async () => {
    if (!activeTrip || !editStartDate || !editEndDate) return;
    if (editEndDate < editStartDate) {
      showToast('End date must be on or after the start date.', 'info');
      return;
    }
    const nextLabel = formatDateRangeLabel(editStartDate, editEndDate);
    const oldLabels = parseTripDayLabels(activeTrip.dates, activeTrip.extraDays);
    const newLabels = parseTripDayLabels(nextLabel, activeTrip.extraDays);
    const remapped: Record<string, DayOutfitEntry[]> = {};
    Object.entries(activeTrip.dayOutfits).forEach(([label, entries]) => {
      const idx = oldLabels.indexOf(label);
      const targetKey = idx >= 0 && newLabels[idx] ? newLabels[idx] : label;
      remapped[targetKey] = [...(remapped[targetKey] || []), ...entries];
    });

    const token = localStorage.getItem('tonecraft_access_token');
    if (/^\d+$/.test(activeTrip.id) && token) {
      const updateFn = (ctx as unknown as {
        updateTrip?: (id: string, u: Record<string, unknown>) => Promise<boolean>;
      }).updateTrip;
      if (updateFn) {
        const ok = await updateFn(activeTrip.id, { dates: nextLabel, dayOutfits: remapped });
        if (!ok) return;
      }
    } else {
      try {
        localStorage.setItem(`tonecraft_trip_dates_${activeTrip.id}`, nextLabel);
        localStorage.setItem(`tonecraft_trip_days_${activeTrip.id}`, JSON.stringify(remapped));
      } catch {}
    }

    setTripList((prev) =>
      prev.map((t) =>
        t.id === activeTrip.id ? { ...t, dates: nextLabel, dayOutfits: remapped } : t
      )
    );
    setWeatherByDate({});
    setEditingDates(false);
    showToast(`Updated dates for ${activeTrip.destination} to ${nextLabel}`);
  };

  // Create a new trip with a seasonal 5-4-3-2-1 capsule starter list
  const handleDeleteActiveTrip = async () => {
    if (!activeTrip) return;
    const deletedId = activeTrip.id;
    const deletedName = activeTrip.destination;
    const deleteFn = (ctx as unknown as {
      deleteTrip?: (id: string) => Promise<boolean>;
    }).deleteTrip;

    const ok = deleteFn ? await deleteFn(deletedId) : true;
    if (!ok) return;

    setTripList((prev) => {
      const next = prev.filter((t) => t.id !== deletedId);
      if (selectedTripId === deletedId) {
        setSelectedTripId(next[0]?.id || '');
      }
      return next;
    });
    setConfirmDeleteTrip(false);
    setEditingDates(false);
    setWeatherByDate({});
    if (!deleteFn) {
      showToast(`Deleted trip to ${deletedName}`, 'info');
    }
  };

    const handleCreateTrip = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!destination.trim()) {
      setFormError('Please enter a destination city or region.');
      return;
    }

    const todayIso = getLocalTodayIso();
    if (!tripStartDate || !tripEndDate) {
      setFormError('Please select both a start date and an end date.');
      return;
    }
    if (tripStartDate < todayIso) {
      setFormError('Start date cannot be in the past. Pick today or a future date.');
      return;
    }
    if (tripEndDate < tripStartDate) {
      setFormError('End date must be on or after the start date.');
      return;
    }

    const swatches = seasonProfile.recommendedColors;
    const starterPieces: LocalPackingItem[] = eligibleCloset
      .slice(0, 5)
      .map((item, idx) => ({
        id: `init-${Date.now()}-${idx}`,
        name: item.name,
        category: item.category,
        colorHex: item.colorHex,
        packed: idx === 0,
      }));

    if (starterPieces.length < 4) {
      starterPieces.push({
        id: `init-${Date.now()}-extra`,
        name: isMen
          ? 'Tailored Merino Travel Overshirt'
          : 'Draped Tonal Travel Cardigan',
        category: 'Outerwear',
        colorHex: swatches[1]?.hex || '#B98E62',
        packed: false,
      });
    }

    const formattedDates = formatDateRangeLabel(tripStartDate, tripEndDate);
    const paletteHexes = swatches.slice(0, 4).map((s) => s.hex);
    const notesText =
      tripNotes.trim() ||
      `Built around ${user.subSeason} neutrals and one accent layer for effortless mix-and-match outfits.`;

    const contextAny = ctx as unknown as {
      addTrip?: (trip: Record<string, unknown>) => Promise<((typeof ctx.trips)[number]) | null>;
    };

    if (contextAny.addTrip) {
      const saved = await contextAny.addTrip({
        destination: destination.trim(),
        dates: formattedDates,
        startDate: tripStartDate,
        endDate: tripEndDate,
        climate,
        season: user.season,
        paletteHexes,
        notes: notesText,
        dayOutfits: {},
        activities: [notesText],
        items: starterPieces,
      });

      if (!saved) {
        setFormError('Could not save trip to the database. Check that the backend is running and you are signed in.');
        return;
      }

      const mapped = mapContextTrip(saved);
      setTripList((prev) => [mapped, ...prev.filter((t) => t.id !== mapped.id)]);
      setSelectedTripId(mapped.id);
    } else {
      const newTrip: LocalTripPlan = {
        id: `trip-${Date.now()}`,
        destination: destination.trim(),
        dates: formattedDates,
        climate,
        season: user.season,
        paletteHexes,
        packingList: starterPieces,
        dayOutfits: {},
        extraDays: 0,
        notes: notesText,
      };
      setTripList((prev) => [newTrip, ...prev]);
      setSelectedTripId(newTrip.id);
      showToast(`Created capsule plan for ${newTrip.destination}`);
    }

    setDestination('');
    setTripNotes('');
    setFormError('');
    setCreateModalOpen(false);
  };

  const availableCategories: ClothingCategory[] = isMen
    ? ['Tops', 'Bottoms', 'Outerwear', 'Shoes', 'Accessories']
    : ['Tops', 'Bottoms', 'Outerwear', 'Dresses', 'Shoes', 'Accessories'];

  return (
    <div className="space-y-6">
      {/* 1. Top Header Banner & Trip Selector Tabs */}
      <Card className="space-y-4 bg-gradient-to-br from-white via-[#F8F6F2] to-[#EEE9F6]/55 dark:from-[#252529] dark:via-[#222226] dark:to-[#2E293D]/40">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">
                <Briefcase className="h-3.5 w-3.5" />
                Capsule Travel Planner
              </Badge>
              <Badge variant="beige">{user.subSeason}</Badge>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
              Mix-and-Match Trip Capsules
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
              Pack around 3–4 harmonizing shades from your palette so every top,
              bottom, and outer layer pairs cleanly.
            </p>
          </div>

          <Button
            type="button"
            variant="primary"
            onClick={() => {
              const freshStart = addLocalDaysIso(getLocalTodayIso(), 2);
              setTripStartDate(freshStart);
              setTripEndDate(addLocalDaysIso(freshStart, 4));
              setFormError('');
              setCreateModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Plan New Trip
          </Button>
        </div>

        {/* Trip Switcher Pills */}
        {tripList.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t border-[#E5DFD5] pt-3 dark:border-[#323238]">
            {tripList.map((trip) => {
              const active = activeTrip?.id === trip.id;
              return (
                <button
                  key={trip.id}
                  type="button"
                  onClick={() => setSelectedTripId(trip.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border-[#8570B5] bg-[#8570B5] text-white shadow-xs'
                      : 'border-[#DDD5C8] bg-white text-[#252525] hover:border-[#8570B5] dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{trip.destination}</span>
                  <span
                    className={`text-[10px] ${
                      active ? 'text-white/80' : 'text-[#858585]'
                    }`}
                  >
                    ({trip.dates})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {/* 2. Active Trip Workspace */}
      {activeTrip ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Trip Details, Palette Anchors & Quick Wardrobe Import */}
          <div className="min-w-0 space-y-6 lg:col-span-5">
            <Card className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Badge variant="violet">{activeTrip.season} Capsule</Badge>
                  <span className="text-xs font-semibold text-[#8570B5]">
                    {packedPercent}% Packed
                  </span>
                </div>
                <h3 className="font-serif text-2xl font-semibold">
                  {activeTrip.destination}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#666666] dark:text-[#A1A1AA]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#8570B5]" />
                    {activeTrip.dates}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CloudSun className="h-3.5 w-3.5 text-[#8570B5]" />
                    {activeTrip.climate}
                  </span>
                </div>
              </div>

              {/* Suitcase Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>Suitcase Readiness</span>
                  <span>
                    {packedCount} of {totalCount} items packed
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E9E1D5] dark:bg-[#323238]">
                  <div
                    className="h-full rounded-full bg-[#8570B5] transition-all duration-300"
                    style={{ width: `${packedPercent}%` }}
                  />
                </div>
              </div>

              {/* Capsule Color Swatches */}
              <div className="space-y-2 border-t border-[#E5DFD5] pt-3 dark:border-[#323238]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
                  Trip Color Anchors
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {activeTrip.paletteHexes.map((hex, index) => (
                    <div
                      key={`${hex}-${index}`}
                      className="flex items-center gap-1.5 rounded-full border border-[#E5DFD5] bg-[#F8F6F2] px-2.5 py-1 text-xs dark:border-[#323238] dark:bg-[#1E1E22]"
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="font-mono text-[11px]">{hex}</span>
                    </div>
                  ))}
                </div>
              </div>

              {activeTrip.notes && (
                <p className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 text-xs leading-relaxed text-[#555555] dark:border-[#323238] dark:bg-[#1E1E22] dark:text-[#D4D4D8]">
                  {activeTrip.notes}
                </p>
              )}
              <div className="space-y-2 border-t border-[#E5DFD5] pt-3 dark:border-[#323238]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
                  Live Weather & Forecast
                </p>
                <TripWeatherStrip
                  key={activeTrip.id}
                  destination={activeTrip.destination}
                  dates={activeTrip.dates}
                  onWeatherLoaded={setWeatherByDate}
                />
                {weatherSuggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {weatherSuggestions.map((sug) => (
                      <button
                        key={sug.name}
                        type="button"
                        onClick={() => handleImportPiece(sug)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DDD5C8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#555555] hover:border-[#8570B5] hover:text-[#8570B5] dark:border-[#383840] dark:bg-[#252529] dark:text-[#D4D4D8]"
                      >
                        <Plus className="h-3 w-3" />
                        {sug.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* Quick Import from Rack or Closet */}
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#8570B5]" />
                  <h4 className="font-serif text-lg font-semibold">
                    Quick Pack From Wardrobe
                  </h4>
                </div>
                <span className="text-[11px] text-[#858585]">1-click add</span>
              </div>

              <div className="space-y-2">
                {[...activeRack, ...eligibleCloset]
                  .filter(
                    (piece, index, arr) =>
                      arr.findIndex((p) => p.name === piece.name) === index &&
                      !(
                        isMen &&
                        (piece.category === 'Dresses' ||
                          /dress|blouse|skirt/i.test(piece.name))
                      )
                  )
                  .slice(0, 5)
                  .map((piece) => (
                    <div
                      key={piece.id}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-2.5 dark:border-[#323238] dark:bg-[#1E1E22]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: piece.colorHex }}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">
                            {piece.name}
                          </p>
                          <p className="text-[10px] text-[#858585]">
                            {piece.category}
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleImportPiece(piece)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Pack
                      </Button>
                    </div>
                  ))}
              </div>
            </Card>
          </div>

          {/* Right Column: Interactive Packing Checklist & Day-by-Day Outfits */}
          <div className="min-w-0 space-y-6 lg:col-span-7">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-xl font-semibold">
                  Interactive Packing Checklist
                </h3>
                <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                  Check off pieces as they go into your bag or add custom
                  essentials below.
                </p>
              </div>
              <Badge variant="beige">
                {packedCount}/{totalCount} Ready
              </Badge>
            </div>

            {/* Add Custom Packing Item Form */}
            <form
              onSubmit={handleAddCustomPackingItem}
              className="flex flex-col gap-2 rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 dark:border-[#323238] dark:bg-[#1E1E22] sm:flex-row"
            >
              <input
                type="text"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Add item (e.g., Polarized Tortoise Sunglasses)..."
                className="min-w-0 flex-1 rounded-xl border border-[#DDD5C8] bg-white px-3 py-2 text-xs text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
              />
              <select
                aria-label="New packing item category"
                value={newItemCategory}
                onChange={(e) =>
                  setNewItemCategory(e.target.value as ClothingCategory)
                }
                className="rounded-xl border border-[#DDD5C8] bg-white px-3 py-2 text-xs text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <Button type="submit" variant="primary" size="sm">
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </Button>
            </form>

            {/* Checklist Items */}
            {visiblePackingList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D6CEC0] p-8 text-center dark:border-[#383840]">
                <Shirt className="mx-auto h-7 w-7 text-[#8570B5]" />
                <p className="mt-2 text-sm font-medium">
                  No items on this trip checklist yet.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {visiblePackingList.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                      item.packed
                        ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                        : 'border-[#E5DFD5] bg-white dark:border-[#323238] dark:bg-[#252529]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleItemPacked(item.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      {item.packed ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-[#858585]" />
                      )}

                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: item.colorHex }}
                      />

                      <span
                        className={`truncate text-sm font-medium ${
                          item.packed
                            ? 'text-[#858585] line-through'
                            : 'text-[#252525] dark:text-[#F5F3EF]'
                        }`}
                      >
                        {item.name}
                      </span>
                    </button>

                    <div className="flex items-center gap-2">
                      <Badge variant="default">{item.category}</Badge>
                      <button
                        type="button"
                        onClick={() => handleRemovePackingItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-lg p-1 text-[#858585] hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Day-by-Day Trip Outfit Schedule */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#8570B5]" />
                <div>
                  <h3 className="font-serif text-xl font-semibold">
                    Daily Outfit Itinerary
                  </h3>
                  <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                    Assign saved outfits, packed capsule pieces, or custom looks to each day of your trip.
                  </p>
                </div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleAddExtraTripDay}>
                <Plus className="h-3.5 w-3.5" />
                Add Day
              </Button>
            </div>

            <div className="space-y-3">
              {parseTripDayLabels(activeTrip.dates, activeTrip.extraDays).map((dayLabel, dayIdx) => {
                const assigned = activeTrip.dayOutfits[dayLabel] || [];
                const selectedOption = daySelection[dayLabel]
                  ? outfitListOptions.find((o) => o.value === daySelection[dayLabel])
                  : undefined;
                const dayIso = activeTripRange
                  ? addDaysToIso(activeTripRange.startDate, dayIdx)
                  : '';
                const dayWeather = dayIso ? weatherByDate[dayIso] : undefined;
                return (
                  <div
                    key={dayLabel}
                    className="min-w-0 space-y-2.5 rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] p-3.5 dark:border-[#323238] dark:bg-[#1E1E22]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#8570B5]">
                          {dayLabel}
                        </span>
                        {dayWeather && (
                          <span
                            title={dayWeather.packingTips.join(' ')}
                            className="inline-flex items-center gap-1 rounded-full border border-[#DDD5C8] bg-white px-2 py-0.5 text-[11px] font-medium text-[#555555] dark:border-[#383840] dark:bg-[#252529] dark:text-[#D4D4D8]"
                          >
                            <WeatherIcon iconKey={dayWeather.iconKey} className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {dayWeather.tempMinC ?? '–'}°–{dayWeather.tempMaxC ?? '–'}°C
                            </span>
                            {dayWeather.precipProbPct !== null && dayWeather.precipProbPct >= 30 && (
                              <span className="text-sky-600 dark:text-sky-400">
                                · {dayWeather.precipProbPct}% rain
                              </span>
                            )}
                            {dayWeather.source === 'historical' && (
                              <span className="text-amber-700 dark:text-amber-300">(est.)</span>
                            )}
                            {dayWeather.source === 'recorded' && (
                              <span className="text-slate-500">(past)</span>
                            )}
                            {activeTripRange?.isPreview && dayWeather.source === 'forecast' && (
                              <span className="text-[#8570B5]">(preview)</span>
                            )}
                          </span>
                        )}
                      </div>
                      <Badge variant="beige">
                        {assigned.length} {assigned.length === 1 ? "Look" : "Looks"}
                      </Badge>
                    </div>
                    {dayWeather?.packingTips[0] && (
                      <p className="text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                        {dayWeather.conditionLabel} · {dayWeather.packingTips[0]}
                      </p>
                    )}

                    <div className="space-y-2">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <select
                          aria-label={`Select outfit for ${dayLabel}`}
                          value={daySelection[dayLabel] || ''}
                          onChange={(e) =>
                            setDaySelection((prev) => ({
                              ...prev,
                              [dayLabel]: e.target.value,
                            }))
                          }
                          className="w-full min-w-0 rounded-xl border border-[#DDD5C8] bg-white px-3 py-2 text-xs text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
                        >
                          <option value="">
                            {outfitListOptions.length > 0
                              ? `Choose from ${outfitListOptions.length} outfits & pieces...`
                              : 'No outfits or closet items yet'}
                          </option>
                          {groupedOutfitOptions.map(({ group, items }) => (
                            <optgroup key={group} label={group}>
                              {items.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label} ({opt.detail})
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>

                        <input
                          type="text"
                          value={customDayLook[dayLabel] || ''}
                          onChange={(e) =>
                            setCustomDayLook((prev) => ({
                              ...prev,
                              [dayLabel]: e.target.value,
                            }))
                          }
                          placeholder="Or type custom outfit..."
                          className="w-full min-w-0 rounded-xl border border-[#DDD5C8] bg-white px-3 py-2 text-xs text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
                        />
                      </div>

                      {selectedOption && (
                        <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#DDD5C8] bg-white p-2 dark:border-[#383840] dark:bg-[#252529]">
                          <OutfitThumb
                            src={selectedOption.imageUrl}
                            alt={selectedOption.label}
                            colorHex={selectedOption.colorHex}
                            sizeClass="h-12 w-12"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[#252525] dark:text-[#F5F3EF]">
                              {selectedOption.label}
                            </p>
                            <p className="truncate text-[11px] text-[#858585]">
                              {selectedOption.group} &middot; {selectedOption.detail}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {outfitListOptions.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="shrink-0 whitespace-nowrap"
                            onClick={() =>
                              setOpenPickerDay((prev) =>
                                prev === dayLabel ? null : dayLabel
                              )
                            }
                          >
                            {openPickerDay === dayLabel ? 'Hide List' : 'Pick List'}
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          className="shrink-0 whitespace-nowrap"
                          onClick={() => handleAssignDayOutfit(dayLabel)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Assign
                        </Button>
                      </div>
                    </div>

                    {openPickerDay === dayLabel && outfitListOptions.length > 0 && (
                      <div className="space-y-3 rounded-xl border border-[#DDD5C8] bg-white p-3 dark:border-[#383840] dark:bg-[#252529]">
                        <p className="text-[11px] font-medium text-[#666666] dark:text-[#A1A1AA]">
                          Tap an outfit card to toggle it for {dayLabel}:
                        </p>
                        {groupedOutfitOptions.map(({ group, items }) => (
                          <div key={group} className="space-y-1.5">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#858585]">
                              {group}
                            </p>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {items.map((opt) => {
                                const isSelected = assigned.some(
                                  (e) =>
                                    (opt.backendOutfitId !== undefined &&
                                      e.backendOutfitId === opt.backendOutfitId) ||
                                    e.label.trim().toLowerCase() ===
                                      opt.label.trim().toLowerCase()
                                );
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => handleToggleDayOption(dayLabel, opt)}
                                    className={`flex w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-xl border p-2 text-left transition ${
                                      isSelected
                                        ? 'border-[#8570B5] bg-[#EEE9F6] text-[#252525] dark:bg-[#2E293D] dark:text-[#F5F3EF]'
                                        : 'border-[#DDD5C8] bg-[#F8F6F2] text-[#252525] hover:border-[#8570B5] dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]'
                                    }`}
                                  >
                                    <OutfitThumb
                                      src={opt.imageUrl}
                                      alt={opt.label}
                                      colorHex={opt.colorHex}
                                      sizeClass="h-11 w-11"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-xs font-semibold">
                                        {opt.label}
                                      </p>
                                      <p className="truncate text-[10px] text-[#858585]">
                                        {opt.detail}
                                      </p>
                                    </div>
                                    {isSelected && (
                                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8570B5] text-white">
                                        <Check className="h-3 w-3" />
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {assigned.length === 0 ? (
                      <p className="text-[11px] text-[#858585]">
                        No outfit scheduled yet for {dayLabel}.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {assigned.map((entry) => (
                          <div
                            key={entry.id}
                            className="inline-flex max-w-full min-w-0 items-center gap-2.5 rounded-xl border border-[#DDD5C8] bg-white p-1.5 pr-2.5 text-xs text-[#252525] dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
                          >
                            <OutfitThumb
                              src={resolveAssignedImage(entry)}
                              alt={entry.label}
                              colorHex={entry.colorHex}
                              sizeClass="h-10 w-10"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{entry.label}</p>
                              {entry.detail && (
                                <p className="truncate text-[10px] text-[#858585]">
                                  {entry.detail}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveDayOutfit(dayLabel, entry.id)}
                              aria-label={`Remove ${entry.label}`}
                              className="ml-0.5 shrink-0 rounded-md p-1 text-[#858585] hover:text-rose-600"
                            >
                              &times;
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
          </div>
        </div>
      ) : null}

      {/* Modal: Plan New Capsule Trip */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Plan New Capsule Trip"
        subtitle={`Generates a ${user.subSeason} mix-and-match packing list from your wardrobe.`}
      >
        <form onSubmit={handleCreateTrip} className="space-y-4">
          <Input
            label="Destination"
            placeholder="e.g., Kyoto, Milan, or Coastal Weekend"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="trip-start-date"
                className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]"
              >
                Start Date
              </label>
              <input
                id="trip-start-date"
                type="date"
                required
                min={getLocalTodayIso()}
                value={tripStartDate}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  setTripStartDate(nextStart);
                  setFormError('');
                  if (nextStart && tripEndDate < nextStart) {
                    setTripEndDate(addLocalDaysIso(nextStart, 4));
                  }
                }}
                className="w-full min-w-0 rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="trip-end-date"
                className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]"
              >
                End Date
              </label>
              <input
                id="trip-end-date"
                type="date"
                required
                min={tripStartDate || getLocalTodayIso()}
                value={tripEndDate}
                onChange={(e) => {
                  setTripEndDate(e.target.value);
                  setFormError('');
                }}
                className="w-full min-w-0 rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Expected Climate
              </label>
              <select
                value={climate}
                onChange={(e) => setClimate(e.target.value)}
                className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              >
                {CLIMATE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

          <Input
            label="Capsule Notes (Optional)"
            placeholder="e.g., Two formal dinners + daytime museum walking"
            value={tripNotes}
            onChange={(e) => setTripNotes(e.target.value)}
          />

          {formError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              <Check className="h-4 w-4" />
              Create Trip Capsule
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};