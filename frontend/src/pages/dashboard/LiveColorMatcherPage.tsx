import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crosshair,
  Layers,
  Pipette,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ColorSwatch } from '../../components/ColorSwatch';
import { ImageUploadBox } from '../../components/ImageUploadBox';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES, STUDIO_IMAGES } from '../../data/demoData';
import { Season } from '../../types';

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

const QUICK_TEST_FABRICS = [
  { name: 'Toasted Camel', hex: '#B98E62' },
  { name: 'Terracotta Rust', hex: '#B55B3A' },
  { name: 'Olive Moss', hex: '#6D7A47' },
  { name: 'Warm Ivory', hex: '#F3ECE0' },
  { name: 'Muted Violet', hex: '#8570B5' },
  { name: 'Dusty Rose', hex: '#C996A1' },
  { name: 'Royal Cobalt', hex: '#234FA3' },
  { name: 'Optic White', hex: '#FAFAFA' },
];

// Parse a 6-digit HEX string into RGB channels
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

// Format RGB channels into an uppercase #RRGGBB string
function rgbToHex(r: number, g: number, b: number): string {
  const toPart = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toPart(r)}${toPart(g)}${toPart(b)}`.toUpperCase();
}

// Compute Euclidean distance in RGB space (0 = identical, ~441.67 = max)
function colorDistance(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return Math.sqrt(
    Math.pow(a.r - b.r, 2) + Math.pow(a.g - b.g, 2) + Math.pow(a.b - b.b, 2)
  );
}

export const LiveColorMatcherPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, setActiveTryOnGarment, showToast } = useToneCraft();

  // Sampled color state
  const [sampledHex, setSampledHex] = useState<string>('#B98E62');
  const [hexInputText, setHexInputText] = useState<string>('#B98E62');
  const [sampledSourceLabel, setSampledSourceLabel] =
    useState<string>('Toasted Camel Preset');
  const [copiedHex, setCopiedHex] = useState<boolean>(false);

  // Interactive photo eyedropper canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sampleImageUrl, setSampleImageUrl] = useState<string>(
    STUDIO_IMAGES.closetShowcase
  );
  const [clickMarker, setClickMarker] = useState<{
    xPercent: number;
    yPercent: number;
  } | null>(null);
  const [canvasReady, setCanvasReady] = useState<boolean>(false);

  // Draw the active sample photo onto the HTML5 canvas for click-to-sample pixel reading
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sampleImageUrl) {
      setCanvasReady(false);
      return;
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = sampleImageUrl;

    img.onload = () => {
      if (cancelled) return;
      const targetWidth = 640;
      const aspect =
        img.naturalHeight && img.naturalWidth
          ? img.naturalHeight / img.naturalWidth
          : 0.65;
      canvas.width = targetWidth;
      canvas.height = Math.round(targetWidth * aspect);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setCanvasReady(true);
    };

    img.onerror = () => {
      if (!cancelled) {
        setCanvasReady(false);
      }
    };

    return () => {
      cancelled = true;
    };
  }, [sampleImageUrl]);

  // Sample pixel color when user clicks anywhere on the image canvas
  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !canvasReady) return;

    const rect = canvas.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width;
    const relY = (event.clientY - rect.top) / rect.height;

    const pixelX = Math.max(
      0,
      Math.min(canvas.width - 1, Math.floor(relX * canvas.width))
    );
    const pixelY = Math.max(
      0,
      Math.min(canvas.height - 1, Math.floor(relY * canvas.height))
    );

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    try {
      const pixel = ctx.getImageData(pixelX, pixelY, 1, 1).data;
      const nextHex = rgbToHex(pixel[0], pixel[1], pixel[2]);
      setSampledHex(nextHex);
      setHexInputText(nextHex);
      setSampledSourceLabel('Sampled from Photo');
      setClickMarker({
        xPercent: Math.round(relX * 1000) / 10,
        yPercent: Math.round(relY * 1000) / 10,
      });
      showToast(`Sampled ${nextHex} from photo`, 'info');
    } catch {
      showToast(
        'Upload a local garment photo to enable pixel-level eyedropper sampling.',
        'info'
      );
    }
  };

  // Update sampled color from manual HEX text field
  const handleHexTextChange = (rawValue: string) => {
    setHexInputText(rawValue);
    const normalized = rawValue.startsWith('#') ? rawValue : `#${rawValue}`;
    if (/^#[0-9A-Fa-f]{6}$/.test(normalized)) {
      setSampledHex(normalized.toUpperCase());
      setSampledSourceLabel('Custom HEX Entry');
      setClickMarker(null);
    }
  };

  const handleCopySampledHex = async () => {
    try {
      await navigator.clipboard.writeText(sampledHex);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    setCopiedHex(true);
    showToast(`Copied ${sampledHex} to clipboard`);
    window.setTimeout(() => setCopiedHex(false), 1800);
  };

  // Compute match scores for the user's active season and all 4 seasons
  const evaluation = useMemo(() => {
    const scoreForSeason = (season: Season) => {
      const profile = SEASON_PROFILES[season];
      let closestSwatch = profile.recommendedColors[0];
      let minRecDist = Infinity;

      for (const swatch of profile.recommendedColors) {
        const dist = colorDistance(sampledHex, swatch.hex);
        if (dist < minRecDist) {
          minRecDist = dist;
          closestSwatch = swatch;
        }
      }

      let minAvoidDist = Infinity;
      for (const avoid of profile.avoidColors) {
        const dist = colorDistance(sampledHex, avoid.hex);
        if (dist < minAvoidDist) {
          minAvoidDist = dist;
        }
      }

      // Base score from distance to nearest recommended swatch, penalized if close to an avoid shade
      let score = Math.round(Math.max(48, Math.min(99, 100 - minRecDist * 0.24)));
      if (minAvoidDist < 55) {
        score = Math.max(46, score - 16);
      }

      return {
        season,
        subSeason: profile.subSeason,
        score,
        closestSwatch,
        nearAvoid: minAvoidDist < 55,
      };
    };

    const allSeasons = SEASONS.map(scoreForSeason).sort(
      (a, b) => b.score - a.score
    );
    const userResult =
      allSeasons.find((item) => item.season === user.season) || allSeasons[0];

    return { userResult, allSeasons };
  }, [sampledHex, user.season]);

  const { userResult, allSeasons } = evaluation;
  const rgb = hexToRgb(sampledHex);

  const verdictLabel =
    userResult.score >= 84
      ? 'High Palette Harmony'
      : userResult.score >= 70
      ? 'Balanced Accent Shade'
      : 'Wear Away From Jawline';

  const verdictVariant =
    userResult.score >= 84
      ? 'success'
      : userResult.score >= 70
      ? 'violet'
      : 'warning';

  const handlePreviewInTryOn = () => {
    setActiveTryOnGarment({
      name: `${sampledSourceLabel} (${sampledHex})`,
      imageUrl: sampleImageUrl || STUDIO_IMAGES.closetShowcase,
      colorHex: sampledHex,
    });
    showToast(`Sent ${sampledHex} garment tone to Virtual Try-On`);
    navigate('/dashboard/virtual-try-on');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Photo Eyedropper Canvas & Color Controls */}
        <Card className="space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge variant="violet">
                <Pipette className="h-3.5 w-3.5" />
                Live Fabric & Swatch Matcher
              </Badge>
              <h2 className="mt-1.5 font-serif text-xl font-semibold">
                Click Any Fabric Pixel to Sample
              </h2>
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs text-[#858585]">
              <Crosshair className="h-3.5 w-3.5 text-[#8570B5]" />
              Tap image below
            </span>
          </div>

          {/* Interactive Click-to-Sample Canvas */}
          <div className="relative overflow-hidden rounded-2xl border border-[#E5DFD5] bg-[#E9E1D5] dark:border-[#323238] dark:bg-[#18181B]">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="block max-h-80 w-full cursor-crosshair object-cover"
            />

            {clickMarker && (
              <span
                style={{
                  left: `${clickMarker.xPercent}%`,
                  top: `${clickMarker.yPercent}%`,
                }}
                className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-2 ring-[#8570B5]"
              />
            )}

            <div className="pointer-events-none absolute bottom-3 left-3">
              <span className="rounded-full bg-black/65 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                Click any spot on the photo to capture its HEX color
              </span>
            </div>
          </div>

          {/* Upload Own Fabric/Garment Photo or Pick Studio Sample */}
          <ImageUploadBox
            label="Upload Garment or Fabric Photo"
            imageUrl=""
            onImageChange={(url) => {
              if (url) {
                setSampleImageUrl(url);
                setClickMarker(null);
              }
            }}
            buttonLabel="Browse fabric photo"
            helperText="Upload a photo of a store garment, scarf, or swatch to sample pixels"
          />

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#858585]">Sample photos:</span>
            <button
              type="button"
              onClick={() => {
                setSampleImageUrl(STUDIO_IMAGES.closetShowcase);
                setClickMarker(null);
              }}
              className="font-semibold text-[#8570B5] hover:underline"
            >
              Wardrobe Rack
            </button>
            <span className="text-[#CCCCCC]">·</span>
            <button
              type="button"
              onClick={() => {
                setSampleImageUrl(STUDIO_IMAGES.heroEditorial);
                setClickMarker(null);
              }}
              className="font-semibold text-[#8570B5] hover:underline"
            >
              Autumn Editorial
            </button>
          </div>

          {/* Direct Color Wheel + HEX Input */}
          <div className="grid grid-cols-1 gap-3 border-t border-[#E5DFD5] pt-4 dark:border-[#323238] sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Color Picker Wheel
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={sampledHex}
                  onChange={(e) => {
                    const next = e.target.value.toUpperCase();
                    setSampledHex(next);
                    setHexInputText(next);
                    setSampledSourceLabel('Color Wheel Selection');
                    setClickMarker(null);
                  }}
                  aria-label="Choose custom color"
                  className="h-10 w-12 cursor-pointer rounded-xl border border-[#DDD5C8] bg-white p-1 dark:border-[#383840] dark:bg-[#1E1E22]"
                />
                <span className="font-mono text-xs text-[#666666] dark:text-[#A1A1AA]">
                  rgb({rgb.r}, {rgb.g}, {rgb.b})
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="manual-hex-input"
                className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]"
              >
                HEX Code
              </label>
              <input
                id="manual-hex-input"
                type="text"
                maxLength={7}
                value={hexInputText}
                onChange={(e) => handleHexTextChange(e.target.value)}
                placeholder="#B98E62"
                className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2 font-mono text-sm uppercase text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              />
            </div>
          </div>

          {/* Quick Fabric Presets */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
              Quick Test Swatches
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_TEST_FABRICS.map((fabric) => {
                const active = sampledHex === fabric.hex.toUpperCase();
                return (
                  <button
                    key={fabric.name}
                    type="button"
                    onClick={() => {
                      setSampledHex(fabric.hex.toUpperCase());
                      setHexInputText(fabric.hex.toUpperCase());
                      setSampledSourceLabel(fabric.name);
                      setClickMarker(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-[#8570B5] bg-[#EEE9F6] text-[#5F4B8B] dark:bg-[#2E293D] dark:text-[#C5B6E8]'
                        : 'border-[#DDD5C8] bg-[#F8F6F2] text-[#555555] hover:border-[#8570B5]/60 dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#A1A1AA]'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: fabric.hex }}
                    />
                    {fabric.name}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Right Column: Harmony Verdict, Closest Palette Swatch & 4-Season Ranking */}
        <div className="space-y-6 lg:col-span-6">
          {/* 1. Primary Harmony Result Card */}
          <Card className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                <div
                  className="h-16 w-16 shrink-0 rounded-2xl border border-black/15 shadow-sm"
                  style={{ backgroundColor: sampledHex }}
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={verdictVariant}>{verdictLabel}</Badge>
                    <Badge variant="beige">{user.subSeason}</Badge>
                  </div>
                  <h3 className="font-serif text-2xl font-bold tracking-tight">
                    {sampledHex}
                  </h3>
                  <p className="text-xs text-[#858585]">{sampledSourceLabel}</p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                  Harmony Score
                </p>
                <p className="font-serif text-3xl font-bold text-[#8570B5]">
                  {userResult.score}%
                </p>
              </div>
            </div>

            {/* Guidance Banner */}
            <div className="rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] p-4 text-xs leading-relaxed text-[#555555] dark:border-[#323238] dark:bg-[#1E1E22] dark:text-[#D4D4D8]">
              {userResult.nearAvoid ? (
                <p className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    This tone sits close to a shade to limit in{' '}
                    <strong>{user.subSeason}</strong>. If you love the piece,
                    wear it as trousers, footwear, or a bag rather than right
                    beneath your chin.
                  </span>
                </p>
              ) : userResult.score >= 84 ? (
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    Ideal for tops, outerwear, and scarves near your face. It
                    echoes <strong>{userResult.closestSwatch.name}</strong> in
                    your {user.subSeason} palette.
                  </span>
                </p>
              ) : (
                <p className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#8570B5]" />
                  <span>
                    A versatile supporting shade. Pair it with{' '}
                    <strong>{userResult.closestSwatch.name}</strong> (
                    {userResult.closestSwatch.hex}) near your neckline to anchor
                    your {user.undertone.toLowerCase()} undertone.
                  </span>
                </p>
              )}
            </div>

            {/* Closest Palette Swatch Comparison */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
                Closest Match in Your {user.subSeason} Palette
              </p>
              <ColorSwatch swatch={userResult.closestSwatch} />
            </div>

            {/* Action Row */}
            <div className="flex flex-wrap gap-2.5 border-t border-[#E5DFD5] pt-4 dark:border-[#323238]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopySampledHex}
              >
                {copiedHex ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied {sampledHex}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy HEX
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handlePreviewInTryOn}
              >
                <Layers className="h-3.5 w-3.5" />
                Preview in Virtual Try-On
              </Button>
            </div>
          </Card>

          {/* 2. Cross-Season Compatibility Breakdown */}
          <Card className="space-y-4">
            <div>
              <h3 className="font-serif text-lg font-semibold">
                4-Season Compatibility Breakdown
              </h3>
              <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                See how {sampledHex} ranks across all four seasonal palettes.
              </p>
            </div>

            <div className="space-y-3">
              {allSeasons.map((entry) => {
                const isUserSeason = entry.season === user.season;
                return (
                  <div
                    key={entry.season}
                    className={`rounded-xl border p-3 ${
                      isUserSeason
                        ? 'border-[#8570B5] bg-[#EEE9F6]/40 dark:border-[#9D88CE] dark:bg-[#2E293D]/40'
                        : 'border-[#E5DFD5] bg-[#F8F6F2] dark:border-[#323238] dark:bg-[#1E1E22]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{entry.subSeason}</span>
                        {isUserSeason && (
                          <Badge variant="violet">Your Profile</Badge>
                        )}
                      </div>
                      <span className="font-mono font-bold text-[#8570B5]">
                        {entry.score}%
                      </span>
                    </div>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E5DFD5] dark:bg-[#323238]">
                      <div
                        className="h-full rounded-full bg-[#8570B5] transition-all duration-300"
                        style={{ width: `${entry.score}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};