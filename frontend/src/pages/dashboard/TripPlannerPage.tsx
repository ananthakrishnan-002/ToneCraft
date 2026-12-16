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
  name: string;
  occasion?: string;
}

function parseTripDayLabels(datesStr: string, extraDays = 0): string[] {
  const labels: string[] = [];
  const monthMap: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };

  // Match patterns like "Oct 14 - Oct 19, 2026" or "Nov 4 - 9, 2026"
  const rangeMatch = datesStr.match(
    /([A-Za-z]{3,9})\s+(\d{1,2})\s*[^A-Za-z0-9\s]+\s*(?:([A-Za-z]{3,9})\s+)?(\d{1,2})(?:,\s*(\d{4}))?/
  );
  if (rangeMatch) {
    const startMon = monthMap[rangeMatch[1].slice(0, 3).toLowerCase()];
    const startDay = parseInt(rangeMatch[2], 10);
    const endMon = rangeMatch[3]
      ? monthMap[rangeMatch[3].slice(0, 3).toLowerCase()]
      : startMon;
    const endDay = parseInt(rangeMatch[4], 10);
    const year = rangeMatch[5] ? parseInt(rangeMatch[5], 10) : 2026;

    if (startMon !== undefined && endMon !== undefined) {
      const start = new Date(year, startMon, startDay);
      const end = new Date(year, endMon, endDay);
      if (end < start) end.setFullYear(year + 1);
      const diff = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
      const total = Math.min(Math.max(diff, 1), 30) + extraDays;
      for (let i = 0; i < total; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const datePart = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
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

export const TripPlannerPage: React.FC = () => {
  const ctx = useToneCraft();
  const { user, trips, closetItems, activeRack, showToast } = ctx;
  const isMen = user.gender === 'men';
  const seasonProfile = SEASON_PROFILES[user.season];

  // Normalize context trips into interactive state safely
  const [tripList, setTripList] = useState<LocalTripPlan[]>(() =>
    trips.map((t) => {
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
          ? `${raw.startDate} – ${raw.endDate}`
          : 'Upcoming Trip';

      const resolvedPalette = Array.isArray(raw.paletteHexes)
        ? (raw.paletteHexes as string[])
        : Array.isArray(raw.colors)
        ? (raw.colors as string[])
        : seasonProfile.recommendedColors.slice(0, 4).map((s) => s.hex);

      return {
        id: t.id,
        destination: t.destination,
        dates: resolvedDates,
        climate: t.climate,
        season: (raw.season as Season) || user.season,
        paletteHexes: resolvedPalette,
        dayOutfits: (() => {
          try {
            const cached = localStorage.getItem(`tonecraft_trip_days_${t.id}`);
            if (cached) return JSON.parse(cached) as Record<string, DayOutfitEntry[]>;
          } catch {}
          return {};
        })(),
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
    })
  );

  const [selectedTripId, setSelectedTripId] = useState<string>(
    tripList[0]?.id || ''
  );

  // Add new packing item input state
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] =
    useState<ClothingCategory>('Tops');

  // Day-by-Day Outfit Planner state
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfitOption[]>([]);
  const [daySelection, setDaySelection] = useState<Record<string, string>>({});
  const [customDayLook, setCustomDayLook] = useState<Record<string, string>>({});

  useEffect(() => {
    const contextOutfits = Array.isArray((ctx as unknown as Record<string, unknown>).savedOutfits)
      ? ((ctx as unknown as { savedOutfits: SavedOutfitOption[] }).savedOutfits)
      : [];
    if (contextOutfits.length > 0) {
      setSavedOutfits(contextOutfits);
    }

    const token = localStorage.getItem("token") || localStorage.getItem("access_token");
    if (!token) return;

    fetch("http://127.0.0.1:8000/api/outfits", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((rows: SavedOutfitOption[]) => {
        if (Array.isArray(rows) && rows.length > 0) {
          setSavedOutfits(rows);
        }
      })
      .catch(() => {});
  }, [ctx]);

  // Plan New Trip modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [destination, setDestination] = useState('');
  const [dates, setDates] = useState('Oct 14 – Oct 19, 2026');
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
    try {
      localStorage.setItem(`tonecraft_trip_days_${tripId}`, JSON.stringify(updatedMap));
    } catch {}

    const numericId = Number(tripId);
    const token = localStorage.getItem("token") || localStorage.getItem("access_token");
    if (!Number.isNaN(numericId) && numericId > 0 && token) {
      const backendPayload: Record<string, number[]> = {};
      Object.entries(updatedMap).forEach(([day, entries]) => {
        backendPayload[day] = entries
          .map((e) => e.backendOutfitId)
          .filter((id): id is number => typeof id === "number");
      });
      fetch(`http://127.0.0.1:8000/api/trips/${numericId}/day-outfits`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ day_outfits: backendPayload }),
      }).catch(() => {});
    }
  };

  const handleAssignDayOutfit = (dayLabel: string) => {
    if (!activeTrip) return;

    const customText = (customDayLook[dayLabel] || "").trim();
    const chosenValue = daySelection[dayLabel] || "";
    const defaultHex = activeTrip.paletteHexes[0] || seasonProfile.recommendedColors[0]?.hex || "#8570B5";

    let newEntry: DayOutfitEntry | null = null;

    if (customText) {
      newEntry = {
        id: `day-look-${Date.now()}`,
        label: customText,
        detail: "Custom Day Look",
        colorHex: defaultHex,
      };
    } else if (chosenValue.startsWith("outfit:")) {
      const idNum = Number(chosenValue.replace("outfit:", ""));
      const found = savedOutfits.find((o) => o.id === idNum);
      if (found) {
        newEntry = {
          id: `day-outfit-${found.id}-${Date.now()}`,
          label: found.name,
          detail: found.occasion || "Saved Outfit",
          colorHex: defaultHex,
          backendOutfitId: found.id,
        };
      }
    } else if (chosenValue.startsWith("pack:")) {
      const packId = chosenValue.replace("pack:", "");
      const foundItem = visiblePackingList.find((p) => p.id === packId);
      if (foundItem) {
        newEntry = {
          id: `day-pack-${foundItem.id}-${Date.now()}`,
          label: foundItem.name,
          detail: foundItem.category,
          colorHex: foundItem.colorHex,
        };
      }
    } else if (savedOutfits.length > 0) {
      const first = savedOutfits[0];
      newEntry = {
        id: `day-outfit-${first.id}-${Date.now()}`,
        label: first.name,
        detail: first.occasion || "Saved Outfit",
        colorHex: defaultHex,
        backendOutfitId: first.id,
      };
    } else if (visiblePackingList.length > 0) {
      const firstItem = visiblePackingList[0];
      newEntry = {
        id: `day-pack-${firstItem.id}-${Date.now()}`,
        label: firstItem.name,
        detail: firstItem.category,
        colorHex: firstItem.colorHex,
      };
    }

    if (!newEntry) {
      showToast("Select a saved outfit, packed piece, or type a look name first.", "info");
      return;
    }

    const existing = activeTrip.dayOutfits[dayLabel] || [];
    const updatedMap = {
      ...activeTrip.dayOutfits,
      [dayLabel]: [...existing, newEntry],
    };

    setTripList((prev) =>
      prev.map((t) => (t.id === activeTrip.id ? { ...t, dayOutfits: updatedMap } : t))
    );
    setCustomDayLook((prev) => ({ ...prev, [dayLabel]: "" }));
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

  // Create a new trip with a seasonal 5-4-3-2-1 capsule starter list
  const handleCreateTrip = (event: React.FormEvent) => {
    event.preventDefault();
    if (!destination.trim()) {
      setFormError('Please enter a destination city or region.');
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

    const newTrip: LocalTripPlan = {
      id: `trip-${Date.now()}`,
      destination: destination.trim(),
      dates: dates.trim() || 'Upcoming 5-Day Trip',
      climate,
      season: user.season,
      paletteHexes: swatches.slice(0, 4).map((s) => s.hex),
      packingList: starterPieces,
      dayOutfits: {},
      extraDays: 0,
      notes:
        tripNotes.trim() ||
        `Built around ${user.subSeason} neutrals and one accent layer for effortless mix-and-match outfits.`,
    };

    setTripList((prev) => [newTrip, ...prev]);
    setSelectedTripId(newTrip.id);

    const contextAny = ctx as unknown as {
      addTrip?: (trip: Record<string, unknown>) => void;
    };
    contextAny.addTrip?.({
      destination: newTrip.destination,
      dates: newTrip.dates,
      climate: newTrip.climate,
      season: newTrip.season,
      paletteHexes: newTrip.paletteHexes,
      packingList: newTrip.packingList,
      notes: newTrip.notes,
    });

    setDestination('');
    setTripNotes('');
    setFormError('');
    setCreateModalOpen(false);
    showToast(`Created capsule plan for ${newTrip.destination}`);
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
          <div className="space-y-6 lg:col-span-5">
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
          <div className="space-y-6 lg:col-span-7">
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
                className="flex-1 rounded-xl border border-[#DDD5C8] bg-white px-3 py-2 text-xs text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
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
              {parseTripDayLabels(activeTrip.dates, activeTrip.extraDays).map((dayLabel) => {
                const assigned = activeTrip.dayOutfits[dayLabel] || [];
                return (
                  <div
                    key={dayLabel}
                    className="space-y-2.5 rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] p-3.5 dark:border-[#323238] dark:bg-[#1E1E22]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#8570B5]">
                        {dayLabel}
                      </span>
                      <Badge variant="beige">
                        {assigned.length} {assigned.length === 1 ? "Look" : "Looks"}
                      </Badge>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        aria-label={`Select outfit for ${dayLabel}`}
                        value={daySelection[dayLabel] || ""}
                        onChange={(e) =>
                          setDaySelection((prev) => ({
                            ...prev,
                            [dayLabel]: e.target.value,
                          }))
                        }
                        className="flex-1 rounded-xl border border-[#DDD5C8] bg-white px-3 py-2 text-xs text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
                      >
                        <option value="">Choose saved outfit or packed piece...</option>
                        {savedOutfits.length > 0 && (
                          <optgroup label="Saved Outfits">
                            {savedOutfits.map((outfit) => (
                              <option key={`outfit-${outfit.id}`} value={`outfit:${outfit.id}`}>
                                {outfit.name} {outfit.occasion ? `(${outfit.occasion})` : ""}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {visiblePackingList.length > 0 && (
                          <optgroup label="Trip Packing Items">
                            {visiblePackingList.map((item) => (
                              <option key={`pack-${item.id}`} value={`pack:${item.id}`}>
                                {item.name} ({item.category})
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>

                      <input
                        type="text"
                        value={customDayLook[dayLabel] || ""}
                        onChange={(e) =>
                          setCustomDayLook((prev) => ({
                            ...prev,
                            [dayLabel]: e.target.value,
                          }))
                        }
                        placeholder="Or type custom outfit..."
                        className="flex-1 rounded-xl border border-[#DDD5C8] bg-white px-3 py-2 text-xs text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
                      />

                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => handleAssignDayOutfit(dayLabel)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Assign
                      </Button>
                    </div>

                    {assigned.length === 0 ? (
                      <p className="text-[11px] text-[#858585]">
                        No outfit scheduled yet for {dayLabel}.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {assigned.map((entry) => (
                          <span
                            key={entry.id}
                            className="inline-flex items-center gap-2 rounded-full border border-[#DDD5C8] bg-white px-3 py-1 text-xs font-medium text-[#252525] dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-black/15"
                              style={{ backgroundColor: entry.colorHex }}
                            />
                            <span>{entry.label}</span>
                            {entry.detail && (
                              <span className="text-[10px] text-[#858585]">
                                · {entry.detail}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveDayOutfit(dayLabel, entry.id)}
                              aria-label={`Remove ${entry.label}`}
                              className="ml-0.5 text-[#858585] hover:text-rose-600"
                            >
                              ×
                            </button>
                          </span>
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
            <Input
              label="Travel Dates"
              placeholder="e.g., Nov 4 – Nov 9, 2026"
              value={dates}
              onChange={(e) => setDates(e.target.value)}
            />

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