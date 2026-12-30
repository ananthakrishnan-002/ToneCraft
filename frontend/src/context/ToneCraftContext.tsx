import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_MEN_USER,
  DEFAULT_WOMEN_USER,
  INITIAL_CLOSET_ITEMS,
  INITIAL_MENS_RACK,
  INITIAL_OUTFITS,
  INITIAL_TIMELINE,
  INITIAL_TRIPS,
  INITIAL_WOMENS_RACK,
  SEASON_PROFILES,
  STUDIO_IMAGES,
} from '../data/demoData';
import {
  ClosetItem,
  Gender,
  Outfit,
  RackItem,
  Season,
  TimelineItem,
  ToastMessage,
  TripPlan,
  Undertone,
  UserProfile,
} from '../types';
import { apiFetchBlob, apiRequest, getToken, saveToken } from '../utils/api';

export interface TryOnGarment {
  name: string;
  imageUrl: string;
  colorHex?: string;
}

const SERVER_ASSET_PREFIX = 'server:closet/';

function isServerAssetRef(ref?: string | null): ref is string {
  return Boolean(ref && ref.startsWith(SERVER_ASSET_PREFIX));
}

function isServerCutoutRef(ref?: string | null): boolean {
  return Boolean(isServerAssetRef(ref) && ref.includes('__cut.webp'));
}

function buildAssetCacheKey(itemId: string | number, ref: string): string {
  return `${itemId}:${ref}`;
}

function buildColorSwatchDataUrl(hex: string): string {
  const safeHex = /^#[0-9A-Fa-f]{3,8}$/.test(hex) ? hex : '#8570B5';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="100%" height="100%" fill="${safeHex}"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface BackendUser {
  id: number;
  name: string;
  email: string;
  gender: Gender;
  season: Season;
  sub_season: string;
  undertone: Undertone;
  avatar_url?: string | null;
}

interface BackendAuthResponse {
  access_token: string;
  token_type: string;
  user: BackendUser;
}

interface BackendClosetItem {
  id: number;
  name: string;
  category: string;
  color_hex: string;
  occasion: string;
  gender: string;
  local_asset_ref?: string | null;
}

interface BackendOutfit {
  id: number;
  name: string;
  occasion: string;
  item_ids: number[];
  harmony_score: number;
}

interface BackendTrip {
  id: number;
  destination: string;
  dates: string;
  climate: string;
  season: string;
  palette_hexes: string[];
  notes?: string | null;
  day_outfits?: Record<string, unknown[]> | null;
  packing_list: Array<{
    id: number;
    name: string;
    category: string;
    color_hex: string;
    packed: boolean;
  }>;
}

interface BackendTimeline {
  id: number;
  title: string;
  note: string;
  season_tag: string;
  created_at: string;
}

interface ToneCraftContextValue {
  user: UserProfile;
  isAuthenticated: boolean;
  loginUser: (email: string, password: string, gender: Gender) => Promise<void>;
  registerUser: (
    name: string,
    email: string,
    password: string,
    gender: Gender
  ) => Promise<void>;
  enterDemoSession: (email: string, gender: Gender, name?: string) => void;
  logoutUser: () => void;
  switchGender: (gender: Gender) => void;
  updateUserProfile: (updates: Partial<UserProfile>) => void;
  updateUserSeason: (
    season: Season,
    subSeason?: string,
    undertone?: Undertone
  ) => void;

  womensRack: RackItem[];
  mensRack: RackItem[];
  activeRack: RackItem[];
  addRackItem: (item: Omit<RackItem, 'id'>) => void;
  togglePickRackItem: (id: string) => void;
  removeRackItem: (id: string) => void;

  closetItems: ClosetItem[];
  addClosetItem: (
    item: Omit<ClosetItem, 'id' | 'wearCount'>
  ) => Promise<ClosetItem | null>;
  updateClosetItem: (id: string, updates: Partial<ClosetItem>) => void;
  deleteClosetItem: (id: string) => void;

