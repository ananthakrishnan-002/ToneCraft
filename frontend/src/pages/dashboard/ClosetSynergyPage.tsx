import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Layers,
  Plus,
  Shirt,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES } from '../../data/demoData';
import { ClosetItem, ClothingCategory } from '../../types';

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RgbColor {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) {
    return { r: 185, g: 142, b: 98 };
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

// Determine whether two categories can layer or pair together in a single outfit
function areCategoriesCompatible(
  catA: ClothingCategory,
  catB: ClothingCategory
): boolean {
  if (catA === catB) return false;
  if (
    (catA === 'Dresses' && (catB === 'Tops' || catB === 'Bottoms')) ||
    (catB === 'Dresses' && (catA === 'Tops' || catA === 'Bottoms'))
  ) {
    return false;
  }
  return true;
}

export const ClosetSynergyPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    closetItems,
    addRackItem,
    setActiveTryOnGarment,
    showToast,
  } = useToneCraft();

  const isMen = user.gender === 'men';
  const seasonProfile = SEASON_PROFILES[user.season];

  // Filter closet items so Men's view strictly excludes dresses/blouses
  const eligibleCloset = useMemo(() => {
    if (!isMen) return closetItems;
    return closetItems.filter(
      (item) =>
        item.gender !== 'women' &&
        item.category !== 'Dresses' &&
        !/dress|blouse|skirt/i.test(item.name)
    );
  }, [closetItems, isMen]);

  // Selected anchor garment to inspect pairings for
  const [selectedAnchorId, setSelectedAnchorId] = useState<string>(
    eligibleCloset[0]?.id || ''
  );

  // Keep selectedAnchorId valid if closet items change or gender switches
  useEffect(() => {
    if (
      eligibleCloset.length > 0 &&
      !eligibleCloset.some((item) => item.id === selectedAnchorId)
    ) {
      setSelectedAnchorId(eligibleCloset[0].id);
    }
  }, [eligibleCloset, selectedAnchorId]);

  const anchorItem = useMemo(
    () =>
      eligibleCloset.find((item) => item.id === selectedAnchorId) ||
      eligibleCloset[0] ||
      null,
    [eligibleCloset, selectedAnchorId]
  );

  // Compute overall capsule synergy metrics
  const synergyStats = useMemo(() => {
    const total = eligibleCloset.length;
    if (total === 0) {
      return {
        synergyScore: 0,
        seasonAlignedCount: 0,
        alignedPercent: 0,
        outfitPermutations: 0,
        categoryCounts: {} as Record<ClothingCategory, number>,
      };
    }

    const seasonAlignedCount = eligibleCloset.filter(
      (item) => item.season === user.season
    ).length;
    const alignedPercent = Math.round((seasonAlignedCount / total) * 100);

    const categoryCounts: Record<ClothingCategory, number> = {
      Tops: 0,
      Bottoms: 0,
      Outerwear: 0,
      Dresses: 0,
      Shoes: 0,
      Accessories: 0,
    };

    for (const item of eligibleCloset) {
      categoryCounts[item.category] += 1;
    }

    // Estimate mix-and-match permutations across separates and dresses
    const separateCombos =
      Math.max(1, categoryCounts.Tops) *
      Math.max(1, categoryCounts.Bottoms) *
      Math.max(1, categoryCounts.Outerwear + 1);
    const dressCombos = isMen
      ? 0
      : categoryCounts.Dresses * Math.max(1, categoryCounts.Outerwear + 1);
    const outfitPermutations =
      categoryCounts.Tops > 0 && categoryCounts.Bottoms > 0
        ? separateCombos + dressCombos
        : Math.max(total, dressCombos);

    const activeCategoriesCount = Object.values(categoryCounts).filter(
      (count) => count > 0
    ).length;
    const balanceBonus = Math.min(18, activeCategoriesCount * 3);
    const synergyScore = Math.min(
      98,
      Math.round(alignedPercent * 0.78 + balanceBonus + 6)
    );

    return {
      synergyScore,
      seasonAlignedCount,
      alignedPercent,
      outfitPermutations,
      categoryCounts,
    };
  }, [eligibleCloset, user.season, isMen]);

  // Rank compatible pairing partners for the selected anchor garment
  const rankedPairings = useMemo(() => {
    if (!anchorItem) return [];

    return eligibleCloset
      .filter(
        (candidate) =>
          candidate.id !== anchorItem.id &&
          areCategoriesCompatible(anchorItem.category, candidate.category)
      )
      .map((candidate) => {
        const dist = colorDistance(anchorItem.colorHex, candidate.colorHex);
        // Reward tonal harmony (moderate contrast without harsh clash) + same season
        const seasonBonus =
          candidate.season === user.season && anchorItem.season === user.season
            ? 10
            : candidate.season === user.season
            ? 5
            : 0;
        const contrastBonus = dist >= 45 && dist <= 185 ? 8 : 2;
        const score = Math.min(
          99,
          Math.max(72, Math.round(80 + seasonBonus + contrastBonus - dist * 0.03))
        );

        const pairingReason =
          dist < 65
            ? 'Monochromatic tonal column'
            : dist <= 155
            ? 'Balanced undertone contrast'
            : 'Light-to-deep anchor pairing';

        return {
          item: candidate,
          score,
          pairingReason,
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [anchorItem, eligibleCloset, user.season]);

  // Detect missing recommended swatches in the user's season that aren't in the closet yet
  const paletteGaps = useMemo(() => {
    return seasonProfile.recommendedColors.filter((swatch) => {
      const alreadyCovered = eligibleCloset.some(
        (item) => colorDistance(item.colorHex, swatch.hex) < 55
      );
      return !alreadyCovered;
    });
  }, [seasonProfile.recommendedColors, eligibleCloset]);

  const displayedCategories: ClothingCategory[] = isMen
    ? ['Tops', 'Bottoms', 'Outerwear', 'Shoes', 'Accessories']
    : ['Tops', 'Bottoms', 'Outerwear', 'Dresses', 'Shoes', 'Accessories'];

  const handleSendPairToRack = (partner: ClosetItem) => {
    if (!anchorItem) return;
    addRackItem({
      name: anchorItem.name,
      category: anchorItem.category,
      colorName: anchorItem.colorName,
      colorHex: anchorItem.colorHex,
      imageUrl: anchorItem.imageUrl,
      gender: user.gender,
      picked: true,
      source: 'closet',
    });
    addRackItem({
      name: partner.name,
      category: partner.category,
      colorName: partner.colorName,
      colorHex: partner.colorHex,
      imageUrl: partner.imageUrl,
      gender: user.gender,
      picked: true,
      source: 'closet',
    });
    showToast(`Added "${anchorItem.name}" + "${partner.name}" to your rack`);
  };

  const handleTryOnPiece = (item: ClosetItem) => {
    setActiveTryOnGarment({
      name: item.name,
      imageUrl: item.imageUrl,
      colorHex: item.colorHex,
    });
    showToast(`Loaded "${item.name}" into Virtual Try-On`);
    navigate('/dashboard/virtual-try-on');
  };

  return (
    <div className="space-y-6">
      {/* 1. Top Synergy Overview Banner & 3 KPI Cards */}
      <Card className="bg-gradient-to-br from-white via-[#F8F6F2] to-[#EEE9F6]/55 dark:from-[#252529] dark:via-[#222226] dark:to-[#2E293D]/40">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">
                <Compass className="h-3.5 w-3.5" />
                Capsule Mixability Engine
              </Badge>
              <Badge variant="beige">{user.subSeason}</Badge>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
              Closet Synergy & Pairing Matrix
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-[#666666] dark:text-[#A1A1AA] sm:text-sm">
              Measure how effortlessly your {eligibleCloset.length} wardrobe pieces
              interlock across categories and pinpoint high-impact seasonal
              shades to unlock new outfits.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl border border-[#E5DFD5] bg-white px-4 py-3 text-center dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#858585]">
                Synergy Score
              </p>
              <p className="mt-0.5 font-serif text-2xl font-bold text-[#8570B5]">
                {synergyStats.synergyScore}%
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5DFD5] bg-white px-4 py-3 text-center dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#858585]">
                Combinations
              </p>
              <p className="mt-0.5 font-serif text-2xl font-bold text-[#252525] dark:text-[#F5F3EF]">
                {synergyStats.outfitPermutations}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5DFD5] bg-white px-4 py-3 text-center dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#858585]">
                {user.season} Fit
              </p>
              <p className="mt-0.5 font-serif text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {synergyStats.alignedPercent}%
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* 2. Interactive Anchor Garment Pairing Explorer */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Choose Anchor Garment from Virtual Closet */}
        <Card className="space-y-4 lg:col-span-5">
          <div>
            <h3 className="font-serif text-lg font-semibold">
              1. Pick an Anchor Piece
            </h3>
            <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
              Select any garment from your Virtual Closet to rank its best
              mix-and-match partners.
            </p>
          </div>

          <div className="max-h-[430px] space-y-2.5 overflow-y-auto pr-1">
            {eligibleCloset.map((item) => {
              const isSelected = anchorItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedAnchorId(item.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                    isSelected
                      ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/55 dark:border-[#9D88CE] dark:bg-[#2E293D]/55'
                      : 'border-[#E5DFD5] bg-[#F8F6F2] hover:border-[#8570B5]/60 dark:border-[#323238] dark:bg-[#1E1E22]'
                  }`}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-[#252525] dark:text-[#F5F3EF]">
                        {item.name}
                      </p>
                      <Badge variant="default">{item.category}</Badge>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-[#666666] dark:text-[#A1A1AA]">
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      <span>{item.colorName}</span>
                      <span>·</span>
                      <span>{item.season}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Right: Ranked Pairing Partners for Selected Anchor */}
        <Card className="space-y-4 lg:col-span-7">
          {anchorItem ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD5] pb-3 dark:border-[#323238]">
                <div className="flex items-center gap-3">
                  <img
                    src={anchorItem.imageUrl}
                    alt={anchorItem.name}
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8570B5]">
                      Best Matches For
                    </p>
                    <h3 className="font-serif text-lg font-semibold">
                      {anchorItem.name}
                    </h3>
                  </div>
                </div>

                <Badge variant="violet">
                  {rankedPairings.length} Compatible Partners
                </Badge>
              </div>

              {rankedPairings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D6CEC0] bg-[#F8F6F2] p-8 text-center dark:border-[#383840] dark:bg-[#1E1E22]">
                  <Shirt className="mx-auto h-7 w-7 text-[#8570B5]" />
                  <p className="mt-2 text-sm font-medium">
                    Add pieces in complementary categories to unlock pairings.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {rankedPairings.map(({ item, score, pairingReason }) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between space-y-3 rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2]/80 p-3.5 dark:border-[#323238] dark:bg-[#1E1E22]"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-16 w-16 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <Badge variant="violet">{score}% Synergy</Badge>
                            <span className="text-[11px] text-[#858585]">
                              {item.category}
                            </span>
                          </div>
                          <p className="truncate text-sm font-semibold">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                            {pairingReason}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleSendPairToRack(item)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Rack Pair
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => handleTryOnPiece(item)}
                        >
                          <Layers className="h-3.5 w-3.5 text-[#8570B5]" />
                          Try On
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="py-10 text-center text-sm text-[#858585]">
              Add garments in Virtual Closet to inspect pairing synergy.
            </p>
          )}
        </Card>
      </div>

      {/* 3. Bottom: Category Distribution & Palette Gap Recommendations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Category Coverage Bars */}
        <Card className="space-y-4 lg:col-span-6">
          <div>
            <h3 className="font-serif text-lg font-semibold">
              Wardrobe Category Balance
            </h3>
            <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
              Balanced capsules aim for a 60% neutral base, 30% core layers, and
              10% statement accents.
            </p>
          </div>

          <div className="space-y-3">
            {displayedCategories.map((cat) => {
              const count = synergyStats.categoryCounts[cat] || 0;
              const widthPercent = Math.min(
                100,
                Math.round((count / Math.max(1, eligibleCloset.length)) * 220)
              );
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span>{cat}</span>
                    <span className="text-[#858585]">
                      {count} {count === 1 ? 'piece' : 'pieces'}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E9E1D5] dark:bg-[#323238]">
                    <div
                      className="h-full rounded-full bg-[#8570B5] transition-all duration-300"
                      style={{ width: `${widthPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* High-Impact Seasonal Palette Gaps */}
        <Card className="flex flex-col justify-between space-y-4 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-semibold">
                  {user.subSeason} Palette Opportunities
                </h3>
                <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                  Recommended swatches not yet represented in your Virtual
                  Closet.
                </p>
              </div>
              <Sparkles className="h-4 w-4 text-[#8570B5]" />
            </div>

            {paletteGaps.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Every signature swatch in {user.subSeason} is already covered
                  in your Virtual Closet!
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {paletteGaps.slice(0, 4).map((swatch) => (
                  <div
                    key={swatch.hex}
                    className="flex items-center gap-3 rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 dark:border-[#323238] dark:bg-[#1E1E22]"
                  >
                    <span
                      className="h-9 w-9 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">
                        {swatch.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#858585]">
                        {swatch.hex} · {swatch.role}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD5] pt-3 dark:border-[#323238]">
            <span className="text-xs text-[#666666] dark:text-[#A1A1AA]">
              Shopping for one of these tones?
            </span>
            <Link to="/dashboard/smart-shop-scanner">
              <Button variant="primary" size="sm">
                <ShoppingBag className="h-3.5 w-3.5" />
                Verify in Smart Shop Scanner
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};