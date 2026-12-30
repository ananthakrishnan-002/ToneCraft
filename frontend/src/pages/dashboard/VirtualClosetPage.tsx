import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  Eye,
  LayoutGrid,
  Pipette,
  Plus,
  RefreshCw,
  Search,
  Shirt,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ImageUploadBox } from '../../components/ImageUploadBox';
import { OutfitRack } from '../../components/OutfitRack';
import { RackView } from '../../components/RackView';
import {
  ExtractedColorCluster,
  GarmentColorExtractionResponse,
  GarmentColorScoreResponse,
  getVerdictBadgeClasses,
  ScoredClosetItem,
  WardrobeGapAnalysisResponse,
  WardrobeGapPanel,
} from '../../components/WardrobeGapPanel';
import { Badge, Button, Card, Input, Modal } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import {
  ClosetItem,
  ClothingCategory,
  OutfitOccasion,
  Season,
} from '../../types';
import { API_BASE_URL, apiRequest, apiUpload, getToken } from '../../utils/api';

const ALL_CATEGORIES: ClothingCategory[] = [
  'Tops',
  'Bottoms',
  'Outerwear',
  'Dresses',
  'Shoes',
  'Accessories',
];

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
const OCCASIONS: Exclude<OutfitOccasion, 'All'>[] = [
  'Casual',
  'Office',
  'Party',
  'Travel',
];

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

interface CutoutUploadResponse {
  local_asset_ref: string;
  is_cutout: boolean;
  warning?: string | null;
  media_type: string;
}

function normalizeHexForInput(raw: string): string {
  const clean = (raw || '').trim().replace('#', '');
  if (/^[0-9A-Fa-f]{6}$/.test(clean)) return `#${clean.toUpperCase()}`;
  if (/^[0-9A-Fa-f]{3}$/.test(clean)) {
    return `#${clean
      .split('')
      .map((ch) => ch + ch)
      .join('')
      .toUpperCase()}`;
  }
  return '#B98E62';
}

