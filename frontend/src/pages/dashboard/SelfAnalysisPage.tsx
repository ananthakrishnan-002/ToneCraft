import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  RotateCcw,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { ImageUploadBox } from '../../components/ImageUploadBox';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES, STUDIO_IMAGES } from '../../data/demoData';
import { Season, Undertone } from '../../types';

interface SubSeasonOption {
  name: string;
  season: Season;
  undertone: Undertone;
  traits: string;
  drapeHex: string;
}

// 12 sub-season presets organized by temperature, value, and chroma
const TWELVE_SUB_SEASONS: SubSeasonOption[] = [
  {
    name: 'Light Spring',
    season: 'Spring',
    undertone: 'Warm',
    traits: 'Warm · Light · Delicate',
    drapeHex: '#F6B27A',
  },
  {
    name: 'Warm Spring',
    season: 'Spring',
    undertone: 'Warm',
    traits: 'Warm · Golden · Clear',
    drapeHex: '#F26B5B',
  },
  {
    name: 'Bright Spring',
    season: 'Spring',
    undertone: 'Warm',
    traits: 'Warm · Vivid · High Clarity',
    drapeHex: '#4CB5AB',
  },
  {
    name: 'Light Summer',
    season: 'Summer',
    undertone: 'Cool',
    traits: 'Cool · Light · Powdery',
    drapeHex: '#9D8EC7',
  },
  {
    name: 'Cool Summer',
    season: 'Summer',
    undertone: 'Cool',
    traits: 'Cool · Blended · Serene',
    drapeHex: '#637FA3',
  },
  {
    name: 'Soft Summer',
    season: 'Summer',
    undertone: 'Cool',
    traits: 'Cool · Muted · Dusty',
    drapeHex: '#C996A1',
  },
  {
    name: 'Soft Autumn',
    season: 'Autumn',
    undertone: 'Warm',
    traits: 'Warm · Muted · Earthy',
    drapeHex: '#B98E62',
  },
  {
    name: 'Warm Autumn',
    season: 'Autumn',
    undertone: 'Warm',
    traits: 'Warm · Rich · Spiced',
    drapeHex: '#B55B3A',
  },
  {
    name: 'Deep Autumn',
    season: 'Autumn',
    undertone: 'Warm',
    traits: 'Warm · Deep · Grounded',
    drapeHex: '#4A3224',
  },
  {
    name: 'Deep Winter',
    season: 'Winter',
    undertone: 'Cool',
    traits: 'Cool · Deep · Dramatic',
    drapeHex: '#182848',
  },
  {
    name: 'Cool Winter',
    season: 'Winter',
    undertone: 'Cool',
    traits: 'Cool · Crisp · High Contrast',
    drapeHex: '#234FA3',
  },
  {
    name: 'Bright Winter',
    season: 'Winter',
    undertone: 'Cool',
    traits: 'Cool · Icy · Saturated',
    drapeHex: '#A81D46',
  },
];

// Curated fabric draping swatches spanning Warm, Cool, Muted, and Vivid tones
const DRAPING_SWATCHES = [
  { name: 'Warm Ivory', hex: '#F3ECE0', season: 'Autumn' as Season },
  { name: 'Optic White', hex: '#FAFAFA', season: 'Winter' as Season },
  { name: 'Toasted Camel', hex: '#B98E62', season: 'Autumn' as Season },
  { name: 'Terracotta Rust', hex: '#B55B3A', season: 'Autumn' as Season },
  { name: 'Olive Moss', hex: '#6D7A47', season: 'Autumn' as Season },
  { name: 'Apricot Coral', hex: '#F26B5B', season: 'Spring' as Season },
  { name: 'Dusty Rose', hex: '#C996A1', season: 'Summer' as Season },
  { name: 'Muted Violet', hex: '#8570B5', season: 'Summer' as Season },
  { name: 'Slate Blue', hex: '#637FA3', season: 'Summer' as Season },
  { name: 'Royal Cobalt', hex: '#234FA3', season: 'Winter' as Season },
  { name: 'Emerald Pine', hex: '#176B53', season: 'Winter' as Season },
  { name: 'Obsidian Black', hex: '#1B1B1F', season: 'Winter' as Season },
];

