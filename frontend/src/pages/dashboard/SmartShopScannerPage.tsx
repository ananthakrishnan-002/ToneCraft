import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Layers,
  Plus,
  ScanLine,
  Shirt,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ColorSwatch } from '../../components/ColorSwatch';
import { ImageUploadBox } from '../../components/ImageUploadBox';
import { Badge, Button, Card, Input } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import {
  MENS_LOOKBOOK_GALLERY,
  SEASON_PROFILES,
  STUDIO_IMAGES,
  WOMENS_LOOKBOOK_GALLERY,
} from '../../data/demoData';
import { ClothingCategory } from '../../types';

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface StoreSampleItem {
  id: string;
  name: string;
  brand: string;
  price: string;
  category: ClothingCategory;
  colorName: string;
  colorHex: string;
  imageUrl: string;
}

interface ScanHistoryEntry {
  id: string;
  name: string;
  colorHex: string;
  score: number;
  verdict: 'Buy' | 'Consider' | 'Skip';
  imageUrl: string;
}

const ALL_CATEGORIES: ClothingCategory[] = [
  'Tops',
  'Bottoms',
  'Outerwear',
  'Dresses',
  'Shoes',
  'Accessories',
];

function hexToRgb(hex: string): RgbColor {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) {
    return { r: 181, g: 91, b: 58 };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function colorDistance(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return Math.sqrt(
    Math.pow(a.r - b.r, 2) + Math.pow(a.g - b.g, 2) + Math.pow(a.b - b.b, 2)
  );
}

export const SmartShopScannerPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    closetItems,
    addClosetItem,
    addRackItem,
    setActiveTryOnGarment,
    showToast,
  } = useToneCraft();

  const isMen = user.gender === 'men';
  const seasonProfile = SEASON_PROFILES[user.season];

  // Gender-specific in-store demo items (includes both harmony winners & a clash test)
  const storeSamples = useMemo<StoreSampleItem[]>(
    () =>
      isMen
        ? [
            {
              id: 'shop-m-1',
              name: 'Terracotta Brushed Overshirt',
              brand: 'Atelier Nord',
              price: '$118',
              category: 'Outerwear',
              colorName: 'Terracotta Rust',
              colorHex: '#B55B3A',
              imageUrl: MENS_LOOKBOOK_GALLERY[0].imageUrl,
            },
            {
              id: 'shop-m-2',
              name: 'Olive Garment-Dyed Chinos',
              brand: 'Kanso Studio',
              price: '$96',
              category: 'Bottoms',
              colorName: 'Olive Moss',
              colorHex: '#6D7A47',
              imageUrl: MENS_LOOKBOOK_GALLERY[1].imageUrl,
            },
            {
              id: 'shop-m-3',
              name: 'Optic Stark Poplin Shirt',
              brand: 'Metro Sharp',
              price: '$84',
              category: 'Tops',
              colorName: 'Optic White',
              colorHex: '#FAFAFA',
              imageUrl: MENS_LOOKBOOK_GALLERY[3].imageUrl,
            },
            {
              id: 'shop-m-4',
              name: 'Toasted Camel Merino Polo',
              brand: 'Sartoria Loom',
              price: '$110',
              category: 'Tops',
              colorName: 'Toasted Camel',
              colorHex: '#B98E62',
              imageUrl: MENS_LOOKBOOK_GALLERY[2].imageUrl,
            },
          ]
        : [
            {
              id: 'shop-w-1',
              name: 'Sienna Draped Midi Dress',
              brand: 'Maison Sol',
              price: '$148',
              category: 'Dresses',
              colorName: 'Terracotta Rust',
              colorHex: '#B55B3A',
              imageUrl: WOMENS_LOOKBOOK_GALLERY[1].imageUrl,
            },
            {
              id: 'shop-w-2',
              name: 'Warm Ivory Silk Blouse',
              brand: 'Atelier Linen',
              price: '$112',
              category: 'Tops',
              colorName: 'Warm Ivory',
              colorHex: '#F3ECE0',
              imageUrl: WOMENS_LOOKBOOK_GALLERY[0].imageUrl,
            },
            {
              id: 'shop-w-3',
              name: 'Electric Cobalt Knit Top',
              brand: 'Chroma Pop',
              price: '$78',
              category: 'Tops',
              colorName: 'Royal Cobalt',
              colorHex: '#234FA3',
              imageUrl: WOMENS_LOOKBOOK_GALLERY[2].imageUrl,
            },
            {
              id: 'shop-w-4',
              name: 'Toasted Camel Trench Coat',
              brand: 'Vespera',
              price: '$220',
              category: 'Outerwear',
              colorName: 'Toasted Camel',
              colorHex: '#B98E62',
              imageUrl: WOMENS_LOOKBOOK_GALLERY[3].imageUrl,
            },
          ],
    [isMen]
  );

  // Active scanned garment state
  const [itemName, setItemName] = useState<string>(storeSamples[0].name);
  const [category, setCategory] = useState<ClothingCategory>(
    storeSamples[0].category
  );
  const [colorName, setColorName] = useState<string>(
    storeSamples[0].colorName
  );
  const [colorHex, setColorHex] = useState<string>(storeSamples[0].colorHex);
  const [imageUrl, setImageUrl] = useState<string>(storeSamples[0].imageUrl);
  const [addedToCloset, setAddedToCloset] = useState<boolean>(false);

  // Session scan log for comparing store finds
  const [scanHistory, setScanHistory] = useState<ScanHistoryEntry[]>([]);

  // Reset default sample item when gender switches
  useEffect(() => {
    const first = storeSamples[0];
    setItemName(first.name);
    setCategory(first.category);
    setColorName(first.colorName);
    setColorHex(first.colorHex);
    setImageUrl(first.imageUrl);
    setAddedToCloset(false);
  }, [storeSamples]);

  const availableCategories = useMemo(
    () =>
      isMen
        ? ALL_CATEGORIES.filter((cat) => cat !== 'Dresses')
        : ALL_CATEGORIES,
    [isMen]
  );

  // Evaluate color compatibility + existing closet pairing count
  const analysis = useMemo(() => {
    let closestSwatch = seasonProfile.recommendedColors[0];
    let minRecDist = Infinity;

    for (const swatch of seasonProfile.recommendedColors) {
      const dist = colorDistance(colorHex, swatch.hex);
      if (dist < minRecDist) {
        minRecDist = dist;
        closestSwatch = swatch;
      }
    }

    let minAvoidDist = Infinity;
    let closestAvoid = seasonProfile.avoidColors[0];
    for (const avoid of seasonProfile.avoidColors) {
      const dist = colorDistance(colorHex, avoid.hex);
      if (dist < minAvoidDist) {
        minAvoidDist = dist;
        closestAvoid = avoid;
      }
    }

    let score = Math.round(Math.max(45, Math.min(99, 100 - minRecDist * 0.24)));
    const isNearAvoid = minAvoidDist < 55;
    if (isNearAvoid) {
      score = Math.max(44, score - 18);
    }

    const verdict: 'Buy' | 'Consider' | 'Skip' =
      score >= 82 && !isNearAvoid
        ? 'Buy'
        : score >= 68 && !isNearAvoid
        ? 'Consider'
        : 'Skip';

    // Count existing gender-eligible closet pieces in different categories that pair well
    const eligibleCloset = closetItems.filter((item) =>
      isMen
        ? item.gender !== 'women' &&
          item.category !== 'Dresses' &&
          !/dress|blouse|skirt/i.test(item.name)
        : true
    );

    const compatibleClosetPieces = eligibleCloset.filter(
      (item) =>
        item.category !== category &&
        colorDistance(item.colorHex, colorHex) <= 210
    );

    return {
      score,
      verdict,
      isNearAvoid,
      closestSwatch,
      closestAvoid,
      compatibleClosetPieces,
    };
  }, [colorHex, seasonProfile, closetItems, isMen, category]);

  const handleLoadStoreSample = (sample: StoreSampleItem) => {
    setItemName(sample.name);
    setCategory(
      isMen && sample.category === 'Dresses' ? 'Outerwear' : sample.category
    );
    setColorName(sample.colorName);
    setColorHex(sample.colorHex);
    setImageUrl(sample.imageUrl);
    setAddedToCloset(false);
  };

  const handleLogCurrentScan = () => {
    const newEntry: ScanHistoryEntry = {
      id: `scan-${Date.now()}`,
      name: itemName.trim() || 'Scanned Store Piece',
      colorHex,
      score: analysis.score,
      verdict: analysis.verdict,
      imageUrl: imageUrl || STUDIO_IMAGES.closetShowcase,
    };
    setScanHistory((prev) => [newEntry, ...prev.slice(0, 5)]);
    showToast(
      `Saved "${newEntry.name}" (${newEntry.score}% match) to scan history`
    );
  };

  const handlePurchaseToCloset = () => {
    if (addedToCloset) return;
    const safeCategory =
      isMen && category === 'Dresses' ? 'Outerwear' : category;

    addClosetItem({
      name: itemName.trim() || 'New Store Find',
      category: safeCategory,
      colorName: colorName.trim() || 'Custom Tone',
      colorHex,
      season: user.season,
      occasion: 'Casual',
      imageUrl: imageUrl || STUDIO_IMAGES.closetShowcase,
      gender: isMen ? 'men' : 'women',
      notes: `Verified in Smart Shop Scanner (${analysis.score}% ${user.subSeason} match).`,
    });
    setAddedToCloset(true);
  };

  const handleStageOnRack = () => {
    const safeCategory =
      isMen && category === 'Dresses' ? 'Outerwear' : category;

    addRackItem({
      name: itemName.trim() || 'Store Fitting Pick',
      category: safeCategory,
      colorName: colorName.trim() || 'Custom Tone',
      colorHex,
      imageUrl: imageUrl || STUDIO_IMAGES.closetShowcase,
      gender: user.gender,
      picked: true,
      source: 'curated',
    });
  };

  const handleTryOnFind = () => {
    setActiveTryOnGarment({
      name: itemName.trim() || 'Store Piece',
      imageUrl: imageUrl || STUDIO_IMAGES.closetShowcase,
      colorHex,
    });
    showToast(`Loaded "${itemName}" into Virtual Try-On`);
    navigate('/dashboard/virtual-try-on');
  };

  return (
    <div className="space-y-6">
      {/* Main Split: Left Store Input | Right Purchase Verdict */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Store Garment Photo & Details */}
        <Card className="space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge variant="violet">
                <ShoppingBag className="h-3.5 w-3.5" />
                Pre-Purchase Palette Check
              </Badge>
              <h2 className="mt-1.5 font-serif text-xl font-semibold">
                Smart Shop Scanner
              </h2>
            </div>
            <Badge variant="beige">{user.subSeason}</Badge>
          </div>

          <ImageUploadBox
            label="Store Garment or Product Photo"
            imageUrl={imageUrl}
            onImageChange={(url, file) => {
              setImageUrl(url);
              setAddedToCloset(false);
              if (file) {
                const cleanName = file.name.replace(/\.[^/.]+$/, '');
                if (cleanName) setItemName(cleanName);
              }
            }}
            buttonLabel="Upload store photo"
            helperText="Snap a fitting-room hanger or upload an online product screenshot"
            aspectClassName="h-52"
          />

          {/* Quick In-Store Sample Finds */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
              Test With Sample {isMen ? 'Menswear' : 'Womenswear'} Store Finds
            </p>
            <div className="grid grid-cols-2 gap-2">
              {storeSamples.map((sample) => {
                const active =
                  itemName === sample.name &&
                  colorHex.toUpperCase() === sample.colorHex.toUpperCase();
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleLoadStoreSample(sample)}
                    className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                      active
                        ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/55 dark:border-[#9D88CE] dark:bg-[#2E293D]/55'
                        : 'border-[#E5DFD5] bg-[#F8F6F2] hover:border-[#8570B5]/60 dark:border-[#323238] dark:bg-[#1E1E22]'
                    }`}
                  >
                    <span
                      className="h-7 w-7 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: sample.colorHex }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">
                        {sample.name}
                      </p>
                      <p className="text-[10px] text-[#858585]">
                        {sample.brand} · {sample.price}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editable Item Name, Category & Garment Tone */}
          <div className="space-y-3 border-t border-[#E5DFD5] pt-4 dark:border-[#323238]">
            <Input
              label="Item Title"
              value={itemName}
              onChange={(e) => {
                setItemName(e.target.value);
                setAddedToCloset(false);
              }}
              placeholder="e.g., Linen Field Jacket"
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
                  Garment Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={colorHex}
                    onChange={(e) => {
                      setColorHex(e.target.value.toUpperCase());
                      setAddedToCloset(false);
                    }}
                    aria-label="Select store garment color"
                    className="h-10 w-11 cursor-pointer rounded-lg border border-[#DDD5C8] bg-white p-1 dark:border-[#383840] dark:bg-[#1E1E22]"
                  />
                  <input
                    type="text"
                    value={colorName}
                    onChange={(e) => setColorName(e.target.value)}
                    placeholder="Shade name"
                    className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
                  />
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Right Column: Purchase Decision Card & Closet Pairings */}
        <div className="space-y-6 lg:col-span-6">
          <Card className="space-y-5">
            {/* Top Verdict Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {analysis.verdict === 'Buy' ? (
                    <Badge variant="success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Buy · High Seasonal Match
                    </Badge>
                  ) : analysis.verdict === 'Consider' ? (
                    <Badge variant="violet">
                      <Sparkles className="h-3.5 w-3.5" />
                      Consider · Supporting Accent
                    </Badge>
                  ) : (
                    <Badge variant="warning">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Pause · Undertone Clash
                    </Badge>
                  )}
                  <Badge variant="outline">{category}</Badge>
                </div>

                <h3 className="font-serif text-2xl font-semibold">
                  {itemName || 'Scanned Item'}
                </h3>
                <p className="text-xs text-[#858585]">
                  {colorName} ({colorHex}) · Evaluated for {user.subSeason}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] px-4 py-2.5 text-right dark:border-[#323238] dark:bg-[#1E1E22]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#858585]">
                  Palette Match
                </p>
                <p className="font-serif text-3xl font-bold text-[#8570B5]">
                  {analysis.score}%
                </p>
              </div>
            </div>

            {/* Styling Recommendation Box */}
            <div className="rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] p-4 text-xs leading-relaxed text-[#555555] dark:border-[#323238] dark:bg-[#1E1E22] dark:text-[#D4D4D8]">
              {analysis.verdict === 'Buy' ? (
                <p>
                  <strong>Strong Investment:</strong> This shade aligns cleanly
                  with <strong>{analysis.closestSwatch.name}</strong> in your{' '}
                  {user.subSeason} palette and unlocks{' '}
                  <strong>{analysis.compatibleClosetPieces.length}</strong>{' '}
                  easy pairings with pieces already in your Virtual Closet.
                </p>
              ) : analysis.verdict === 'Consider' ? (
                <p>
                  <strong>Balanced Supporting Piece:</strong> While slightly
                  outside your core {user.season} neutrals, pairing it with{' '}
                  <strong>{analysis.closestSwatch.name}</strong> near the face
                  keeps your overall look cohesive.
                </p>
              ) : (
                <p>
                  <strong>Proceed With Caution:</strong> This tone sits close to{' '}
                  <strong>{analysis.closestAvoid.name}</strong> (
                  {analysis.closestAvoid.hex}), which can wash out{' '}
                  {user.undertone.toLowerCase()} undertones when worn right
                  below the chin.
                </p>
              )}
            </div>

            {/* Closest Palette Swatch */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
                Closest Reference Swatch in {user.subSeason}
              </p>
              <ColorSwatch swatch={analysis.closestSwatch} />
            </div>

            {/* Existing Closet Pieces That Pair With This Find */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
                  Pairs With Your Closet (
                  {analysis.compatibleClosetPieces.length} Items)
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {analysis.compatibleClosetPieces.slice(0, 4).map((piece) => (
                  <span
                    key={piece.id}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] px-2.5 py-1.5 text-xs font-medium dark:border-[#323238] dark:bg-[#1E1E22]"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: piece.colorHex }}
                    />
                    {piece.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 gap-2.5 border-t border-[#E5DFD5] pt-4 dark:border-[#323238] sm:grid-cols-3">
              <Button
                type="button"
                variant={addedToCloset ? 'secondary' : 'primary'}
                size="sm"
                onClick={handlePurchaseToCloset}
              >
                {addedToCloset ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    In Closet
                  </>
                ) : (
                  <>
                    <Shirt className="h-3.5 w-3.5" />
                    Add to Closet
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleStageOnRack}
              >
                <Plus className="h-3.5 w-3.5" />
                Stage on Rack
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleTryOnFind}
              >
                <Layers className="h-3.5 w-3.5 text-[#8570B5]" />
                Try On
              </Button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleLogCurrentScan}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8570B5] hover:underline"
              >
                <ScanLine className="h-3.5 w-3.5" />
                Pin item to session comparison strip
              </button>
            </div>
          </Card>

          {/* Session Scan Comparison Strip */}
          {scanHistory.length > 0 && (
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-semibold">
                  Pinned Store Comparisons ({scanHistory.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setScanHistory([])}
                  className="text-xs text-[#858585] hover:text-rose-600"
                >
                  Clear list
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {scanHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-2.5 dark:border-[#323238] dark:bg-[#1E1E22]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-6 w-6 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: entry.colorHex }}
                      />
                      <p className="truncate text-xs font-semibold">
                        {entry.name}
                      </p>
                    </div>
                    <Badge
                      variant={
                        entry.verdict === 'Buy'
                          ? 'success'
                          : entry.verdict === 'Consider'
                          ? 'violet'
                          : 'warning'
                      }
                    >
                      {entry.score}% · {entry.verdict}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};