  outfits: Outfit[];
  toggleSaveOutfit: (id: string) => void;
  addOutfit: (outfit: Omit<Outfit, 'id'>) => void;
  activeTryOnGarment: TryOnGarment | null;
  setActiveTryOnGarment: (garment: TryOnGarment | null) => void;

  trips: TripPlan[];
  addTrip: (trip: Omit<TripPlan, 'id'>) => Promise<TripPlan | null>;
  updateTrip: (
    tripId: string,
    updates: Partial<
      Pick<
        TripPlan,
        | 'destination'
        | 'dates'
        | 'startDate'
        | 'endDate'
        | 'climate'
        | 'notes'
        | 'dayOutfits'
      >
    >
  ) => Promise<boolean>;
  deleteTrip: (tripId: string) => Promise<boolean>;
  toggleTripPacked: (tripId: string, itemId: string) => void;
  timeline: TimelineItem[];
  addTimelineEvent: (event: Omit<TimelineItem, 'id' | 'date'>) => void;

  darkMode: boolean;
  toggleDarkMode: () => void;
  toast: ToastMessage | null;
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: () => void;
}

const ToneCraftContext = createContext<ToneCraftContextValue | undefined>(
  undefined
);

function mapBackendUser(
  apiUser: BackendUser,
  overrideGender?: Gender
): UserProfile {
  const activeGender = overrideGender || apiUser.gender || 'women';
  const base = activeGender === 'men' ? DEFAULT_MEN_USER : DEFAULT_WOMEN_USER;
  return {
    ...base,
    id: String(apiUser.id),
    name: apiUser.name,
    email: apiUser.email,
    gender: activeGender,
    season: (apiUser.season as Season) || base.season,
    subSeason: apiUser.sub_season || base.subSeason,
    undertone: (apiUser.undertone as Undertone) || base.undertone,
    avatarUrl: apiUser.avatar_url || base.avatarUrl,
  };
}