export const SelfAnalysisPage: React.FC = () => {
  const { user, updateUserSeason, showToast } = useToneCraft();
  const isMen = user.gender === 'men';

  // Use men's portrait when gender === 'men', unless a custom image was uploaded
  const [customPortraitUrl, setCustomPortraitUrl] = useState<string>('');
  const activePortraitUrl =
    customPortraitUrl ||
    (isMen ? STUDIO_IMAGES.menPortrait : STUDIO_IMAGES.womenPortrait);

  // Standard range slider states for live CSS image tuning
  const [lightness, setLightness] = useState<number>(100); // 75% to 125%
  const [warmth, setWarmth] = useState<number>(0); // -30 (cool) to +30 (warm)
  const [saturation, setSaturation] = useState<number>(100); // 60% to 140%

  // Interactive fabric drape color & Before/After comparison toggle
  const [drapeHex, setDrapeHex] = useState<string>('#B98E62');
  const [drapeName, setDrapeName] = useState<string>('Toasted Camel');
  const [showBefore, setShowBefore] = useState<boolean>(false);

  // Selected 12-sub-season card
  const [selectedSubSeason, setSelectedSubSeason] = useState<string>(
    user.subSeason
  );

  useEffect(() => {
    setSelectedSubSeason(user.subSeason);
  }, [user.subSeason]);

  // Compute live CSS filter string from the 3 sliders
  const computedFilter = showBefore
    ? 'none'
    : [
        `brightness(${lightness}%)`,
        `saturate(${saturation}%)`,
        warmth > 0
          ? `sepia(${Math.round(warmth * 0.9)}%)`
          : warmth < 0
          ? `hue-rotate(${Math.round(warmth * 0.45)}deg)`
          : '',
      ]
        .filter(Boolean)
        .join(' ');

  const handleResetSliders = () => {
    setLightness(100);
    setWarmth(0);
    setSaturation(100);
    setShowBefore(false);
    showToast('Reset lighting, warmth, and saturation sliders', 'info');
  };

  const handleSelectSubSeason = (option: SubSeasonOption) => {
    setSelectedSubSeason(option.name);
    setDrapeHex(option.drapeHex);
    setDrapeName(`${option.name} Signature`);
  };

  const activeSubSeasonObj =
    TWELVE_SUB_SEASONS.find((item) => item.name === selectedSubSeason) ||
    TWELVE_SUB_SEASONS[6];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Portrait Draping Stage & Before/After Toggle */}
        <Card className="space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge variant="violet">
                <Sliders className="h-3.5 w-3.5" />
                Digital Fabric Draping
              </Badge>
              <h2 className="mt-1.5 font-serif text-xl font-semibold">
                {isMen ? "Men's Self-Analysis Stage" : "Women's Self-Analysis Stage"}
              </h2>
            </div>

            {/* Before / After Toggle */}
            <div className="inline-flex rounded-xl border border-[#DDD5C8] bg-[#F8F6F2] p-1 dark:border-[#383840] dark:bg-[#1E1E22]">
              <button
                type="button"
                onClick={() => setShowBefore(false)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  !showBefore
                    ? 'bg-[#8570B5] text-white'
                    : 'text-[#666666] dark:text-[#A1A1AA]'
                }`}
              >
                After (Draped)
              </button>
              <button
                type="button"
                onClick={() => setShowBefore(true)}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  showBefore
                    ? 'bg-[#252525] text-white dark:bg-white dark:text-[#252525]'
                    : 'text-[#666666] dark:text-[#A1A1AA]'
                }`}
              >
                <Eye className="h-3 w-3" />
                Before
              </button>
            </div>
          </div>

          {/* Portrait + Collar Fabric Drape Overlay */}
          <div className="relative h-[390px] w-full overflow-hidden rounded-2xl border border-[#E5DFD5] bg-[#E9E1D5] dark:border-[#323238] dark:bg-[#18181B]">
            <img
              src={activePortraitUrl}
              alt="Self-analysis portrait preview"
              style={{ filter: computedFilter }}
              className="h-full w-full object-cover transition-all duration-150"
            />

            {/* Simulated Fabric Drape Collar at Bottom of Frame */}
            {!showBefore && (
              <div
                aria-label={`Draped fabric color ${drapeName}`}
                style={{ backgroundColor: drapeHex }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 rounded-t-[48%] border-t-2 border-white/45 opacity-95 shadow-inner transition-colors duration-200"
              />
            )}

            {/* Status Pill Overlay */}
            <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
              <Badge variant={showBefore ? 'default' : 'violet'}>
                {showBefore
                  ? 'Original Unedited Portrait'
                  : `Drape: ${drapeName} (${drapeHex})`}
              </Badge>
            </div>
          </div>

          {/* Optional Custom Portrait Uploader */}
          <ImageUploadBox
            label="Test With Your Own Photo (Optional)"
            imageUrl={customPortraitUrl}
            onImageChange={(url) => setCustomPortraitUrl(url)}
            buttonLabel="Upload custom portrait"
            helperText={`Currently showing ${
              customPortraitUrl
                ? 'your uploaded photo'
                : isMen
                ? "Men's studio portrait"
                : "Women's studio portrait"
            }`}
            aspectClassName="h-32"
          />
        </Card>

        {/* Right Column: Sliders & Clickable Fabric Draping Swatches */}
        <div className="space-y-6 lg:col-span-6">
          {/* 1. Standard HTML Range Sliders */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-semibold">
                  Lighting & Tone Calibration
                </h3>
                <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                  Normalize ambient room lighting before comparing fabric drapes.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetSliders}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>

            <div className="space-y-4">
              {/* Lightness Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>Lightness (Value)</span>
                  <span className="font-mono text-[#8570B5]">{lightness}%</span>
                </div>
                <input
                  type="range"
                  min={75}
                  max={125}
                  value={lightness}
                  onChange={(e) => {
                    setShowBefore(false);
                    setLightness(Number(e.target.value));
                  }}
                  className="w-full"
                />
              </div>

              {/* Warmth Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>Warmth (Cool ↔ Golden)</span>
                  <span className="font-mono text-[#8570B5]">
                    {warmth > 0 ? `+${warmth}` : warmth}
                  </span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  value={warmth}
                  onChange={(e) => {
                    setShowBefore(false);
                    setWarmth(Number(e.target.value));
                  }}
                  className="w-full"
                />
              </div>

              {/* Saturation Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>Saturation (Muted ↔ Clear)</span>
                  <span className="font-mono text-[#8570B5]">
                    {saturation}%
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={140}
                  value={saturation}
                  onChange={(e) => {
                    setShowBefore(false);
                    setSaturation(Number(e.target.value));
                  }}
                  className="w-full"
                />
              </div>
            </div>
          </Card>

          {/* 2. Clickable Fabric Draping Swatches */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-semibold">
                  Clickable Fabric Drapes
                </h3>
                <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                  Tap swatches to compare warm vs. cool shades right under the
                  chin.
                </p>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#DDD5C8] bg-[#F8F6F2] px-2.5 py-1.5 text-xs font-medium dark:border-[#383840] dark:bg-[#1E1E22]">
                <span>Custom</span>
                <input
                  type="color"
                  value={drapeHex}
                  onChange={(e) => {
                    setShowBefore(false);
                    const hex = e.target.value.toUpperCase();
                    setDrapeHex(hex);
                    setDrapeName('Custom Fabric');
                  }}
                  className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {DRAPING_SWATCHES.map((swatch) => {
                const isSelected =
                  !showBefore &&
                  drapeHex.toUpperCase() === swatch.hex.toUpperCase();
                return (
                  <button
                    key={swatch.name}
                    type="button"
                    onClick={() => {
                      setShowBefore(false);
                      setDrapeHex(swatch.hex);
                      setDrapeName(swatch.name);
                    }}
                    className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                      isSelected
                        ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/60 dark:border-[#9D88CE] dark:bg-[#2E293D]/60'
                        : 'border-[#E5DFD5] bg-[#F8F6F2] hover:border-[#8570B5]/60 dark:border-[#323238] dark:bg-[#1E1E22]'
                    }`}
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">
                        {swatch.name}
                      </p>
                      <p className="text-[10px] text-[#858585]">
                        {swatch.season}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Bottom: 12 Sub-Season Selector & Save to Profile */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#8570B5]" />
              <h3 className="font-serif text-xl font-semibold">
                12 Sub-Season Selector
              </h3>
            </div>
            <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
              Choose the sub-season that leaves your skin clearest and brightest,
              then save it to your ToneCraft profile.
            </p>
          </div>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() =>
              updateUserSeason(
                activeSubSeasonObj.season,
                activeSubSeasonObj.name,
                activeSubSeasonObj.undertone
              )
            }
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Save {activeSubSeasonObj.name} to Profile
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {TWELVE_SUB_SEASONS.map((option) => {
            const isSelected = selectedSubSeason === option.name;
            const isSaved = user.subSeason === option.name;
            const baseRecommended =
              SEASON_PROFILES[option.season].recommendedColors;

            return (
              <button
                key={option.name}
                type="button"
                onClick={() => handleSelectSubSeason(option)}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                  isSelected
                    ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/55 dark:border-[#9D88CE] dark:bg-[#2E293D]/55'
                    : 'border-[#E5DFD5] bg-[#F8F6F2] hover:border-[#8570B5]/60 dark:border-[#323238] dark:bg-[#1E1E22]'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold">
                      {option.name}
                    </span>
                    {isSaved && (
                      <Badge variant="violet" className="px-1.5 py-0 text-[10px]">
                        Saved
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                    {option.traits}
                  </p>
                </div>

                <div className="flex shrink-0 -space-x-1">
                  {[option.drapeHex, baseRecommended[1]?.hex, baseRecommended[2]?.hex]
                    .filter(Boolean)
                    .map((hex) => (
                      <span
                        key={hex}
                        className="h-5 w-5 rounded-full border border-white dark:border-[#252529]"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                </div>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
};