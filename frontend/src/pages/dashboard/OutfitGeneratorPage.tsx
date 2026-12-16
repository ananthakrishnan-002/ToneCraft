import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Layers,
  RefreshCw,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { OutfitRack } from '../../components/OutfitRack';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES } from '../../data/demoData';
import { Outfit, OutfitOccasion } from '../../types';

const OCCASIONS: OutfitOccasion[] = [
  'All',
  'Casual',
  'Office',
  'Party',
  'Travel',
];

const LOOK_TITLES_BY_OCCASION: Record<
  Exclude<OutfitOccasion, 'All'>,
  string[]
> = {
  Casual: [
    'Sunlit Tonal Layers',
    'Weekend Gallery Capsule',
    'Relaxed Heritage Edit',
  ],
  Office: [
    'Modern Atelier Tailoring',
    'Structured Studio Smart',
    'Refined Executive Harmony',
  ],
  Party: [
    'Evening Luminance Set',
    'Twilight Occasion Drape',
    'Curated Dinner Silhouette',
  ],
  Travel: [
    'Effortless Transit Capsule',
    'Three-Day City Itinerary',
    'Crease-Free Departure Look',
  ],
};

export const OutfitGeneratorPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    closetItems,
    activeRack,
    outfits,
    toggleSaveOutfit,
    addOutfit,
    setActiveTryOnGarment,
    showToast,
  } = useToneCraft();

  const isMen = user.gender === 'men';

  // Filter states for the lookbook grid
  const [selectedOccasion, setSelectedOccasion] =
    useState<OutfitOccasion>('All');
  const [onlySaved, setOnlySaved] = useState(false);

  // Composer state for "Generate Look" / "Regenerate"
  const [composerOccasion, setComposerOccasion] =
    useState<Exclude<OutfitOccasion, 'All'>>('Office');
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [generatedLook, setGeneratedLook] = useState<Omit<
    Outfit,
    'id'
  > | null>(null);
  const [justSavedGenerated, setJustSavedGenerated] = useState(false);

  // Gender-safe closet pool (excludes dresses/blouses when gender === 'men')
  const eligibleCloset = useMemo(() => {
    if (!isMen) return closetItems;
    return closetItems.filter(
      (item) =>
        item.gender !== 'women' &&
        item.category !== 'Dresses' &&
        !/dress|blouse|skirt/i.test(item.name)
    );
  }, [closetItems, isMen]);

  // Build a fresh outfit combination from picked rack items + closet pieces
  const buildCombination = (
    occasion: Exclude<OutfitOccasion, 'All'>,
    seed: number
  ): Omit<Outfit, 'id'> => {
    const pickedRack = activeRack.filter((item) =>
      isMen
        ? item.picked &&
          item.category !== 'Dresses' &&
          !/dress|blouse|skirt/i.test(item.name)
        : item.picked
    );

    const pool = eligibleCloset.length > 0 ? eligibleCloset : closetItems;
    const rotatedPool = pool.map(
      (_, idx) => pool[(idx + seed) % pool.length]
    );

    const chosenNames: string[] = [];
    const chosenHexes: string[] = [];
    let leadImage = rotatedPool[0]?.imageUrl || '';
    let leadColor = rotatedPool[0]?.colorHex || '#8570B5';

    // Prioritize up to 2 picked items from the active rack
    for (const rackPiece of pickedRack.slice(0, 2)) {
      if (!chosenNames.includes(rackPiece.name)) {
        chosenNames.push(rackPiece.name);
        chosenHexes.push(rackPiece.colorHex);
        if (!leadImage) {
          leadImage = rackPiece.imageUrl;
          leadColor = rackPiece.colorHex;
        }
      }
    }

    // Fill remaining slots up to 4 pieces from the Virtual Closet
    for (const piece of rotatedPool) {
      if (chosenNames.length >= 4) break;
      if (!chosenNames.includes(piece.name)) {
        chosenNames.push(piece.name);
        chosenHexes.push(piece.colorHex);
        if (!leadImage) {
          leadImage = piece.imageUrl;
          leadColor = piece.colorHex;
        }
      }
    }

    // Fallback swatches from the user's seasonal profile if fewer than 3 colors
    const seasonSwatches = SEASON_PROFILES[user.season].recommendedColors;
    while (chosenHexes.length < 3) {
      const fallback =
        seasonSwatches[chosenHexes.length % seasonSwatches.length];
      chosenHexes.push(fallback.hex);
    }

    const titleChoices = LOOK_TITLES_BY_OCCASION[occasion];
    const generatedName = `${user.season} ${
      titleChoices[seed % titleChoices.length]
    }`;

    const harmonyScore = Math.min(98, 91 + ((seed * 3 + chosenNames.length) % 7));

    return {
      name: generatedName,
      occasion,
      season: user.season,
      gender: user.gender,
      items: chosenNames,
      paletteHexes: chosenHexes.slice(0, 4),
      harmonyScore,
      saved: true,
      previewImageUrl: leadImage,
      note: `Built around ${user.subSeason} (${user.undertone} undertone) using ${
        pickedRack.length > 0
          ? `${pickedRack.length} picked rack item(s)`
          : 'your Virtual Closet staples'
      }.`,
    };
  };

  // Trigger Generate Look or Regenerate
  const handleGenerateLook = (
    targetOccasion: Exclude<OutfitOccasion, 'All'> = composerOccasion
  ) => {
    const nextSeed = shuffleSeed + 1;
    setShuffleSeed(nextSeed);
    setComposerOccasion(targetOccasion);
    const nextLook = buildCombination(targetOccasion, nextSeed);
    setGeneratedLook(nextLook);
    setJustSavedGenerated(false);
    showToast(`Generated "${nextLook.name}" (${nextLook.harmonyScore}% match)`);
  };

  const handleSaveGeneratedLook = () => {
    if (!generatedLook || justSavedGenerated) return;
    addOutfit(generatedLook);
    setJustSavedGenerated(true);
  };

  const handleTryOnOutfit = (outfit: {
    name: string;
    previewImageUrl: string;
    paletteHexes: string[];
  }) => {
    setActiveTryOnGarment({
      name: outfit.name,
      imageUrl: outfit.previewImageUrl,
      colorHex: outfit.paletteHexes[0] || '#8570B5',
    });
    showToast(`Loaded "${outfit.name}" into Virtual Try-On`);
    navigate('/dashboard/virtual-try-on');
  };

  // Filtered lookbook outfits
  const visibleOutfits = useMemo(() => {
    return outfits.filter((outfit) => {
      if (isMen && outfit.gender === 'women') return false;
      if (selectedOccasion !== 'All' && outfit.occasion !== selectedOccasion) {
        return false;
      }
      if (onlySaved && !outfit.saved) return false;
      return true;
    });
  }, [outfits, isMen, selectedOccasion, onlySaved]);

  return (
    <div className="space-y-6">
      {/* 1. Embedded Compact Outfit Rack */}
      <OutfitRack compact />

      {/* 2. Interactive Look Composer Banner */}
      <Card className="space-y-5 bg-gradient-to-br from-white via-[#F8F6F2] to-[#EEE9F6]/55 dark:from-[#252529] dark:via-[#222226] dark:to-[#2E293D]/40">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">
                <Sparkles className="h-3.5 w-3.5" />
                Capsule Look Composer
              </Badge>
              <Badge variant="beige">{user.subSeason}</Badge>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
              Generate Seasonal Combinations
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-[#666666] dark:text-[#A1A1AA] sm:text-sm">
              Pair picked items from your rack with high-harmony pieces in your
              Virtual Closet, then save or preview them in Virtual Try-On.
            </p>
          </div>

          {/* Occasion Selector + Generate Look Button */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Target occasion for generated look"
              value={composerOccasion}
              onChange={(e) =>
                setComposerOccasion(
                  e.target.value as Exclude<OutfitOccasion, 'All'>
                )
              }
              className="rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm font-medium text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
            >
              {(['Casual', 'Office', 'Party', 'Travel'] as const).map((occ) => (
                <option key={occ} value={occ}>
                  Occasion: {occ}
                </option>
              ))}
            </select>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => handleGenerateLook(composerOccasion)}
            >
              <Sparkles className="h-4 w-4" />
              {generatedLook ? 'Regenerate Look' : 'Generate Look'}
            </Button>
          </div>
        </div>

        {/* Active Generated Look Preview Card */}
        {generatedLook && (
          <div className="grid grid-cols-1 gap-5 rounded-2xl border border-[#8570B5]/40 bg-white p-4 shadow-xs dark:border-[#9D88CE]/40 dark:bg-[#1E1E22] md:grid-cols-12">
            <div className="overflow-hidden rounded-xl bg-[#E9E1D5] md:col-span-4">
              <img
                src={generatedLook.previewImageUrl}
                alt={generatedLook.name}
                className="h-52 w-full object-cover md:h-full"
              />
            </div>

            <div className="flex flex-col justify-between space-y-4 md:col-span-8">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="violet">
                      {generatedLook.harmonyScore}% Harmony
                    </Badge>
                    <Badge variant="default">{generatedLook.occasion}</Badge>
                    <Badge variant="beige">{generatedLook.season}</Badge>
                  </div>

                  {/* Palette Dots */}
                  <div className="flex items-center gap-1.5">
                    {generatedLook.paletteHexes.map((hex, index) => (
                      <span
                        key={`${hex}-${index}`}
                        title={hex}
                        className="h-5 w-5 rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <h3 className="font-serif text-xl font-semibold">
                  {generatedLook.name}
                </h3>

                {generatedLook.note && (
                  <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                    {generatedLook.note}
                  </p>
                )}

                {/* Piece Breakdown */}
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                    Curated Pieces ({generatedLook.items.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {generatedLook.items.map((piece) => (
                      <span
                        key={piece}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DFD5] bg-[#F8F6F2] px-2.5 py-1 text-xs font-medium dark:border-[#323238] dark:bg-[#252529]"
                      >
                        <Shirt className="h-3 w-3 text-[#8570B5]" />
                        {piece}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Save / Regenerate / Try On Actions */}
              <div className="flex flex-wrap items-center gap-2.5 border-t border-[#E5DFD5] pt-3 dark:border-[#323238]">
                <Button
                  type="button"
                  variant={justSavedGenerated ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={handleSaveGeneratedLook}
                >
                  {justSavedGenerated ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Saved to Lookbook
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-3.5 w-3.5" />
                      Save Look
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerateLook(composerOccasion)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleTryOnOutfit(generatedLook)}
                >
                  <Layers className="h-3.5 w-3.5 text-[#8570B5]" />
                  Try On
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* 3. Occasion Filter Tabs & Saved Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {OCCASIONS.map((occasion) => {
            const active = selectedOccasion === occasion;
            return (
              <button
                key={occasion}
                type="button"
                onClick={() => setSelectedOccasion(occasion)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#8570B5] text-white shadow-xs'
                    : 'border border-[#DDD5C8] bg-white text-[#555555] hover:border-[#8570B5] dark:border-[#383840] dark:bg-[#252529] dark:text-[#A1A1AA]'
                }`}
              >
                {occasion}
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant={onlySaved ? 'secondary' : 'outline'}
          size="sm"
          onClick={() => setOnlySaved((prev) => !prev)}
        >
          <Bookmark className="h-3.5 w-3.5" />
          {onlySaved ? 'Showing Saved Looks' : 'Saved Looks Only'}
        </Button>
      </div>

      {/* 4. Outfit Lookbook Grid */}
      {visibleOutfits.length === 0 ? (
        <Card className="py-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#8570B5]" />
          <h3 className="mt-3 font-serif text-xl font-semibold">
            No outfits match this filter
          </h3>
          <p className="mt-1 text-xs text-[#858585] dark:text-[#A1A1AA]">
            Switch back to All occasions or click Generate Look above to create
            a new combination.
          </p>
          <div className="mt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedOccasion('All');
                setOnlySaved(false);
              }}
            >
              Reset Filters
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleOutfits.map((outfit) => (
            <Card
              key={outfit.id}
              padding="none"
              hover
              className="flex flex-col overflow-hidden"
            >
              {/* Preview Image */}
              <div className="relative h-56 w-full overflow-hidden bg-[#E9E1D5] dark:bg-[#18181B]">
                <img
                  src={outfit.previewImageUrl}
                  alt={outfit.name}
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
                <div className="absolute left-3 top-3 flex items-center gap-1.5">
                  <Badge variant="violet">{outfit.harmonyScore}% Match</Badge>
                  <Badge variant="default">{outfit.occasion}</Badge>
                </div>

                {/* Palette Dots Overlay */}
                <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 shadow-xs backdrop-blur-xs">
                  {outfit.paletteHexes.map((hex, index) => (
                    <span
                      key={`${outfit.id}-${hex}-${index}`}
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </div>

              {/* Card Details */}
              <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#858585]">
                    <span>{outfit.season} Palette</span>
                    <span>{outfit.items.length} Pieces</span>
                  </div>

                  <h3 className="font-serif text-xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
                    {outfit.name}
                  </h3>

                  {outfit.note && (
                    <p className="text-xs leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
                      {outfit.note}
                    </p>
                  )}

                  <ul className="space-y-1 border-t border-[#E5DFD5] pt-2.5 text-xs text-[#555555] dark:border-[#323238] dark:text-[#D4D4D8]">
                    {outfit.items.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8570B5]" />
                        <span className="truncate">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Save / Regenerate / Try On Footer */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <Button
                    type="button"
                    variant={outfit.saved ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => {
                      toggleSaveOutfit(outfit.id);
                      showToast(
                        outfit.saved
                          ? `Removed "${outfit.name}" from saved looks`
                          : `Saved "${outfit.name}"`,
                        'info'
                      );
                    }}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        outfit.saved ? 'fill-[#8570B5] text-[#8570B5]' : ''
                      }`}
                    />
                    {outfit.saved ? 'Saved' : 'Save'}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleGenerateLook(outfit.occasion)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Remix
                  </Button>

                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => handleTryOnOutfit(outfit)}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Try On
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};