export const ToneCraftProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserProfile>(DEFAULT_WOMEN_USER);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);

  const [womensRack, setWomensRack] = useState<RackItem[]>(INITIAL_WOMENS_RACK);
  const [mensRack, setMensRack] = useState<RackItem[]>(INITIAL_MENS_RACK);

  const [closetItems, setClosetItems] =
    useState<ClosetItem[]>(INITIAL_CLOSET_ITEMS);
  const [outfits, setOutfits] = useState<Outfit[]>(INITIAL_OUTFITS);
  const [trips, setTrips] = useState<TripPlan[]>(INITIAL_TRIPS);
  const [timeline, setTimeline] = useState<TimelineItem[]>(INITIAL_TIMELINE);

  const [activeTryOnGarment, setActiveTryOnGarment] =
    useState<TryOnGarment | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // RAM-only cache for authenticated garment blob URLs (never stored in IndexedDB)
    const assetUrlCacheRef = useRef<Map<string, string>>(new Map());

  const clearAssetCache = useCallback(() => {
    for (const url of assetUrlCacheRef.current.values()) {
      URL.revokeObjectURL(url);
    }
    assetUrlCacheRef.current.clear();
  }, []);

  const revokeAssetForItem = useCallback(
    (itemId: string, ref?: string | null) => {
      if (ref) {
        const key = buildAssetCacheKey(itemId, ref);
        const existing = assetUrlCacheRef.current.get(key);
        if (existing) {
          URL.revokeObjectURL(existing);
          assetUrlCacheRef.current.delete(key);
        }
        return;
      }
      const prefix = `${itemId}:`;
      for (const [key, url] of assetUrlCacheRef.current.entries()) {
        if (key.startsWith(prefix)) {
          URL.revokeObjectURL(url);
          assetUrlCacheRef.current.delete(key);
        }
      }
    },
    []
  );

  const fetchServerAssetUrl = useCallback(
    async (
      itemId: number,
      localAssetRef?: string | null
    ): Promise<string | null> => {
      const requestToken = getToken();
      if (!isServerAssetRef(localAssetRef) || !requestToken) return null;

      const cacheKey = buildAssetCacheKey(itemId, localAssetRef);
      const cached = assetUrlCacheRef.current.get(cacheKey);
      if (cached) return cached;

      try {
        const blob = await apiFetchBlob(`/api/closet/assets/${itemId}`);
        // Avoid caching an image if the session logged out or switched mid-request
        if (getToken() !== requestToken) return null;
        const objectUrl = URL.createObjectURL(blob);
        assetUrlCacheRef.current.set(cacheKey, objectUrl);
        return objectUrl;
      } catch {
        return null;
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      clearAssetCache();
    };
  }, [clearAssetCache]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (
    message: string,
    type: ToastMessage['type'] = 'success'
  ) => {
    setToast({ id: `toast-${Date.now()}`, message, type });
  };

  const dismissToast = () => setToast(null);

  const syncStudioFromBackend = useCallback(
    async (profileSeason: Season, profileGender: Gender) => {
      const [apiCloset, apiOutfits, apiTrips, apiTimeline] = await Promise.all([
        apiRequest<BackendClosetItem[]>('/api/closet'),
        apiRequest<BackendOutfit[]>('/api/outfits'),
        apiRequest<BackendTrip[]>('/api/trips'),
        apiRequest<BackendTimeline[]>('/api/timeline'),
      ]);

      const activeCacheKeys = new Set<string>();
      const hydratedCloset: ClosetItem[] = await Promise.all(
        apiCloset.map(async (item) => {
          const ref = item.local_asset_ref ?? null;
          if (isServerAssetRef(ref)) {
            activeCacheKeys.add(buildAssetCacheKey(item.id, ref));
          }
          const serverUrl = await fetchServerAssetUrl(item.id, ref);
          const hasImage = Boolean(serverUrl);
          return {
            id: String(item.id),
            name: item.name,
            category: item.category as ClosetItem['category'],
            colorName: item.color_hex,
            colorHex: item.color_hex,
            season: profileSeason,
            occasion: (item.occasion || 'Casual') as ClosetItem['occasion'],
            gender: (item.gender || profileGender) as ClosetItem['gender'],
            imageUrl: serverUrl || buildColorSwatchDataUrl(item.color_hex),
            wearCount: 1,
            localAssetRef: ref,
            isCutout: hasImage && isServerCutoutRef(ref),
          };
        })
      );

      // Revoke stale object URLs for deleted or replaced items
      for (const [key, url] of assetUrlCacheRef.current.entries()) {
        if (!activeCacheKeys.has(key)) {
          URL.revokeObjectURL(url);
          assetUrlCacheRef.current.delete(key);
        }
      }

      setClosetItems(hydratedCloset);

      const closetNameById = new Map<string, string>(
        hydratedCloset.map((item) => [item.id, item.name])
      );

      setOutfits(
        apiOutfits.map((o) => {
          const rawIds = Array.isArray(o.item_ids) ? o.item_ids : [];
          const strIds = rawIds.map(String);
          return {
            id: String(o.id),
            name: o.name,
            occasion: (o.occasion || 'Casual') as Outfit['occasion'],
            season: profileSeason,
            gender: profileGender,
            itemIds: strIds,
            items: strIds.map(
              (id) => closetNameById.get(id) || `Garment #${id}`
            ),
            paletteHexes: SEASON_PROFILES[profileSeason].recommendedColors
              .slice(0, 3)
              .map((c) => c.hex),
            harmonyScore: o.harmony_score,
            saved: true,
            previewImageUrl:
              profileGender === 'men'
                ? STUDIO_IMAGES.menPortrait
                : STUDIO_IMAGES.womenPortrait,
          };
        })
      );

      setTrips(
        apiTrips.map((t) => {
          const parts = t.dates.split(/\s+to\s+|\s+[\u2013\u2014-]\s+/);
          const startPart = parts[0]?.trim() || t.dates;
          const endPart = parts[1]?.trim() || startPart;
          return {
            id: String(t.id),
            destination: t.destination,
            startDate: startPart,
            endDate: endPart,
            dates: t.dates,
            climate: t.climate,
            season: (t.season as Season) || profileSeason,
            paletteHexes: Array.isArray(t.palette_hexes)
              ? t.palette_hexes
              : [],
            notes: t.notes || undefined,
            dayOutfits:
              t.day_outfits && typeof t.day_outfits === 'object'
                ? (t.day_outfits as Record<string, unknown[]>)
                : {},
            activities: t.notes ? [t.notes] : ['Capsule Travel'],
            items: t.packing_list.map((p) => ({
              id: String(p.id),
              name: p.name,
              category: p.category as ClosetItem['category'],
              colorHex: p.color_hex,
              packed: p.packed,
            })),
          };
        })
      );

      setTimeline(
        apiTimeline.map((log) => ({
          id: String(log.id),
          type: 'analysis',
          title: log.title,
          description: log.note,
          date: log.created_at.slice(0, 10),
          badge: log.season_tag,
          accentHex: '#8570B5',
        }))
      );
    },
    [fetchServerAssetUrl]
  );

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    (async () => {
      try {
        const me = await apiRequest<BackendUser>('/api/auth/me');
        const mapped = mapBackendUser(me);
        setUser(mapped);
        setIsAuthenticated(true);
        await syncStudioFromBackend(mapped.season, mapped.gender);
      } catch {
        saveToken(null);
        clearAssetCache();
      }
    })();
  }, [syncStudioFromBackend, clearAssetCache]);

  const addTimelineEvent = (event: Omit<TimelineItem, 'id' | 'date'>) => {
    const today = new Date().toISOString().slice(0, 10);
    setTimeline((prev) => [
      {
        ...event,
        id: `time-${Date.now()}`,
        date: today,
      },
      ...prev,
    ]);

    if (getToken()) {
      apiRequest('/api/timeline', {
        method: 'POST',
        body: JSON.stringify({
          title: event.title,
          note: event.description,
          season_tag: event.badge || user.season,
        }),
      }).catch(() => {});
    }
  };

  const loginUser = async (email: string, password: string, gender: Gender) => {
    const response = await apiRequest<BackendAuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });

    clearAssetCache();
    saveToken(response.access_token);
    const mapped = mapBackendUser(response.user, gender);
    setUser(mapped);
    setIsAuthenticated(true);

    if (response.user.gender !== gender) {
      apiRequest('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ gender }),
      }).catch(() => {});
    }

    await syncStudioFromBackend(mapped.season, mapped.gender);
    showToast(
      `Welcome back, ${mapped.name} (${
        gender === 'men' ? 'Menswear' : 'Womenswear'
      } Studio)`
    );
  };

  const registerUser = async (
    name: string,
    email: string,
    password: string,
    gender: Gender
  ) => {
    const response = await apiRequest<BackendAuthResponse>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          gender,
        }),
      }
    );

    clearAssetCache();
    saveToken(response.access_token);
    const mapped = mapBackendUser(response.user, gender);
    setUser(mapped);
    setIsAuthenticated(true);
    await syncStudioFromBackend(mapped.season, mapped.gender);
    showToast(`Account created! Welcome to ToneCraft, ${mapped.name}`);
  };

  const enterDemoSession = (email: string, gender: Gender, name?: string) => {
    clearAssetCache();
    saveToken(null);
    const baseProfile =
      gender === 'men' ? DEFAULT_MEN_USER : DEFAULT_WOMEN_USER;
    const formattedName =
      name?.trim() ||
      email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase()) ||
      baseProfile.name;

    setUser({
      ...baseProfile,
      email: email.trim() || baseProfile.email,
      name: formattedName,
      gender,
    });
    setClosetItems(INITIAL_CLOSET_ITEMS);
    setOutfits(INITIAL_OUTFITS);
    setTrips(INITIAL_TRIPS);
    setTimeline(INITIAL_TIMELINE);
    setIsAuthenticated(true);
    showToast(
      `Entered offline demo (${
        gender === 'men' ? 'Menswear' : 'Womenswear'
      } Studio)`,
      'info'
    );
  };

  const logoutUser = () => {
    clearAssetCache();
    saveToken(null);
    setClosetItems([]);
    setOutfits([]);
    setTrips([]);
    setTimeline([]);
    setActiveTryOnGarment(null);
    setIsAuthenticated(false);
    showToast('Signed out of session.', 'info');
  };

  const switchGender = (gender: Gender) => {
    setUser((prev) => {
      const usingDefaultPortrait =
        prev.avatarUrl === STUDIO_IMAGES.womenPortrait ||
        prev.avatarUrl === STUDIO_IMAGES.menPortrait;

      return {
        ...prev,
        gender,
        avatarUrl: usingDefaultPortrait
          ? gender === 'men'
            ? STUDIO_IMAGES.menPortrait
            : STUDIO_IMAGES.womenPortrait
          : prev.avatarUrl,
      };
    });

    if (getToken()) {
      apiRequest('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ gender }),
      }).catch(() => {});
    }

    showToast(
      `Switched to ${gender === 'men' ? "Men's" : "Women's"} styling mode`,
      'info'
    );
  };

  const updateUserProfile = (updates: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...updates }));

    if (getToken()) {
      const payload: Record<string, unknown> = {};
      if (updates.name !== undefined) payload.name = updates.name;
      if (updates.gender !== undefined) payload.gender = updates.gender;
      if (updates.season !== undefined) payload.season = updates.season;
      if (updates.subSeason !== undefined)
        payload.sub_season = updates.subSeason;
      if (updates.undertone !== undefined) payload.undertone = updates.undertone;
      if (updates.avatarUrl !== undefined)
        payload.avatar_url = updates.avatarUrl;

      apiRequest('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }).catch((err) => {
        showToast(
          err instanceof Error
            ? err.message
            : 'Could not save profile changes to the server.',
          'info'
        );
      });
    }

    showToast('Profile preferences updated');
  };

  const updateUserSeason = (
    season: Season,
    subSeason?: string,
    undertone?: Undertone
  ) => {
    const profile = SEASON_PROFILES[season];
    const resolvedSub = subSeason || profile.subSeason;
    const resolvedUndertone = undertone || profile.undertone;

    setUser((prev) => ({
      ...prev,
      season,
      subSeason: resolvedSub,
      undertone: resolvedUndertone,
    }));

    if (getToken()) {
      apiRequest('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          season,
          sub_season: resolvedSub,
          undertone: resolvedUndertone,
        }),
      }).catch(() => {});
    }

    addTimelineEvent({
      type: 'analysis',
      title: `Updated Palette to ${resolvedSub}`,
      description: `Set primary seasonal harmony to ${season} (${resolvedUndertone} undertone).`,
      badge: season,
      accentHex: profile.recommendedColors[2]?.hex || '#8570B5',
    });

    showToast(`Color profile updated to ${resolvedSub}`);
  };

  const activeRack = user.gender === 'men' ? mensRack : womensRack;

  const addRackItem = (item: Omit<RackItem, 'id'>) => {
    if (item.gender === 'men' && item.category === 'Dresses') {
      showToast('Dresses are excluded from My Menswear Rack.', 'info');
      return;
    }

    const newItem: RackItem = {
      ...item,
      id: `rack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };

    if (item.gender === 'men') {
      setMensRack((prev) => [newItem, ...prev]);
    } else {
      setWomensRack((prev) => [newItem, ...prev]);
    }

    showToast(
      `Added "${item.name}" to ${
        item.gender === 'men' ? 'My Menswear Rack' : 'My Outfit Rack'
      }`
    );
  };

  const togglePickRackItem = (id: string) => {
    const updater = (items: RackItem[]) =>
      items.map((item) =>
        item.id === id ? { ...item, picked: !item.picked } : item
      );

    if (user.gender === 'men') {
      setMensRack(updater);
    } else {
      setWomensRack(updater);
    }
  };

  const removeRackItem = (id: string) => {
    const filterFn = (items: RackItem[]) =>
      items.filter((item) => item.id !== id);

    if (user.gender === 'men') {
      setMensRack(filterFn);
    } else {
      setWomensRack(filterFn);
    }
    showToast('Removed item from rack', 'info');
  };

  const addClosetItem = async (
    item: Omit<ClosetItem, 'id' | 'wearCount'>
  ): Promise<ClosetItem | null> => {
    const tempId = `closet-${Date.now()}`;
    const assetRef = item.localAssetRef ?? null;

    const optimisticItem: ClosetItem = {
      ...item,
      id: tempId,
      wearCount: 1,
      localAssetRef: assetRef,
      isCutout: item.isCutout ?? isServerCutoutRef(assetRef),
    };

    setClosetItems((prev) => [optimisticItem, ...prev]);

    let finalItem = optimisticItem;

    if (getToken()) {
      try {
        const saved = await apiRequest<BackendClosetItem>('/api/closet', {
          method: 'POST',
          body: JSON.stringify({
            name: item.name,
            category: item.category,
            color_hex: item.colorHex,
            occasion: item.occasion,
            gender: user.gender,
            local_asset_ref: assetRef,
          }),
        });

        const savedRef = saved.local_asset_ref ?? null;
        const serverUrl = await fetchServerAssetUrl(saved.id, savedRef);

        finalItem = {
          ...optimisticItem,
          id: String(saved.id),
          localAssetRef: savedRef,
          imageUrl: serverUrl || optimisticItem.imageUrl,
          isCutout: Boolean(serverUrl) && isServerCutoutRef(savedRef),
        };

        setClosetItems((prev) =>
          prev.map((c) => (c.id === tempId ? finalItem : c))
        );
      } catch (err) {
        setClosetItems((prev) => prev.filter((c) => c.id !== tempId));
        showToast(
          err instanceof Error
            ? err.message
            : 'Could not save garment to SQLite.',
          'error'
        );
        return null;
      }
    }

    addTimelineEvent({
      type: 'closet',
      title: `Added ${item.name} to Closet`,
      description: `${item.category} in ${item.colorName} (${item.season}).`,
      badge: item.category,
      accentHex: item.colorHex,
    });
    showToast(`Added "${item.name}" to Virtual Closet`);
    return finalItem;
  };

  const updateClosetItem = (id: string, updates: Partial<ClosetItem>) => {
    setClosetItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    showToast('Garment details updated');
  };

  const deleteClosetItem = (id: string) => {
    const removed = closetItems.find((item) => item.id === id);
    setClosetItems((prev) => prev.filter((item) => item.id !== id));

    if (getToken() && /^\d+$/.test(id)) {
      apiRequest(`/api/closet/${id}`, { method: 'DELETE' })
        .then(() => {
          revokeAssetForItem(id, removed?.localAssetRef);
          showToast('Removed garment from Virtual Closet', 'info');
        })
        .catch((err) => {
          if (removed) {
            setClosetItems((prev) =>
              prev.some((c) => c.id === id) ? prev : [removed, ...prev]
            );
          }
          showToast(
            err instanceof Error
              ? err.message
              : 'Could not remove garment from server.',
            'error'
          );
        });
      return;
    }

    revokeAssetForItem(id, removed?.localAssetRef);
    showToast('Removed garment from Virtual Closet', 'info');
  };

  const toggleSaveOutfit = (id: string) => {
    setOutfits((prev) =>
      prev.map((outfit) =>
        outfit.id === id ? { ...outfit, saved: !outfit.saved } : outfit
      )
    );
  };

  const addOutfit = (outfit: Omit<Outfit, 'id'>) => {
    const tempId = `outfit-${Date.now()}`;
    const created: Outfit = {
      ...outfit,
      id: tempId,
    };
    setOutfits((prev) => [created, ...prev]);

    if (getToken()) {
      const numericItemIds = (outfit.itemIds ?? [])
        .filter((itemId) => /^\d+$/.test(itemId))
        .map((itemId) => Number(itemId));

      apiRequest<BackendOutfit>('/api/outfits', {
        method: 'POST',
        body: JSON.stringify({
          name: outfit.name,
          occasion: outfit.occasion,
          item_ids: numericItemIds,
          harmony_score: outfit.harmonyScore,
        }),
      })
        .then((saved) => {
          setOutfits((prev) =>
            prev.map((o) =>
              o.id === tempId
                ? {
                    ...o,
                    id: String(saved.id),
                    itemIds: Array.isArray(saved.item_ids)
                      ? saved.item_ids.map(String)
                      : o.itemIds,
                  }
                : o
            )
          );
        })
        .catch(() => {});
    }

    addTimelineEvent({
      type: 'outfit',
      title: `Created "${outfit.name}" Look`,
      description: `${outfit.items.length} garments · ${outfit.harmonyScore}% seasonal harmony.`,
      badge: `${outfit.harmonyScore}% Match`,
      accentHex: outfit.paletteHexes[0] || '#8570B5',
    });
    showToast(`Saved "${outfit.name}" to your lookbook`);
  };

  const addTrip = async (
    trip: Omit<TripPlan, 'id'>
  ): Promise<TripPlan | null> => {
    const safeItems = Array.isArray(trip.items) ? trip.items : [];
    const safeActivities =
      Array.isArray(trip.activities) && trip.activities.length > 0
        ? trip.activities
        : [trip.notes || 'Capsule Travel'];
    const formattedDates = trip.dates || `${trip.startDate} to ${trip.endDate}`;

    if (getToken()) {
      try {
        const saved = await apiRequest<BackendTrip>('/api/trips', {
          method: 'POST',
          body: JSON.stringify({
            destination: trip.destination,
            dates: formattedDates,
            climate: trip.climate,
            season: trip.season || user.season,
            palette_hexes:
              trip.paletteHexes && trip.paletteHexes.length > 0
                ? trip.paletteHexes
                : safeItems.slice(0, 4).map((i) => i.colorHex),
            notes: trip.notes ?? safeActivities.join(', '),
            day_outfits: trip.dayOutfits || {},
            packing_list: safeItems.map((i) => ({
              name: i.name,
              category: i.category,
              color_hex: i.colorHex,
              packed: i.packed,
            })),
          }),
        });

        const mapped: TripPlan = {
          id: String(saved.id),
          destination: saved.destination,
          startDate: trip.startDate,
          endDate: trip.endDate,
          dates: saved.dates,
          climate: saved.climate,
          season: (saved.season as Season) || user.season,
          paletteHexes: Array.isArray(saved.palette_hexes)
            ? saved.palette_hexes
            : [],
          notes: saved.notes || undefined,
          dayOutfits:
            saved.day_outfits && typeof saved.day_outfits === 'object'
              ? (saved.day_outfits as Record<string, unknown[]>)
              : {},
          activities: saved.notes ? [saved.notes] : safeActivities,
          items: saved.packing_list.map((p) => ({
            id: String(p.id),
            name: p.name,
            category: p.category as ClosetItem['category'],
            colorHex: p.color_hex,
            packed: p.packed,
          })),
        };

        setTrips((prev) => [mapped, ...prev]);
        addTimelineEvent({
          type: 'trip',
          title: `Planned Capsule for ${mapped.destination}`,
          description: `${mapped.items.length} coordinated pieces packed for ${mapped.climate}.`,
          badge: 'Trip Plan',
          accentHex: '#8570B5',
        });
        showToast(`Saved trip plan for ${mapped.destination}`);
        return mapped;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Failed to save trip to database.';
        showToast(message, 'error');
        return null;
      }
    }

    const created: TripPlan = {
      ...trip,
      dates: formattedDates,
      items: safeItems,
      activities: safeActivities,
      id: `trip-${Date.now()}`,
    };
    setTrips((prev) => [created, ...prev]);
    addTimelineEvent({
      type: 'trip',
      title: `Planned Capsule for ${trip.destination}`,
      description: `${safeItems.length} coordinated pieces packed for ${trip.climate}.`,
      badge: 'Trip Plan',
      accentHex: '#8570B5',
    });
    showToast(
      `Created trip plan for ${trip.destination} (demo mode — sign in to save permanently)`,
      'info'
    );
    return created;
  };

  const updateTrip = async (
    tripId: string,
    updates: Partial<
      Pick<
        TripPlan,
        | 'destination'
        | 'dates'
        | 'startDate'
        | 'endDate'
        | 'climate'
        | 'notes'
        | 'dayOutfits'
      >
    >
  ): Promise<boolean> => {
    let previousTrip: TripPlan | undefined;
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        previousTrip = t;
        return { ...t, ...updates };
      })
    );

    const token = getToken();
    const isBackendId = /^\d+$/.test(tripId);

    if (token && isBackendId) {
      const payload: Record<string, unknown> = {};
      if (updates.destination !== undefined)
        payload.destination = updates.destination;
      if (updates.dates !== undefined) payload.dates = updates.dates;
      if (updates.climate !== undefined) payload.climate = updates.climate;
      if (updates.notes !== undefined) payload.notes = updates.notes;
      if (updates.dayOutfits !== undefined)
        payload.day_outfits = updates.dayOutfits;

      try {
        await apiRequest(`/api/trips/${tripId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } catch (err) {
        if (previousTrip) {
          setTrips((prev) =>
            prev.map((t) => (t.id === tripId ? previousTrip! : t))
          );
        }
        const message =
          err instanceof Error ? err.message : 'Failed to save trip update.';
        showToast(message, 'error');
        return false;
      }
    }

    return true;
  };

  const deleteTrip = async (tripId: string): Promise<boolean> => {
    const token = getToken();
    const isBackendId = /^\d+$/.test(tripId);

    if (token && isBackendId) {
      try {
        await apiRequest(`/api/trips/${tripId}`, {
          method: 'DELETE',
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to delete trip.';
        showToast(message, 'error');
        return false;
      }
    }

    try {
      localStorage.removeItem(`tonecraft_trip_dates_${tripId}`);
      localStorage.removeItem(`tonecraft_trip_days_${tripId}`);
    } catch {}

    setTrips((prev) => prev.filter((t) => t.id !== tripId));
    showToast('Trip permanently deleted.', 'info');
    return true;
  };

  const toggleTripPacked = (tripId: string, itemId: string) => {
    setTrips((prev) =>
      prev.map((trip) =>
        trip.id === tripId
          ? {
              ...trip,
              items: trip.items.map((item) =>
                item.id === itemId ? { ...item, packed: !item.packed } : item
              ),
            }
          : trip
      )
    );

    if (getToken() && /^\d+$/.test(itemId)) {
      apiRequest(`/api/trips/items/${itemId}/toggle`, {
        method: 'PATCH',
      }).catch(() => {});
    }
  };

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  return (
    <ToneCraftContext.Provider
      value={{
        user,
        isAuthenticated,
        loginUser,
        registerUser,
        enterDemoSession,
        logoutUser,
        switchGender,
        updateUserProfile,
        updateUserSeason,
        womensRack,
        mensRack,
        activeRack,
        addRackItem,
        togglePickRackItem,
        removeRackItem,
        closetItems,
        addClosetItem,
        updateClosetItem,
        deleteClosetItem,
        outfits,
        toggleSaveOutfit,
        addOutfit,
        activeTryOnGarment,
        setActiveTryOnGarment,
        trips,
        addTrip,
        updateTrip,
        deleteTrip,
        toggleTripPacked,
        timeline,
        addTimelineEvent,
        darkMode,
        toggleDarkMode,
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </ToneCraftContext.Provider>
  );
};

export function useToneCraft(): ToneCraftContextValue {
  const context = useContext(ToneCraftContext);
  if (!context) {
    throw new Error('useToneCraft must be used within a ToneCraftProvider');
  }
  return context;
}