async function imageUrlToUploadFile(src: string): Promise<File> {
  const res = await fetch(src);
  if (!res.ok) {
    throw new Error('Could not read the selected garment photo.');
  }
  const blob = await res.blob();

  if (ALLOWED_IMAGE_TYPES.has(blob.type)) {
    const ext = blob.type.includes('png')
      ? 'png'
      : blob.type.includes('webp')
      ? 'webp'
      : 'jpg';
    return new File([blob], `garment.${ext}`, { type: blob.type });
  }

  // Fallback: re-encode unusual formats (e.g., AVIF/empty MIME) to JPEG via canvas
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode garment image.'));
      el.src = objectUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context is unavailable.');
    ctx.drawImage(img, 0, 0);

    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Image encoding failed.'))),
        'image/jpeg',
        0.92
      );
    });
    return new File([jpegBlob], 'garment.jpg', { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const VirtualClosetPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    closetItems,
    outfits,
    addClosetItem,
    updateClosetItem,
    deleteClosetItem,
    addRackItem,
    setActiveTryOnGarment,
    showToast,
  } = useToneCraft();

  const isMen = user.gender === 'men';
  const token = getToken();
  const hasToken = Boolean(token);

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | ClothingCategory
  >('All');
  const [selectedColorHex, setSelectedColorHex] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // View toggle (Grid stays default) + cutout upload state
  const [viewMode, setViewMode] = useState<'grid' | 'rack'>('grid');
  const [savingGarment, setSavingGarment] = useState(false);
  const [cutoutNotice, setCutoutNotice] = useState<string | null>(null);

  // Modal states: Add/Edit, View Details, and Delete Confirmation
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ClosetItem | null>(null);
  const [viewingItem, setViewingItem] = useState<ClosetItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<ClosetItem | null>(null);

  // Add / Edit form fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ClothingCategory>('Tops');
  const [colorName, setColorName] = useState('Warm Ivory');
  const [colorHex, setColorHex] = useState('#F3ECE0');
  const [season, setSeason] = useState<Season>(user.season);
  const [occasion, setOccasion] =
    useState<Exclude<OutfitOccasion, 'All'>>('Casual');
  const [imageUrl, setImageUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Priority 2: Wardrobe Gap Analysis state
  const [gapAnalysis, setGapAnalysis] =
    useState<WardrobeGapAnalysisResponse | null>(null);
  const [gapLoading, setGapLoading] = useState(false);
  const [gapError, setGapError] = useState<string | null>(null);
  const gapReqIdRef = useRef(0);

  // Priority 2: Auto-Color Extraction & Live Score state (Add/Edit Modal)
  const [extractingColors, setExtractingColors] = useState(false);
  const [extractedColors, setExtractedColors] = useState<
    ExtractedColorCluster[]
  >([]);
  const [extractionMethod, setExtractionMethod] = useState<string | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [liveScore, setLiveScore] = useState<GarmentColorScoreResponse | null>(
    null
  );
  const [scoringColor, setScoringColor] = useState(false);
  const extractReqIdRef = useRef(0);

  // Categories available for the active gender (excludes Dresses for Men)
  const availableCategories = useMemo(
    () =>
      isMen
        ? ALL_CATEGORIES.filter((cat) => cat !== 'Dresses')
        : ALL_CATEGORIES,
    [isMen]
  );

  // Gender-appropriate closet items
  const genderEligibleItems = useMemo(() => {
    if (!isMen) return closetItems;
    return closetItems.filter(
      (item) =>
        item.gender !== 'women' &&
        item.category !== 'Dresses' &&
        !/dress|blouse|skirt/i.test(item.name)
    );
  }, [closetItems, isMen]);

  // Stable signature so gap-analysis re-runs only when items or season actually change
  const gapInputSignature = useMemo(
    () =>
      genderEligibleItems
        .map((i) => `${i.id}|${i.name}|${i.category}|${i.colorHex}`)
        .join(';;'),
    [genderEligibleItems]
  );

  const fetchGapAnalysis = useCallback(async () => {
    if (!getToken()) {
      setGapAnalysis(null);
      setGapError(null);
      return;
    }

    const reqId = ++gapReqIdRef.current;
    setGapLoading(true);
    setGapError(null);

    try {
      const data = await apiRequest<WardrobeGapAnalysisResponse>(
        '/api/closet/gap-analysis',
        {
          method: 'POST',
          body: JSON.stringify({
            items: genderEligibleItems.map((item) => ({
              id: item.id,
              name: item.name,
              category: item.category,
              color_hex: normalizeHexForInput(item.colorHex),
            })),
            sub_season: user.subSeason,
            season: user.season,
          }),
        }
      );

      if (reqId !== gapReqIdRef.current) return;
      setGapAnalysis(data);
    } catch (err) {
      if (reqId !== gapReqIdRef.current) return;
      setGapError(
        err instanceof Error
          ? err.message
          : 'Could not run gap analysis. Check that FastAPI is running on port 8000.'
      );
    } finally {
      if (reqId === gapReqIdRef.current) {
        setGapLoading(false);
      }
    }
  }, [genderEligibleItems, user.season, user.subSeason]);

  useEffect(() => {
    if (!hasToken) {
      setGapAnalysis(null);
      setGapError(null);
      return;
    }
    fetchGapAnalysis();
  }, [hasToken, gapInputSignature, user.season, user.subSeason, fetchGapAnalysis]);

  // Map scored items by ID for fast badge lookup on cards & detail modal
  const itemScoreMap = useMemo(() => {
    const map = new Map<string, ScoredClosetItem>();
    if (!gapAnalysis) return map;
    for (const row of gapAnalysis.item_scores) {
      if (row.id !== null && row.id !== undefined) {
        map.set(String(row.id), row);
      }
    }
    return map;
  }, [gapAnalysis]);

  // Debounced live delta-E scoring inside the Add/Edit modal
  useEffect(() => {
    if (!formModalOpen || !hasToken) {
      setLiveScore(null);
      setScoringColor(false);
      return;
    }

    const clean = colorHex.trim();
    if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) {
      setLiveScore(null);
      return;
    }

    let cancelled = false;
    setScoringColor(true);

    const timer = window.setTimeout(async () => {
      try {
        const result = await apiRequest<GarmentColorScoreResponse>(
          '/api/closet/score-color',
          {
            method: 'POST',
            body: JSON.stringify({
              color_hex: clean.toUpperCase(),
              sub_season: user.subSeason,
              season: user.season,
            }),
          }
        );
        if (!cancelled) {
          setLiveScore(result);
        }
      } catch {
        if (!cancelled) {
          setLiveScore(null);
        }
      } finally {
        if (!cancelled) {
          setScoringColor(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [formModalOpen, hasToken, colorHex, user.subSeason, user.season]);

  const handleExtractColors = useCallback(
    async (src: string, applyDominant = true) => {
      if (!src) return;

      const authToken = getToken();
      if (!authToken) {
        setExtractError('Sign in first to auto-extract colors from garment photos.');
        return;
      }

      const reqId = ++extractReqIdRef.current;
      setExtractingColors(true);
      setExtractError(null);

      try {
        const file = await imageUrlToUploadFile(src);
        const formData = new FormData();
        formData.append('image', file);

        const res = await fetch(`${API_BASE_URL}/api/closet/extract-color?k=4`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
          body: formData,
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            payload?.detail || `Color extraction failed (HTTP ${res.status}).`
          );
        }

        if (reqId !== extractReqIdRef.current) return;

        const data = payload as GarmentColorExtractionResponse;
        setExtractedColors(data.colors || []);
        setExtractionMethod(data.segmentation_method || null);

        if (applyDominant && data.dominant_hex) {
          setColorHex(data.dominant_hex.toUpperCase());
          setColorName(data.dominant_name || 'Extracted Tone');
          showToast(
            `Detected ${data.dominant_name} (${data.dominant_hex.toUpperCase()})`
          );
        }
      } catch (err) {
        if (reqId !== extractReqIdRef.current) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not extract colors from this image.';
        setExtractError(msg);
      } finally {
        if (reqId === extractReqIdRef.current) {
          setExtractingColors(false);
        }
      }
    },
    [showToast]
  );

  // Unique color dots extracted from the visible closet
  const uniqueColorDots = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of genderEligibleItems) {
      const normalized = item.colorHex.toUpperCase();
      if (!map.has(normalized)) {
        map.set(normalized, item.colorName);
      }
    }
    return Array.from(map.entries()).map(([hex, label]) => ({ hex, label }));
  }, [genderEligibleItems]);

  // Filtered garment grid & rack items
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return genderEligibleItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (
        selectedColorHex !== 'ALL' &&
        item.colorHex.toUpperCase() !== selectedColorHex
      ) {
        return false;
      }
      if (q) {
        const haystack =
          `${item.name} ${item.category} ${item.colorName} ${item.season} ${item.notes || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [genderEligibleItems, selectedCategory, selectedColorHex, searchQuery]);

  const resetModalExtraction = () => {
    extractReqIdRef.current += 1;
    setExtractingColors(false);
    setExtractedColors([]);
    setExtractionMethod(null);
    setExtractError(null);
    setLiveScore(null);
    setScoringColor(false);
  };

  // Open modal for adding a new garment
  const openAddModal = () => {
    resetModalExtraction();
    setEditingItem(null);
    setName('');
    setCategory('Tops');
    setColorName('Toasted Camel');
    setColorHex('#B98E62');
    setSeason(user.season);
    setOccasion('Casual');
    setImageUrl('');
    setNotes('');
    setFormError('');
    setFormModalOpen(true);
  };

  // Open modal pre-filled for editing an existing garment
  const openEditModal = (item: ClosetItem) => {
    resetModalExtraction();
    setEditingItem(item);
    setName(item.name);
    setCategory(
      isMen && item.category === 'Dresses' ? 'Outerwear' : item.category
    );
    setColorName(item.colorName);
    setColorHex(normalizeHexForInput(item.colorHex));
    setSeason(item.season);
    setOccasion(item.occasion);
    setImageUrl(item.imageUrl);
    setNotes(item.notes || '');
    setFormError('');
    setFormModalOpen(true);
  };

  const closeFormModal = () => {
    if (savingGarment) return;
    resetModalExtraction();
    setFormModalOpen(false);
  };

  // Validate, run backend background removal on new/changed uploads, and save
  const handleSaveGarment = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      setFormError('Please enter a garment name.');
      return;
    }
    if (!imageUrl) {
      setFormError('Please upload a garment photo.');
      return;
    }

    setFormError('');
    const safeCategory =
      isMen && category === 'Dresses' ? 'Outerwear' : category;
    const normalizedHex = normalizeHexForInput(colorHex);
    const hasAuth = Boolean(getToken());
    const needsCutoutUpload =
      hasAuth && (!editingItem || imageUrl !== editingItem.imageUrl);

    let localAssetRef: string | null = needsCutoutUpload
      ? null
      : editingItem?.localAssetRef ?? null;
    let isCutout = needsCutoutUpload
      ? false
      : editingItem?.isCutout ?? false;

    setSavingGarment(true);
    try {
      if (needsCutoutUpload) {
        try {
          const file = await imageUrlToUploadFile(imageUrl);
          const formData = new FormData();
          formData.append('image', file);

          const cutout = await apiUpload<CutoutUploadResponse>(
            '/api/closet/cutout',
            formData
          );
          localAssetRef = cutout.local_asset_ref;
          isCutout = cutout.is_cutout;

          if (!cutout.is_cutout) {
            const msg =
              cutout.warning ||
              "Background couldn't be removed cleanly, so your original photo was saved.";
            setCutoutNotice(msg);
            showToast(msg, 'info');
          } else {
            setCutoutNotice(null);
          }
        } catch (err) {
          const detail =
            err instanceof Error ? err.message : 'Cutout service unavailable.';
          const msg = `Background removal failed (${detail}). Your original photo was kept for this session.`;
          setCutoutNotice(msg);
          showToast(msg, 'info');
        }
      } else if (!hasAuth && !editingItem) {
        setCutoutNotice(
          'Sign in to run automatic background removal and save garments to your account.'
        );
      }

      if (editingItem) {
        updateClosetItem(editingItem.id, {
          name: name.trim(),
          category: safeCategory,
          colorName: colorName.trim() || 'Custom Tone',
          colorHex: normalizedHex,
          season,
          occasion,
          imageUrl,
          localAssetRef,
          isCutout,
          notes: notes.trim() || undefined,
        });
      } else {
        const saved = await addClosetItem({
          name: name.trim(),
          category: safeCategory,
          colorName: colorName.trim() || 'Custom Tone',
          colorHex: normalizedHex,
          season,
          occasion,
          imageUrl,
          gender: isMen ? 'men' : 'women',
          localAssetRef,
          isCutout,
          notes: notes.trim() || undefined,
        });

        if (hasAuth && !saved) {
          setFormError(
            'Could not save this garment to the server. Please try again.'
          );
          return;
        }
      }

      resetModalExtraction();
      setFormModalOpen(false);
    } finally {
      setSavingGarment(false);
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    deleteClosetItem(deletingItem.id);
    setDeletingItem(null);
  };

  const handleSendToRack = (item: ClosetItem) => {
    addRackItem({
      name: item.name,
      category: item.category,
      colorName: item.colorName,
      colorHex: item.colorHex,
      imageUrl: item.imageUrl,
      gender: user.gender,
      picked: true,
      source: 'closet',
      notes: item.notes,
    });
  };

  const handleTryOnGarment = (item: ClosetItem) => {
    setActiveTryOnGarment({
      name: item.name,
      imageUrl: item.imageUrl,
      colorHex: item.colorHex,
    });
    showToast(`Loaded "${item.name}" into Virtual Try-On`);
    navigate('/dashboard/virtual-try-on');
  };

  const viewingScore = viewingItem ? itemScoreMap.get(viewingItem.id) : undefined;

  return (
    <div className="space-y-6">
      {/* 1. Embedded Outfit Rack (My Outfit Rack / My Menswear Rack) */}
      <OutfitRack />

      {/* 2. Virtual Closet Header, View Toggle & Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-2xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
              Virtual Closet
            </h2>
            <Badge variant="beige">{genderEligibleItems.length} Garments</Badge>
          </div>
          <p className="mt-0.5 text-xs text-[#858585] dark:text-[#A1A1AA]">
            Filter your digitized wardrobe by category, tone swatch, or keyword.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Grid / Rack segmented toggle (Grid stays default) */}
          <div
            role="group"
            aria-label="Closet view mode"
            className="inline-flex items-center rounded-xl border border-[#DDD5C8] bg-[#F8F6F2] p-0.5 dark:border-[#323238] dark:bg-[#222226]"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:focus-visible:ring-[#EEE9F6] ${
                viewMode === 'grid'
                  ? 'bg-[#EEE9F6] text-[#252525] dark:bg-[#2E293D] dark:text-[#F5F3EF]'
                  : 'text-[#666666] hover:text-[#252525] dark:text-[#A1A1AA] dark:hover:text-[#F5F3EF]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'rack'}
              onClick={() => setViewMode('rack')}
              className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:focus-visible:ring-[#EEE9F6] ${
                viewMode === 'rack'
                  ? 'bg-[#EEE9F6] text-[#252525] dark:bg-[#2E293D] dark:text-[#F5F3EF]'
                  : 'text-[#666666] hover:text-[#252525] dark:text-[#A1A1AA] dark:hover:text-[#F5F3EF]'
              }`}
            >
              <Shirt className="h-3.5 w-3.5" />
              Rack
            </button>
          </div>

          <Button type="button" variant="primary" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Add Garment
          </Button>
        </div>
      </div>

      {/* Dismissible cutout fallback / demo notice */}
      {cutoutNotice && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-[#DDD5C8] bg-[#F8F6F2] px-4 py-3 text-xs text-[#252525] dark:border-[#323238] dark:bg-[#222226] dark:text-[#F5F3EF]"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8570B5]" />
            <span>{cutoutNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setCutoutNotice(null)}
            aria-label="Dismiss notice"
            className="rounded-md p-0.5 text-[#858585] hover:text-[#252525] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:hover:text-[#F5F3EF] dark:focus-visible:ring-[#EEE9F6]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 3. Season Match & Gap Analysis Panel */}
      <WardrobeGapPanel
        analysis={gapAnalysis}
        loading={gapLoading}
        error={gapError}
        hasToken={hasToken}
        onRefresh={fetchGapAnalysis}
      />

      {/* 4. Filter Controls: Search Box + Category Pills + Color Dots */}
      <Card className="space-y-4">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          {/* Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...availableCategories] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#8570B5] text-white shadow-xs'
                      : 'border border-[#DDD5C8] bg-[#F8F6F2] text-[#555555] hover:border-[#8570B5] dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#A1A1AA]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#858585]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search garments, colors..."
              aria-label="Search virtual closet"
              className="w-full rounded-xl border border-[#DDD5C8] bg-white py-2 pl-8 pr-3 text-xs text-[#252525] placeholder:text-[#999999] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
            />
          </div>
        </div>

        {/* Clickable Color Dots Strip */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#E5DFD5] pt-3 dark:border-[#323238]">
          <span className="text-xs font-medium text-[#666666] dark:text-[#A1A1AA]">
            Filter by color:
          </span>

          <button
            type="button"
            onClick={() => setSelectedColorHex('ALL')}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              selectedColorHex === 'ALL'
                ? 'bg-[#252525] text-white dark:bg-white dark:text-[#252525]'
                : 'border border-[#DDD5C8] bg-[#F8F6F2] text-[#666666] dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#A1A1AA]'
            }`}
          >
            All Tones
          </button>

          {uniqueColorDots.map((dot) => {
            const active = selectedColorHex === dot.hex;
            return (
              <button
                key={dot.hex}
                type="button"
                onClick={() => setSelectedColorHex(active ? 'ALL' : dot.hex)}
                title={`${dot.label} (${dot.hex})`}
                aria-label={`Filter by ${dot.label}`}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] transition ${
                  active
                    ? 'border-[#8570B5] bg-[#EEE9F6] font-semibold text-[#5F4B8B] dark:bg-[#2E293D] dark:text-[#C5B6E8]'
                    : 'border-[#DDD5C8] bg-white text-[#555555] hover:border-[#8570B5]/60 dark:border-[#383840] dark:bg-[#252529] dark:text-[#A1A1AA]'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: dot.hex }}
                />
                <span className="hidden sm:inline">{dot.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 5. Garment Grid or Editorial Rack View */}
      {filteredItems.length === 0 ? (
        <Card className="py-12 text-center">
          <Shirt className="mx-auto h-8 w-8 text-[#8570B5]" />
          <h3 className="mt-3 font-serif text-xl font-semibold">
            No garments match your current filters
          </h3>
          <p className="mt-1 text-xs text-[#858585] dark:text-[#A1A1AA]">
            Try clearing your search or adding a new piece to your Virtual
            Closet.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCategory('All');
                setSelectedColorHex('ALL');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={openAddModal}
            >
              Add Garment
            </Button>
          </div>
        </Card>
      ) : viewMode === 'rack' ? (
        <RackView
          items={filteredItems}
          savedOutfits={outfits}
          isMen={isMen}
          scoreMap={itemScoreMap}
          onTryOn={handleTryOnGarment}
          onView={(item) => setViewingItem(item)}
          onEdit={openEditModal}
          onDelete={(item) => setDeletingItem(item)}
          onAddToOutfitRack={handleSendToRack}
          onSwitchToGrid={() => setViewMode('grid')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredItems.map((item) => {
            const match = itemScoreMap.get(item.id);
            return (
              <Card
                key={item.id}
                padding="none"
                hover
                className="flex flex-col overflow-hidden"
              >
                {/* Image Header */}
                <div
                  className={`relative h-52 w-full overflow-hidden ${
                    item.isCutout
                      ? 'bg-[#F8F6F2] dark:bg-[#222226]'
                      : 'bg-[#E9E1D5] dark:bg-[#18181B]'
                  }`}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className={`h-full w-full transition-transform duration-300 hover:scale-105 ${
                      item.isCutout
                        ? 'object-contain p-3 [filter:drop-shadow(0_8px_12px_rgba(37,37,37,0.12))] dark:[filter:drop-shadow(0_10px_16px_rgba(0,0,0,0.48))_drop-shadow(0_0_1px_rgba(248,246,242,0.2))]'
                        : 'object-cover'
                    }`}
                  />
                  <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                    <Badge variant="default">{item.category}</Badge>
                    <Badge variant="violet">{item.season}</Badge>
                  </div>

                  {/* Quick Icon Bar: View / Edit / Delete */}
                  <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setViewingItem(item)}
                      title="Inspect garment"
                      aria-label={`View ${item.name}`}
                      className="rounded-lg bg-white/90 p-1.5 text-[#252525] shadow-xs transition hover:bg-white hover:text-[#8570B5]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      title="Edit garment"
                      aria-label={`Edit ${item.name}`}
                      className="rounded-lg bg-white/90 p-1.5 text-[#252525] shadow-xs transition hover:bg-white hover:text-[#8570B5]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingItem(item)}
                      title="Delete garment"
                      aria-label={`Delete ${item.name}`}
                      className="rounded-lg bg-white/90 p-1.5 text-[#252525] shadow-xs transition hover:bg-white hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Card Details */}
                <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                  <div className="space-y-1.5">
                    <h3 className="line-clamp-1 text-sm font-semibold text-[#252525] dark:text-[#F5F3EF]">
                      {item.name}
                    </h3>
                    <div className="flex items-center justify-between text-xs text-[#858585] dark:text-[#A1A1AA]">
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        <span className="truncate">{item.colorName}</span>
                      </span>
                      <span className="shrink-0">{item.wearCount} wears</span>
                    </div>

                    {match && (
                      <div className="pt-0.5">
                        <span
                          title={`ΔE₇₆ to closest ${match.sub_season} swatch: ${match.delta_e_rec}`}
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getVerdictBadgeClasses(
                            match.verdict
                          )}`}
                        >
                          <span className="font-mono">{match.score}</span>
                          <span>· {match.verdict}</span>
                          <span className="font-mono opacity-80">
                            (ΔE {match.delta_e_rec})
                          </span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Bottom Action Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleSendToRack(item)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      To Rack
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleTryOnGarment(item)}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#8570B5]" />
                      Try On
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal 1: Add / Edit Garment */}
      <Modal
        open={formModalOpen}
        onClose={closeFormModal}
        title={editingItem ? 'Edit Garment' : 'Add New Garment'}
        subtitle="Upload a garment photo to auto-extract its dominant CIELAB tones and season match."
      >
        <form onSubmit={handleSaveGarment} className="space-y-4">
          <div className="space-y-2">
            <ImageUploadBox
              label="Garment Photo"
              imageUrl={imageUrl}
              onImageChange={(url) => {
                setImageUrl(url);
                if (!url) {
                  resetModalExtraction();
                } else if (getToken()) {
                  handleExtractColors(url, true);
                }
              }}
              buttonLabel="Upload garment photo"
              aspectClassName="h-44"
            />

            {imageUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={extractingColors || !hasToken}
                  onClick={() => handleExtractColors(imageUrl, true)}
                >
                  {extractingColors ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Pipette className="h-3.5 w-3.5 text-[#8570B5]" />
                  )}
                  {extractingColors
                    ? 'Extracting Colors...'
                    : 'Auto-Extract Colors'}
                </Button>
                {extractionMethod && (
                  <span className="font-mono text-[10px] text-[#858585]">
                    Mask: {extractionMethod}
                  </span>
                )}
              </div>
            )}

            {extractError && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{extractError}</span>
              </div>
            )}

            {extractedColors.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-2.5 dark:border-[#323238] dark:bg-[#1E1E22]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#A1A1AA]">
                  Detected Dominant Colors — click to apply
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {extractedColors.map((cluster) => {
                    const selected =
                      colorHex.toUpperCase() === cluster.hex.toUpperCase();
                    return (
                      <button
                        key={cluster.hex}
                        type="button"
                        onClick={() => {
                          setColorHex(cluster.hex.toUpperCase());
                          setColorName(cluster.name);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] transition ${
                          selected
                            ? 'border-[#8570B5] bg-[#EEE9F6] font-semibold text-[#5F4B8B] dark:bg-[#2E293D] dark:text-[#C5B6E8]'
                            : 'border-[#DDD5C8] bg-white text-[#444444] hover:border-[#8570B5]/60 dark:border-[#383840] dark:bg-[#252529] dark:text-[#D4D4D8]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: cluster.hex }}
                        />
                        <span>{cluster.name}</span>
                        <span className="font-mono text-[10px] opacity-75">
                          {cluster.percentage}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <Input
            label="Garment Name"
            placeholder="e.g., Toasted Camel Trench Coat"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ClothingCategory)
                }
                className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Dominant Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={normalizeHexForInput(colorHex)}
                  onChange={(e) => setColorHex(e.target.value.toUpperCase())}
                  aria-label="Pick dominant garment color"
                  className="h-10 w-11 shrink-0 cursor-pointer rounded-lg border border-[#DDD5C8] bg-white p-1 dark:border-[#383840] dark:bg-[#1E1E22]"
                />
                <input
                  type="text"
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  placeholder="Color name"
                  className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
                />
              </div>
              {/* Live ΔE₇₆ score indicator */}
              {hasToken && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                  <span className="font-mono text-[#858585]">
                    {normalizeHexForInput(colorHex)}
                  </span>
                  {scoringColor ? (
                    <span className="text-[#858585]">Scoring...</span>
                  ) : liveScore ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${getVerdictBadgeClasses(
                        liveScore.verdict
                      )}`}
                    >
                      {liveScore.score}/100 · {liveScore.verdict} (ΔE{' '}
                      {liveScore.delta_e_rec} vs {liveScore.sub_season})
                    </span>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Seasonal Harmony
              </label>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as Season)}
                className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              >
                {SEASONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Primary Occasion
              </label>
              <select
                value={occasion}
                onChange={(e) =>
                  setOccasion(e.target.value as Exclude<OutfitOccasion, 'All'>)
                }
                className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              >
                {OCCASIONS.map((occ) => (
                  <option key={occ} value={occ}>
                    {occ}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Styling Notes (Optional)"
            placeholder="Fabric texture, fit, or pairing ideas"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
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
              disabled={savingGarment}
              onClick={closeFormModal}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingGarment}>
              {savingGarment && (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              )}
              {savingGarment
                ? hasToken && (!editingItem || imageUrl !== editingItem.imageUrl)
                  ? 'Preparing Cutout...'
                  : 'Saving...'
                : editingItem
                ? 'Save Changes'
                : 'Add to Closet'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Inspect Garment Details */}
      <Modal
        open={Boolean(viewingItem)}
        onClose={() => setViewingItem(null)}
        title={viewingItem?.name || 'Garment Details'}
        subtitle={
          viewingItem
            ? `${viewingItem.category} · ${viewingItem.season} Palette`
            : undefined
        }
      >
        {viewingItem && (
          <div className="space-y-4">
            <div
              className={`flex h-64 w-full items-center justify-center overflow-hidden rounded-2xl ${
                viewingItem.isCutout
                  ? 'bg-[#F8F6F2] p-4 dark:bg-[#222226]'
                  : 'bg-[#E9E1D5] dark:bg-[#18181B]'
              }`}
            >
              <img
                src={viewingItem.imageUrl}
                alt={viewingItem.name}
                className={`h-full w-full ${
                  viewingItem.isCutout
                    ? 'object-contain [filter:drop-shadow(0_12px_18px_rgba(37,37,37,0.16))] dark:[filter:drop-shadow(0_14px_20px_rgba(0,0,0,0.5))_drop-shadow(0_0_1px_rgba(248,246,242,0.22))]'
                    : 'object-cover'
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">{viewingItem.season}</Badge>
              <Badge variant="beige">{viewingItem.occasion}</Badge>
              <Badge variant="outline">{viewingItem.wearCount} Wears</Badge>
              {viewingScore && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getVerdictBadgeClasses(
                    viewingScore.verdict
                  )}`}
                >
                  {viewingScore.score}/100 · {viewingScore.verdict}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DFD5] bg-white p-3 dark:border-[#323238] dark:bg-[#252529]">
              <div className="flex items-center gap-3">
                <span
                  className="h-8 w-8 rounded-full border border-black/15"
                  style={{ backgroundColor: viewingItem.colorHex }}
                />
                <div>
                  <p className="text-sm font-semibold">
                    {viewingItem.colorName}
                  </p>
                  <p className="font-mono text-xs text-[#858585]">
                    {viewingItem.colorHex.toUpperCase()}
                  </p>
                </div>
              </div>

              {viewingScore && (
                <div className="flex items-center gap-3 text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-4 w-4 rounded-full border border-black/15"
                      style={{
                        backgroundColor: viewingScore.closest_recommended_hex,
                      }}
                    />
                    <span className="font-mono">
                      Rec ΔE {viewingScore.delta_e_rec}
                    </span>
                  </span>
                  <span className="font-mono">
                    Limit ΔE {viewingScore.delta_e_avoid}
                  </span>
                </div>
              )}
            </div>

            {viewingItem.notes && (
              <p className="text-sm leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
                {viewingItem.notes}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  handleSendToRack(viewingItem);
                  setViewingItem(null);
                }}
              >
                <Plus className="h-4 w-4" />
                Add to Rack
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  const target = viewingItem;
                  setViewingItem(null);
                  handleTryOnGarment(target);
                }}
              >
                <Sparkles className="h-4 w-4" />
                Open in Virtual Try-On
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal 3: Delete Confirmation */}
      <Modal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Remove Garment?"
        subtitle={
          hasToken
            ? 'This permanently removes the garment and its saved image from your account.'
            : 'This removes the item from your current demo Virtual Closet.'
        }
        size="sm"
      >
        {deletingItem && (
          <div className="space-y-4">
            <p className="text-sm text-[#555555] dark:text-[#A1A1AA]">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-[#252525] dark:text-[#F5F3EF]">
                {deletingItem.name}
              </span>
              ?
            </p>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeletingItem(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={handleConfirmDelete}
              >
                Delete Garment
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
