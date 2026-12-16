import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  Copy,
  Layers,
  Palette,
  PieChart,
  Plus,
  Shirt,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES } from '../../data/demoData';
import { ClosetItem, ClothingCategory, Season } from '../../types';

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

const ALL_CATEGORIES: ClothingCategory[] = [
  'Tops',
  'Bottoms',
  'Outerwear',
  'Dresses',
  'Shoes',
  'Accessories',
];

export const AnalyticsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    closetItems,
    activeRack,
    outfits,
    trips,
    addRackItem,
    setActiveTryOnGarment,
    showToast,
  } = useToneCraft();

  const isMen = user.gender === 'men';
  const seasonProfile = SEASON_PROFILES[user.season];

  // Scope filter: inspect entire gender-eligible wardrobe or only user.season pieces
  const [scope, setScope] = useState<'all' | 'my-season'>('all');
  const [copiedHex, setCopiedHex] = useState<string>('');

  // Enforce gender rules so Men's analytics exclude dresses and women's blouses
  const genderEligibleCloset = useMemo(() => {
    if (!isMen) return closetItems;
    return closetItems.filter(
      (item) =>
        item.gender !== 'women' &&
        item.category !== 'Dresses' &&
        !/dress|blouse|skirt/i.test(item.name)
    );
  }, [closetItems, isMen]);

  const scopedItems = useMemo(() => {
    if (scope === 'my-season') {
      return genderEligibleCloset.filter((item) => item.season === user.season);
    }
    return genderEligibleCloset;
  }, [genderEligibleCloset, scope, user.season]);

  // Core KPI calculations
  const metrics = useMemo(() => {
    const totalGarments = scopedItems.length;
    const totalWears = scopedItems.reduce(
      (sum, item) => sum + (item.wearCount || 0),
      0
    );
    const avgWearsPerPiece =
      totalGarments === 0
        ? '0.0'
        : (totalWears / totalGarments).toFixed(1);

    const seasonAlignedTotal = genderEligibleCloset.filter(
      (item) => item.season === user.season
    ).length;
    const paletteAlignmentPercent =
      genderEligibleCloset.length === 0
        ? 0
        : Math.round(
            (seasonAlignedTotal / genderEligibleCloset.length) * 100
          );

    const eligibleOutfits = outfits.filter((o) =>
      isMen ? o.gender !== 'women' : true
    );
    const avgHarmonyScore =
      eligibleOutfits.length === 0
        ? 94
        : Math.round(
            eligibleOutfits.reduce((sum, o) => sum + o.harmonyScore, 0) /
              eligibleOutfits.length
          );

    const pickedRackCount = activeRack.filter((r) => r.picked).length;

    return {
      totalGarments,
      totalWears,
      avgWearsPerPiece,
      paletteAlignmentPercent,
      seasonAlignedTotal,
      avgHarmonyScore,
      eligibleOutfitsCount: eligibleOutfits.length,
      pickedRackCount,
    };
  }, [scopedItems, genderEligibleCloset, user.season, outfits, isMen, activeRack]);

  // Seasonal distribution across Spring, Summer, Autumn, Winter
  const seasonBreakdown = useMemo(() => {
    const total = Math.max(1, genderEligibleCloset.length);
    return SEASONS.map((season) => {
      const items = genderEligibleCloset.filter((i) => i.season === season);
      const wears = items.reduce((sum, i) => sum + (i.wearCount || 0), 0);
      const percent = Math.round((items.length / total) * 100);
      return {
        season,
        subSeason: SEASON_PROFILES[season].subSeason,
        count: items.length,
        wears,
        percent,
        accentHex: SEASON_PROFILES[season].recommendedColors[1]?.hex || '#8570B5',
      };
    });
  }, [genderEligibleCloset]);

  // Category breakdown (count + total wears)
  const categoryBreakdown = useMemo(() => {
    const categories = isMen
      ? ALL_CATEGORIES.filter((cat) => cat !== 'Dresses')
      : ALL_CATEGORIES;

    const maxWears = Math.max(
      1,
      ...categories.map((cat) =>
        scopedItems
          .filter((i) => i.category === cat)
          .reduce((sum, i) => sum + (i.wearCount || 0), 0)
      )
    );

    return categories.map((category) => {
      const items = scopedItems.filter((i) => i.category === category);
      const wears = items.reduce((sum, i) => sum + (i.wearCount || 0), 0);
      const barPercent = Math.round((wears / maxWears) * 100);
      return {
        category,
        count: items.length,
        wears,
        barPercent,
      };
    });
  }, [scopedItems, isMen]);

  // Dominant color frequencies in the scoped wardrobe
  const colorFrequency = useMemo(() => {
    const grouped = new Map<
      string,
      { hex: string; name: string; count: number; wears: number }
    >();

    for (const item of scopedItems) {
      const key = item.colorHex.toUpperCase();
      const existing = grouped.get(key);
      if (existing) {
        existing.count += 1;
        existing.wears += item.wearCount || 0;
      } else {
        grouped.set(key, {
          hex: key,
          name: item.colorName,
          count: 1,
          wears: item.wearCount || 0,
        });
      }
    }

    return Array.from(grouped.values()).sort(
      (a, b) => b.wears - a.wears || b.count - a.count
    );
  }, [scopedItems]);

  // Top-worn staples vs. underutilized pieces to rotate into this week's rack
  const { mostWornItems, underutilizedItems } = useMemo(() => {
    const sortedDesc = [...scopedItems].sort(
      (a, b) => (b.wearCount || 0) - (a.wearCount || 0)
    );
    const sortedAsc = [...scopedItems].sort(
      (a, b) => (a.wearCount || 0) - (b.wearCount || 0)
    );

    return {
      mostWornItems: sortedDesc.slice(0, 3),
      underutilizedItems: sortedAsc.slice(0, 3),
    };
  }, [scopedItems]);

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      // Ignore clipboard permission errors in sandboxed contexts
    }
    setCopiedHex(hex);
    showToast(`Copied ${hex} to clipboard`);
    window.setTimeout(() => setCopiedHex(''), 1800);
  };

  const handleStageOnRack = (item: ClosetItem) => {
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

  const handleTryOn = (item: ClosetItem) => {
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
      {/* 1. Editorial Header & Scope Toggle */}
      <Card className="flex flex-col justify-between gap-4 bg-gradient-to-br from-white via-[#F8F6F2] to-[#EEE9F6]/55 dark:from-[#252529] dark:via-[#222226] dark:to-[#2E293D]/40 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="violet">
              <BarChart3 className="h-3.5 w-3.5" />
              Wardrobe Intelligence
            </Badge>
            <Badge variant="beige">{user.subSeason}</Badge>
          </div>
          <h2 className="font-serif text-2xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
            Palette & Utilization Analytics
          </h2>
          <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
            Track wear frequency, seasonal palette alignment, and underused
            pieces across your {isMen ? 'menswear' : 'womenswear'} rotation.
          </p>
        </div>

        {/* All Wardrobe vs. My Season Toggle */}
        <div className="inline-flex shrink-0 rounded-xl border border-[#DDD5C8] bg-white p-1 dark:border-[#383840] dark:bg-[#1E1E22]">
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              scope === 'all'
                ? 'bg-[#8570B5] text-white shadow-xs'
                : 'text-[#666666] dark:text-[#A1A1AA]'
            }`}
          >
            All Wardrobe ({genderEligibleCloset.length})
          </button>
          <button
            type="button"
            onClick={() => setScope('my-season')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              scope === 'my-season'
                ? 'bg-[#8570B5] text-white shadow-xs'
                : 'text-[#666666] dark:text-[#A1A1AA]'
            }`}
          >
            {user.season} Only ({metrics.seasonAlignedTotal})
          </button>
        </div>
      </Card>

      {/* 2. Top 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
              {user.season} Alignment
            </p>
            <p className="font-serif text-3xl font-bold text-[#8570B5]">
              {metrics.paletteAlignmentPercent}%
            </p>
            <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
              {metrics.seasonAlignedTotal} of {genderEligibleCloset.length}{' '}
              garments match
            </p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEE9F6] text-[#8570B5] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
            <Palette className="h-5 w-5" />
          </span>
        </Card>

        <Card className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
              Total Logged Wears
            </p>
            <p className="font-serif text-3xl font-bold text-[#252525] dark:text-[#F5F3EF]">
              {metrics.totalWears}
            </p>
            <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
              {metrics.avgWearsPerPiece} avg wears / garment
            </p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEE9F6] text-[#8570B5] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
            <TrendingUp className="h-5 w-5" />
          </span>
        </Card>

        <Card className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
              Avg Outfit Harmony
            </p>
            <p className="font-serif text-3xl font-bold text-emerald-600 dark:text-emerald-400">
              {metrics.avgHarmonyScore}%
            </p>
            <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
              Across {metrics.eligibleOutfitsCount} lookbook sets
            </p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEE9F6] text-[#8570B5] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
            <Award className="h-5 w-5" />
          </span>
        </Card>

        <Card className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
              Active Staging
            </p>
            <p className="font-serif text-3xl font-bold text-[#252525] dark:text-[#F5F3EF]">
              {metrics.pickedRackCount} Picked
            </p>
            <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
              {trips.length} capsule {trips.length === 1 ? 'trip' : 'trips'}{' '}
              planned
            </p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEE9F6] text-[#8570B5] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
            <PieChart className="h-5 w-5" />
          </span>
        </Card>
      </div>

      {/* 3. Seasonal Palette Breakdown & Category Wear Bars */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Seasonal Breakdown */}
        <Card className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-lg font-semibold">
                Seasonal Palette Breakdown
              </h3>
              <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                Share of garments and total wears by color season.
              </p>
            </div>
            <Badge variant="violet">Target: {user.season}</Badge>
          </div>

          <div className="space-y-3.5">
            {seasonBreakdown.map((row) => {
              const isTargetSeason = row.season === user.season;
              return (
                <div
                  key={row.season}
                  className={`rounded-2xl border p-3.5 ${
                    isTargetSeason
                      ? 'border-[#8570B5] bg-[#EEE9F6]/40 dark:border-[#9D88CE] dark:bg-[#2E293D]/40'
                      : 'border-[#E5DFD5] bg-[#F8F6F2] dark:border-[#323238] dark:bg-[#1E1E22]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: row.accentHex }}
                      />
                      <span className="font-semibold">{row.season}</span>
                      {isTargetSeason && (
                        <Badge variant="violet">Your Season</Badge>
                      )}
                    </div>
                    <span className="font-medium text-[#666666] dark:text-[#A1A1AA]">
                      {row.count} {row.count === 1 ? 'piece' : 'pieces'} ·{' '}
                      {row.wears} wears ({row.percent}%)
                    </span>
                  </div>

                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E5DFD5] dark:bg-[#323238]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(row.percent, row.count > 0 ? 8 : 0)}%`,
                        backgroundColor: isTargetSeason
                          ? '#8570B5'
                          : row.accentHex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Right: Category Wear Utilization */}
        <Card className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-lg font-semibold">
                Category Wear Utilization
              </h3>
              <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                Compare garment count against real-world wear frequency.
              </p>
            </div>
            <Shirt className="h-4 w-4 text-[#8570B5]" />
          </div>

          <div className="space-y-3.5">
            {categoryBreakdown.map((row) => (
              <div key={row.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#252525] dark:text-[#F5F3EF]">
                    {row.category}
                  </span>
                  <span className="text-[#666666] dark:text-[#A1A1AA]">
                    {row.count} {row.count === 1 ? 'item' : 'items'} ·{' '}
                    <strong className="text-[#8570B5]">{row.wears} wears</strong>
                  </span>
                </div>

                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E9E1D5] dark:bg-[#323238]">
                  <div
                    className="h-full rounded-full bg-[#8570B5] transition-all duration-300"
                    style={{
                      width: `${Math.max(
                        row.barPercent,
                        row.wears > 0 ? 6 : 0
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 4. Dominant Closet Color Swatches */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-semibold">
              Most-Worn Wardrobe Tones
            </h3>
            <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
              Ranked by total wear count. Click any swatch to copy its HEX code.
            </p>
          </div>
          <Badge variant="beige">
            Metals: {seasonProfile.metals.slice(0, 2).join(' · ')}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {colorFrequency.map((swatch) => {
            const isCopied = copiedHex === swatch.hex;
            return (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => handleCopyHex(swatch.hex)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] text-left transition hover:border-[#8570B5] dark:border-[#323238] dark:bg-[#1E1E22]"
              >
                <div
                  className="flex h-16 w-full items-end justify-end p-2"
                  style={{ backgroundColor: swatch.hex }}
                >
                  <span className="rounded-lg bg-white/90 p-1 text-[#252525] opacity-85 shadow-xs group-hover:opacity-100">
                    {isCopied ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </span>
                </div>
                <div className="space-y-0.5 p-2.5">
                  <p className="truncate text-xs font-semibold">{swatch.name}</p>
                  <p className="font-mono text-[10px] text-[#858585]">
                    {swatch.hex}
                  </p>
                  <p className="text-[11px] font-medium text-[#8570B5]">
                    {swatch.wears} wears · {swatch.count}{' '}
                    {swatch.count === 1 ? 'pc' : 'pcs'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 5. Most-Worn Staples vs. Underutilized Pieces Leaderboard */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Most-Worn Staples */}
        <Card className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-lg font-semibold">
                Most-Worn Wardrobe Staples
              </h3>
              <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                Your highest-rotation pieces anchoring daily outfits.
              </p>
            </div>
            <Badge variant="success">Top Rotation</Badge>
          </div>

          <div className="space-y-3">
            {mostWornItems.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 dark:border-[#323238] dark:bg-[#1E1E22]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#8570B5] text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                      {item.category} · {item.colorName}
                    </p>
                  </div>
                </div>

                <Badge variant="violet">{item.wearCount} wears</Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* Underutilized Pieces to Restyle */}
        <Card className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-lg font-semibold">
                Underutilized Pieces to Restyle
              </h3>
              <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                Stage low-wear items on your rack or test new pairings in
                Try-On.
              </p>
            </div>
            <Sparkles className="h-4 w-4 text-[#8570B5]" />
          </div>

          <div className="space-y-3">
            {underutilizedItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 dark:border-[#323238] dark:bg-[#1E1E22]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                      {item.wearCount} wears · {item.season}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleStageOnRack(item)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Rack
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleTryOn(item)}
                  >
                    <Layers className="h-3.5 w-3.5 text-[#8570B5]" />
                    Try On
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};