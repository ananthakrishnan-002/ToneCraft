export type Gender = 'women' | 'men';

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';

export type Undertone = 'Warm' | 'Cool' | 'Neutral';

export type ClothingCategory =
  | 'Tops'
  | 'Bottoms'
  | 'Outerwear'
  | 'Dresses'
  | 'Shoes'
  | 'Accessories';

export type OutfitOccasion = 'All' | 'Casual' | 'Office' | 'Party' | 'Travel';

export type GenderPageKey =
  | 'women-daily-edit'
  | 'women-occasion-edit'
  | 'men-daily-edit'
  | 'men-formal-edit';

// Single color chip used in seasonal palettes and swatch pickers
export interface ColorSwatch {
  name: string;
  hex: string;
  role?: string;
  avoid?: boolean;
}

// Complete seasonal guide shown in Color Analysis & Self-Analysis
export interface SeasonProfile {
  season: Season;
  subSeason: string;
  undertone: Undertone;
  contrast: 'Low' | 'Medium' | 'High';
  description: string;
  recommendedColors: ColorSwatch[];
  avoidColors: ColorSwatch[];
  metals: string[];
  stylingTips: string[];
}

// Garment stored in the user's Virtual Closet
export interface ClosetItem {
  id: string;
  name: string;
  category: ClothingCategory;
  colorName: string;
  colorHex: string;
  season: Season;
  occasion: Exclude<OutfitOccasion, 'All'>;
  imageUrl: string;
  gender: Gender | 'unisex';
  wearCount: number;
  notes?: string;
  localAssetRef?: string | null;
  isCutout?: boolean;
}

// Item placed on "My Outfit Rack" or "My Menswear Rack" for quick picking & try-on
export interface RackItem {
  id: string;
  name: string;
  category: ClothingCategory;
  colorName: string;
  colorHex: string;
  imageUrl: string;
  gender: Gender;
  picked: boolean;
  source: 'closet' | 'uploaded' | 'curated';
  notes?: string;
}

// Curated look card rendered across the 2 Women's pages and 2 Men's pages
export interface GenderSuggestion {
  id: string;
  title: string;
  subtitle: string;
  pageKey: GenderPageKey;
  gender: Gender;
  category: ClothingCategory;
  colorName: string;
  colorHex: string;
  season: Season;
  occasion: Exclude<OutfitOccasion, 'All'>;
  imageUrl: string;
  stylingNote: string;
  matchScore: number;
}

// Multi-piece outfit combination in Outfit Generator & Overview
export interface Outfit {
  id: string;
  name: string;
  occasion: Exclude<OutfitOccasion, 'All'>;
  season: Season;
  gender: Gender | 'unisex';
  items: string[];
  itemIds?: string[];
  paletteHexes: string[];
  harmonyScore: number;
  saved: boolean;
  previewImageUrl: string;
  note?: string;
}

// Packing checklist item inside a TripPlan
export interface TripPackingItem {
  id: string;
  name: string;
  category: ClothingCategory;
  colorHex: string;
  packed: boolean;
}

// Trip capsule plan in Trip Planner
export interface TripPlan {
  id: string;
  destination: string;
  startDate: string;
  endDate: string;
  dates?: string;
  climate: string;
  season?: Season;
  paletteHexes?: string[];
  notes?: string;
  dayOutfits?: Record<string, unknown[]>;
  activities: string[];
  items: TripPackingItem[];
}

// Activity log entry in Style Timeline & Overview
export interface TimelineItem {
  id: string;
  type: 'analysis' | 'outfit' | 'closet' | 'trip';
  title: string;
  description: string;
  date: string;
  badge?: string;
  accentHex?: string;
}

// Logged-in user profile and color identity
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  gender: Gender;
  season: Season;
  subSeason: string;
  undertone: Undertone;
  skinDepth: number; // 1 (Fair) to 6 (Deep)
  avatarUrl: string;
  styleArchetypes: string[];
}

// Lightweight toast feedback banner stored in ToneCraftContext
export interface ToastMessage {
  id: string;
  message: string;
  type?: 'success' | 'info' | 'error';
}
