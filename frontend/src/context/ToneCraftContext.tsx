import React, { createContext, useContext, useEffect, useState } from 'react';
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
import { apiRequest, getToken, saveToken } from '../utils/api';

export interface TryOnGarment {
  name: string;
  imageUrl: string;
  colorHex?: string;
}

const DB_NAME = 'tonecraft_local_media_vault';
const STORE_NAME = 'garment_blobs';

function openLocalVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveLocalAssetBlob(refId: string, imageUrl: string): Promise<void> {
  if (!imageUrl.startsWith('blob:') && !imageUrl.startsWith('data:')) return;
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    const db = await openLocalVault();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, refId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage errors if browser restricts IndexedDB
  }
}

async function loadLocalAssetUrl(refId?: string | null): Promise<string | null> {
  if (!refId) return null;
  try {
    const db = await openLocalVault();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(refId);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    return blob ? URL.createObjectURL(blob) : null;
  } catch {
    return null;
  }
}

async function deleteLocalAssetBlob(refId?: string): Promise<void> {
  if (!refId) return;
  try {
    const db = await openLocalVault();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(refId);
  } catch {
    // Ignore cleanup errors
  }
}

function buildColorSwatchDataUrl(hex: string): string {
  const safeHex = hex.startsWith('#') ? hex : '#8570B5';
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
  addClosetItem: (item: Omit<ClosetItem, 'id' | 'wearCount'>) => void;
  updateClosetItem: (id: string, updates: Partial<ClosetItem>) => void;
  deleteClosetItem: (id: string) => void;

  outfits: Outfit[];
  toggleSaveOutfit: (id: string) => void;
  addOutfit: (outfit: Omit<Outfit, 'id'>) => void;
  activeTryOnGarment: TryOnGarment | null;
  setActiveTryOnGarment: (garment: TryOnGarment | null) => void;

  trips: TripPlan[];
  addTrip: (trip: Omit<TripPlan, 'id'>) => void;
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

function mapBackendUser(apiUser: BackendUser, overrideGender?: Gender): UserProfile {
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

  const syncStudioFromBackend = async (profileSeason: Season, profileGender: Gender) => {
    const [apiCloset, apiOutfits, apiTrips, apiTimeline] = await Promise.all([
      apiRequest<BackendClosetItem[]>('/api/closet'),
      apiRequest<BackendOutfit[]>('/api/outfits'),
      apiRequest<BackendTrip[]>('/api/trips'),
      apiRequest<BackendTimeline[]>('/api/timeline'),
    ]);

    if (apiCloset.length > 0) {
      const hydratedCloset: ClosetItem[] = await Promise.all(
        apiCloset.map(async (item) => {
          const localUrl = await loadLocalAssetUrl(item.local_asset_ref);
          return {
            id: String(item.id),
            name: item.name,
            category: item.category as ClosetItem['category'],
            colorName: item.color_hex,
            colorHex: item.color_hex,
            season: profileSeason,
            occasion: (item.occasion || 'Casual') as ClosetItem['occasion'],
            gender: (item.gender || profileGender) as ClosetItem['gender'],
            imageUrl: localUrl || buildColorSwatchDataUrl(item.color_hex),
            wearCount: 1,
          };
        })
      );
      setClosetItems(hydratedCloset);
    }

    if (apiOutfits.length > 0) {
      setOutfits(
        apiOutfits.map((o) => ({
          id: String(o.id),
          name: o.name,
          occasion: (o.occasion || 'Casual') as Outfit['occasion'],
          season: profileSeason,
          gender: profileGender,
          items: o.item_ids.map((id) => `Garment #${id}`),
          paletteHexes: SEASON_PROFILES[profileSeason].recommendedColors
            .slice(0, 3)
            .map((c) => c.hex),
          harmonyScore: o.harmony_score,
          saved: true,
          previewImageUrl:
            profileGender === 'men'
              ? STUDIO_IMAGES.menPortrait
              : STUDIO_IMAGES.womenPortrait,
        }))
      );
    }

    if (apiTrips.length > 0) {
      setTrips(
        apiTrips.map((t) => {
          const [startPart, endPart] = t.dates.split(' to ');
          return {
            id: String(t.id),
            destination: t.destination,
            startDate: startPart || t.dates,
            endDate: endPart || startPart || t.dates,
            climate: t.climate,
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
    }

    if (apiTimeline.length > 0) {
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
    }
  };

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
      }
    })();
  }, []);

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
      `Welcome back, ${mapped.name} (${gender === 'men' ? 'Menswear' : 'Womenswear'} Studio)`
    );
  };

  const registerUser = async (
    name: string,
    email: string,
    password: string,
    gender: Gender
  ) => {
    const response = await apiRequest<BackendAuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        password,
        gender,
      }),
    });

    saveToken(response.access_token);
    const mapped = mapBackendUser(response.user, gender);
    setUser(mapped);
    setIsAuthenticated(true);
    showToast(`Account created! Welcome to ToneCraft, ${mapped.name}`);
  };

  const enterDemoSession = (email: string, gender: Gender, name?: string) => {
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
    setIsAuthenticated(true);
    showToast(`Entered offline demo (${gender === 'men' ? 'Menswear' : 'Womenswear'} Studio)`, 'info');
  };

  const logoutUser = () => {
    saveToken(null);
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
      apiRequest('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: updates.name,
          gender: updates.gender,
          season: updates.season,
          sub_season: updates.subSeason,
          undertone: updates.undertone,
        }),
      }).catch(() => {});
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

  const addClosetItem = (item: Omit<ClosetItem, 'id' | 'wearCount'>) => {
    const localRef = `local-garment-${Date.now()}`;
    const tempId = `closet-${Date.now()}`;

    const newItem: ClosetItem = {
      ...item,
      id: tempId,
      wearCount: 1,
    };

    setClosetItems((prev) => [newItem, ...prev]);
    saveLocalAssetBlob(localRef, item.imageUrl);

    if (getToken()) {
      apiRequest<BackendClosetItem>('/api/closet', {
        method: 'POST',
        body: JSON.stringify({
          name: item.name,
          category: item.category,
          color_hex: item.colorHex,
          occasion: item.occasion,
          gender: user.gender,
          local_asset_ref: localRef,
        }),
      })
        .then((saved) => {
          setClosetItems((prev) =>
            prev.map((c) => (c.id === tempId ? { ...c, id: String(saved.id) } : c))
          );
        })
        .catch(() => {});
    }

    addTimelineEvent({
      type: 'closet',
      title: `Added ${item.name} to Closet`,
      description: `${item.category} in ${item.colorName} (${item.season}).`,
      badge: item.category,
      accentHex: item.colorHex,
    });
    showToast(`Added "${item.name}" to Virtual Closet`);
  };

  const updateClosetItem = (id: string, updates: Partial<ClosetItem>) => {
    setClosetItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    showToast('Garment details updated');
  };

  const deleteClosetItem = (id: string) => {
    setClosetItems((prev) => prev.filter((item) => item.id !== id));
    deleteLocalAssetBlob(`local-garment-${id}`);

    if (getToken() && /^\d+$/.test(id)) {
      apiRequest(`/api/closet/${id}`, { method: 'DELETE' }).catch(() => {});
    }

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
      apiRequest<BackendOutfit>('/api/outfits', {
        method: 'POST',
        body: JSON.stringify({
          name: outfit.name,
          occasion: outfit.occasion,
          item_ids: [],
          harmony_score: outfit.harmonyScore,
        }),
      })
        .then((saved) => {
          setOutfits((prev) =>
            prev.map((o) => (o.id === tempId ? { ...o, id: String(saved.id) } : o))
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

  const addTrip = (trip: Omit<TripPlan, 'id'>) => {
    const tempId = `trip-${Date.now()}`;
    const created: TripPlan = {
      ...trip,
      id: tempId,
    };
    setTrips((prev) => [created, ...prev]);

    if (getToken()) {
      apiRequest<BackendTrip>('/api/trips', {
        method: 'POST',
        body: JSON.stringify({
          destination: trip.destination,
          dates: `${trip.startDate} to ${trip.endDate}`,
          climate: trip.climate,
          season: user.season,
          palette_hexes: trip.items.slice(0, 4).map((i) => i.colorHex),
          notes: trip.activities.join(', '),
          packing_list: trip.items.map((i) => ({
            name: i.name,
            category: i.category,
            color_hex: i.colorHex,
            packed: i.packed,
          })),
        }),
      })
        .then((saved) => {
          setTrips((prev) =>
            prev.map((t) =>
              t.id === tempId
                ? {
                    ...t,
                    id: String(saved.id),
                    items: saved.packing_list.map((p) => ({
                      id: String(p.id),
                      name: p.name,
                      category: p.category as ClosetItem['category'],
                      colorHex: p.color_hex,
                      packed: p.packed,
                    })),
                  }
                : t
            )
          );
        })
        .catch(() => {});
    }

    addTimelineEvent({
      type: 'trip',
      title: `Planned Capsule for ${trip.destination}`,
      description: `${trip.items.length} coordinated pieces packed for ${trip.climate}.`,
      badge: 'Trip Plan',
      accentHex: '#8570B5',
    });
    showToast(`Created trip plan for ${trip.destination}`);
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

