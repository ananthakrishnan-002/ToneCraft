import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Palette,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { ColorSwatch } from '../../components/ColorSwatch';
import { FaceOvalCropper } from '../../components/FaceOvalCropper';
import { ImageUploadBox } from '../../components/ImageUploadBox';
import { VirtualDrapeCanvas } from '../../components/VirtualDrapeCanvas';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES, STUDIO_IMAGES } from '../../data/demoData';
import { ColorSwatch as ColorSwatchType, Season, Undertone } from '../../types';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const SKIN_DEPTH_LEVELS = [
  { level: 1, label: 'Porcelain Ivory', hex: '#F4DEC9' },
  { level: 2, label: 'Light Beige', hex: '#E6C3A1' },
  { level: 3, label: 'Warm Golden', hex: '#CFA074' },
  { level: 4, label: 'Rich Amber', hex: '#AD764A' },
  { level: 5, label: 'Deep Chestnut', hex: '#7D4E2D' },
  { level: 6, label: 'Espresso Ebony', hex: '#4B2E1E' },
];

const DEPTH_LABEL_TO_STEP: Record<string, number> = {
  'Very Light': 1,
  Light: 2,
  Intermediate: 3,
  Tan: 4,
  Brown: 5,
  Dark: 6,
};

interface ColorMetrics {
  l_star: number;
  a_star: number;
  b_star: number;
  ita_deg: number;
  hue_angle_deg: number;
  chroma: number;
  contrast_delta_l: number;
  skin_hex: string;
}

interface LightingCheck {
  status: 'good' | 'warning' | string;
  median_l: number;
  cast_index: number;
  messages: string[];
}

interface ColorAnalysisResponse {
  record_id: number;
  season: string;
  sub_season: string;
  skin_depth: string;
  undertone: string;
  contrast_level: string;
  chroma_level: string;
  confidence: number;
  metrics: ColorMetrics;
  lighting: LightingCheck;
  recommended_hexes: string[];
  avoid_hexes: string[];
  best_metals: string[];
  created_at: string;
}

interface ColorAnalysisHistoryItem {
  id: number;
  created_at: string;
  season: string;
  sub_season: string;
  undertone: string;
  ita_deg: number;
  skin_hex: string;
  contrast_level: string;
  confidence: number;
}

function getAuthToken(): string | null {
  return (
    localStorage.getItem('tonecraft_access_token')
  );
}


function mapToAppUndertone(raw: string): Undertone {
  const value = raw.toLowerCase();
  if (value.includes('neutral')) return 'Neutral';
  if (value.includes('warm')) return 'Warm';
  return 'Cool';
}

function formatHistoryDate(iso: string): string {
  const parsed = new Date(iso.endsWith('Z') || iso.includes('+') ? iso : `${iso}Z`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function portraitToUploadFile(src: string): Promise<File> {
  const res = await fetch(src);
  if (!res.ok) {
    throw new Error('Could not read the selected portrait image.');
  }
  const blob = await res.blob();

  if (ALLOWED_IMAGE_TYPES.has(blob.type)) {
    const ext = blob.type.includes('png')
      ? 'png'
      : blob.type.includes('webp')
      ? 'webp'
      : 'jpg';
    return new File([blob], `portrait.${ext}`, { type: blob.type });
  }

  // Fallback: re-encode unfamiliar MIME types to JPEG via offscreen canvas
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode portrait image.'));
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
    return new File([jpegBlob], 'portrait.jpg', { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const ColorAnalysisPage: React.FC = () => {
  const { user, updateUserSeason, updateUserProfile, showToast } =
    useToneCraft();

  // Portrait & cropper state
  const [portraitUrl, setPortraitUrl] = useState<string>(user.avatarUrl);
  const [ovalAdjustOpen, setOvalAdjustOpen] = useState(false);

  // Live backend analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] =
    useState<ColorAnalysisResponse | null>(null);
  const [history, setHistory] = useState<ColorAnalysisHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showMathDetails, setShowMathDetails] = useState(true);

  // Currently inspected season card (defaults to user's saved season)
  const [inspectedSeason, setInspectedSeason] = useState<Season>(user.season);

  // Virtual Draping state
  const initialProfile = SEASON_PROFILES[user.season];
  const [splitMode, setSplitMode] = useState(true);
  const [activeDrapeSlot, setActiveDrapeSlot] = useState<'primary' | 'compare'>(
    'primary'
  );
  const [primaryDrape, setPrimaryDrape] = useState<{
    hex: string;
    label: string;
  }>({
    hex: initialProfile.recommendedColors[0]?.hex ?? '#6B705C',
    label: initialProfile.recommendedColors[0]?.name ?? 'Recommended',
  });
  const [compareDrape, setCompareDrape] = useState<{
    hex: string;
    label: string;
  }>({
    hex: initialProfile.avoidColors[0]?.hex ?? '#1A1A1A',
    label: initialProfile.avoidColors[0]?.name ?? 'Avoid',
  });

  useEffect(() => {
    setInspectedSeason(user.season);
  }, [user.season]);

  const fetchHistory = useCallback(async () => {
    const token = getAuthToken();
    if (!token) return;

    setHistoryLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/analysis/history?limit=6`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data: ColorAnalysisHistoryItem[] = await res.json();
      setHistory(data);
    } catch {
      // Backend may be offline during initial page load
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const activeProfile = SEASON_PROFILES[inspectedSeason];
  const isCurrentUserSeason = inspectedSeason === user.season;
  const showingLiveResult =
    analysisResult !== null && analysisResult.season === inspectedSeason;

  const displayedRecommended = useMemo<ColorSwatchType[]>(() => {
    if (!showingLiveResult || !analysisResult) {
      return activeProfile.recommendedColors;
    }
    return analysisResult.recommended_hexes.map((hex, idx) => ({
      name: `${analysisResult.sub_season} ${idx + 1}`,
      hex,
      role: 'Palette',
    }));
  }, [showingLiveResult, analysisResult, activeProfile.recommendedColors]);

  const displayedAvoid = useMemo<ColorSwatchType[]>(() => {
    if (!showingLiveResult || !analysisResult) {
      return activeProfile.avoidColors;
    }
    return analysisResult.avoid_hexes.map((hex, idx) => ({
      name: `Limit Shade ${idx + 1}`,
      hex,
      avoid: true,
    }));
  }, [showingLiveResult, analysisResult, activeProfile.avoidColors]);

  const displayedMetals = showingLiveResult && analysisResult
    ? analysisResult.best_metals
    : activeProfile.metals;

  const displayedUndertone = showingLiveResult && analysisResult
    ? analysisResult.undertone
    : activeProfile.undertone;

  const displayedContrast = showingLiveResult && analysisResult
    ? analysisResult.contrast_level
    : activeProfile.contrast;

  const displayedSubSeason = showingLiveResult && analysisResult
    ? analysisResult.sub_season
    : activeProfile.subSeason;

  const displayedConfidence = showingLiveResult && analysisResult
    ? `${Math.round(analysisResult.confidence * 100)}%`
    : '—';

  const handleRunAnalysis = async () => {
    if (!portraitUrl) {
      showToast('Please upload or select a portrait photo first.', 'error');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      const msg = 'Please sign in first to run server-side color analysis.';
      setAnalysisError(msg);
      showToast(msg, 'error');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const portraitFile = await portraitToUploadFile(portraitUrl);
      const formData = new FormData();
      formData.append('portrait', portraitFile);

      const res = await fetch(`${API_BASE}/api/analysis/color`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) {
        let detail = `Analysis failed (HTTP ${res.status}).`;
        try {
          const errJson = await res.json();
          if (errJson?.detail) detail = String(errJson.detail);
        } catch {
          // keep default message
        }
        throw new Error(detail);
      }

      const data: ColorAnalysisResponse = await res.json();
      const validSeason: Season = SEASONS.includes(data.season as Season)
        ? (data.season as Season)
        : 'Autumn';

      setAnalysisResult(data);
      setInspectedSeason(validSeason);
      setShowMathDetails(true);

      if (data.recommended_hexes[0]) {
        setPrimaryDrape({
          hex: data.recommended_hexes[0],
          label: 'Recommended',
        });
      }
      if (data.avoid_hexes[0]) {
        setCompareDrape({
          hex: data.avoid_hexes[0],
          label: 'Avoid',
        });
      }

      updateUserSeason(
        validSeason,
        data.sub_season,
        mapToAppUndertone(data.undertone)
      );

      const mappedDepth = DEPTH_LABEL_TO_STEP[data.skin_depth];
      if (mappedDepth) {
        updateUserProfile({ skinDepth: mappedDepth });
      }

      showToast(`Detected ${data.sub_season} (${data.undertone} undertone).`);
      fetchHistory();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Color analysis request failed. Check that FastAPI is running on port 8000.';
      setAnalysisError(message);
      showToast(message, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplySeason = (season: Season) => {
    setInspectedSeason(season);
    const profile = SEASON_PROFILES[season];
    updateUserSeason(season, profile.subSeason, profile.undertone);
    if (profile.recommendedColors[0]) {
      setPrimaryDrape({
        hex: profile.recommendedColors[0].hex,
        label: profile.recommendedColors[0].name,
      });
    }
    if (profile.avoidColors[0]) {
      setCompareDrape({
        hex: profile.avoidColors[0].hex,
        label: profile.avoidColors[0].name,
      });
    }
  };

  const handleInspectSeason = (season: Season) => {
    setInspectedSeason(season);
    if (analysisResult && analysisResult.season === season) {
      if (analysisResult.recommended_hexes[0]) {
        setPrimaryDrape({
          hex: analysisResult.recommended_hexes[0],
          label: 'Recommended',
        });
      }
      if (analysisResult.avoid_hexes[0]) {
        setCompareDrape({
          hex: analysisResult.avoid_hexes[0],
          label: 'Avoid',
        });
      }
    } else {
      const profile = SEASON_PROFILES[season];
      if (profile.recommendedColors[0]) {
        setPrimaryDrape({
          hex: profile.recommendedColors[0].hex,
          label: profile.recommendedColors[0].name,
        });
      }
      if (profile.avoidColors[0]) {
        setCompareDrape({
          hex: profile.avoidColors[0].hex,
          label: profile.avoidColors[0].name,
        });
      }
    }
  };

  const handleSelectSwatch = (swatch: ColorSwatchType) => {
    const shortLabel = swatch.avoid ? 'Avoid' : swatch.name.split(' ')[0];
    if (splitMode && activeDrapeSlot === 'compare') {
      setCompareDrape({ hex: swatch.hex, label: shortLabel });
    } else {
      setPrimaryDrape({ hex: swatch.hex, label: shortLabel });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Split: Portrait Uploader + Analysis Metrics & Virtual Drape */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Portrait Upload & Live Scan Trigger */}
        <Card className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <Badge variant="violet">CIELAB · ITA° Engine</Badge>
              <h2 className="mt-1.5 font-serif text-xl font-semibold">
                Portrait Color Scan
              </h2>
            </div>
            <Palette className="h-5 w-5 text-[#8570B5]" />
          </div>

          {ovalAdjustOpen && portraitUrl ? (
            <div className="space-y-2 rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="text-center text-xs font-medium text-[#666666] dark:text-[#A1A1AA]">
                Drag your photo and use Zoom In / Out to align your face inside the oval guide.
              </p>
              <FaceOvalCropper
                imageSrc={portraitUrl}
                onCancel={() => setOvalAdjustOpen(false)}
                onConfirm={(alignedDataUrl) => {
                  setPortraitUrl(alignedDataUrl);
                  setOvalAdjustOpen(false);
                }}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <ImageUploadBox
                label="Your Portrait Photo"
                helperText="Natural indirect daylight gives the steadiest undertone reading"
                imageUrl={portraitUrl}
                onImageChange={(url) => {
                  setPortraitUrl(url);
                  if (url) setOvalAdjustOpen(true);
                }}
                buttonLabel="Upload portrait"
                aspectClassName="aspect-[3/4] max-h-80"
              />
              {portraitUrl && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  fullWidth
                  onClick={() => setOvalAdjustOpen(true)}
                >
                  Adjust Face in Oval (Zoom In / Out)
                </Button>
              )}
            </div>
          )}

          {/* Quick Sample Portraits */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] px-3 py-2 text-xs dark:border-[#323238] dark:bg-[#1E1E22]">
            <span className="text-[#666666] dark:text-[#A1A1AA]">
              Quick sample portraits:
            </span>
            <div className="flex items-center gap-2">
              {user.gender !== 'men' && (
                <>
                  <button
                    type="button"
                    onClick={() => setPortraitUrl(STUDIO_IMAGES.womenPortrait)}
                    className="font-semibold text-[#8570B5] hover:underline"
                  >
                    Women Sample
                  </button>
                  <span className="text-[#CCCCCC]">|</span>
                </>
              )}
              <button
                type="button"
                onClick={() => setPortraitUrl(STUDIO_IMAGES.menPortrait)}
                className="font-semibold text-[#8570B5] hover:underline"
              >
                Men Sample
              </button>
            </div>
          </div>

          {analysisError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{analysisError}</span>
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            fullWidth
            disabled={isAnalyzing}
            onClick={handleRunAnalysis}
          >
            <RefreshCw
              className={`h-4 w-4 ${isAnalyzing ? 'animate-spin' : ''}`}
            />
            {isAnalyzing ? 'Running CIELAB Analysis...' : 'Run Color Analysis'}
          </Button>

          <p className="text-[11px] text-[#858585]">
            Processed by FastAPI using OpenCV YCrCb skin sampling, CIELAB conversion, and ITA° depth classification.
          </p>
        </Card>

        {/* Right: Metrics, Lighting Guard, Skin Depth & Seasons */}
        <div className="space-y-6 lg:col-span-7">
          {/* Lighting Quality Banner */}
          {analysisResult && analysisResult.lighting.status === 'warning' && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Lighting Quality Warning (Median L*: {analysisResult.lighting.median_l}, Cast b*: {analysisResult.lighting.cast_index})
                </p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {analysisResult.lighting.messages.map((msg, i) => (
                    <li key={i}>{msg}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {analysisResult && analysisResult.lighting.status === 'good' && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Lighting check passed (Median L*: {analysisResult.lighting.median_l}, Cast b*: {analysisResult.lighting.cast_index})
              </span>
              <span className="font-mono text-[11px]">
                Record #{analysisResult.record_id}
              </span>
            </div>
          )}

          {/* 3 Summary Metrics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card padding="sm" className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                Undertone
              </p>
              <p className="font-serif text-2xl font-bold text-[#252525] dark:text-[#F5F3EF]">
                {displayedUndertone}
              </p>
              <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                {displayedUndertone.includes('Warm')
                  ? 'Golden & peachy base'
                  : 'Rosy & cool-olive base'}
              </p>
            </Card>

            <Card padding="sm" className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                Contrast Level
              </p>
              <p className="font-serif text-2xl font-bold text-[#252525] dark:text-[#F5F3EF]">
                {displayedContrast}
              </p>
              <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                {showingLiveResult && analysisResult
                  ? `ΔL* spread: ${analysisResult.metrics.contrast_delta_l}`
                  : 'Hair, eye & skin spread'}
              </p>
            </Card>

            <Card padding="sm" className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                Heuristic Confidence
              </p>
              <p className="font-serif text-2xl font-bold text-[#8570B5]">
                {displayedConfidence}
              </p>
              <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                {displayedSubSeason}
              </p>
            </Card>
          </div>

          {/* Collapsible Measured CIELAB & ITA° Math Card */}
          {analysisResult && (
            <Card className="space-y-3">
              <button
                type="button"
                onClick={() => setShowMathDetails((prev) => !prev)}
                className="flex w-full items-center justify-between text-left"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-5 w-5 rounded-full border border-black/15 shadow-xs"
                    style={{ backgroundColor: analysisResult.metrics.skin_hex }}
                    title={analysisResult.metrics.skin_hex}
                  />
                  <div>
                    <h3 className="font-serif text-base font-semibold">
                      Measured CIELAB &amp; ITA° Math
                    </h3>
                    <p className="text-[11px] text-[#858585] dark:text-[#A1A1AA]">
                      Skin hex{' '}
                      <span className="font-mono font-semibold text-[#555555] dark:text-[#D4D4D8]">
                        {analysisResult.metrics.skin_hex}
                      </span>{' '}
                      · Depth: {analysisResult.skin_depth} · Chroma:{' '}
                      {analysisResult.chroma_level}
                    </p>
                  </div>
                </div>
                {showMathDetails ? (
                  <ChevronUp className="h-4 w-4 text-[#858585]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#858585]" />
                )}
              </button>

              {showMathDetails && (
                <div className="grid grid-cols-2 gap-2.5 border-t border-[#E5DFD5] pt-3 sm:grid-cols-4 dark:border-[#323238]">
                  {[
                    { label: 'L* (Lightness)', value: analysisResult.metrics.l_star },
                    { label: 'a* (Green–Red)', value: analysisResult.metrics.a_star },
                    { label: 'b* (Blue–Yellow)', value: analysisResult.metrics.b_star },
                    { label: 'ITA° (Depth)', value: `${analysisResult.metrics.ita_deg}°` },
                    { label: 'Hue Angle h_ab', value: `${analysisResult.metrics.hue_angle_deg}°` },
                    { label: 'Chroma C*', value: analysisResult.metrics.chroma },
                    { label: 'Contrast ΔL*', value: analysisResult.metrics.contrast_delta_l },
                    { label: 'Detected Hex', value: analysisResult.metrics.skin_hex },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] px-3 py-2 dark:border-[#323238] dark:bg-[#1E1E22]"
                    >
                      <p className="text-[10px] font-medium uppercase tracking-wide text-[#858585]">
                        {item.label}
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-[#252525] dark:text-[#F5F3EF]">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* 6-Step Skin Depth Scale */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-semibold">
                  6-Step Skin Depth Calibration
                </h3>
                <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                  Auto-updated from ITA° after each scan, or pick manually to tune neutral anchors.
                </p>
              </div>
              <Badge variant="beige">Level {user.skinDepth} of 6</Badge>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
              {SKIN_DEPTH_LEVELS.map((step) => {
                const active = user.skinDepth === step.level;
                return (
                  <button
                    key={step.level}
                    type="button"
                    onClick={() => updateUserProfile({ skinDepth: step.level })}
                    className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition ${
                      active
                        ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/50 dark:border-[#9D88CE] dark:bg-[#2E293D]/50'
                        : 'border-[#E5DFD5] bg-[#F8F6F2] hover:border-[#8570B5]/60 dark:border-[#323238] dark:bg-[#1E1E22]'
                    }`}
                  >
                    <span
                      className="h-9 w-9 rounded-full border border-black/15 shadow-xs"
                      style={{ backgroundColor: step.hex }}
                    />
                    <div>
                      <p className="text-[11px] font-bold">Step {step.level}</p>
                      <p className="line-clamp-1 text-[10px] text-[#666666] dark:text-[#A1A1AA]">
                        {step.label}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* 4 Clickable Season Cards */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-semibold">
                  Four Seasonal Harmonies
                </h3>
                <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                  Click any season to preview its swatches or set it as your active profile.
                </p>
              </div>

              {!isCurrentUserSeason && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => handleApplySeason(inspectedSeason)}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Set {inspectedSeason} as My Season
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SEASONS.map((season) => {
                const profile = SEASON_PROFILES[season];
                const isInspected = inspectedSeason === season;
                const isUserSaved = user.season === season;

                return (
                  <button
                    key={season}
                    type="button"
                    onClick={() => handleInspectSeason(season)}
                    className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                      isInspected
                        ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/45 dark:border-[#9D88CE] dark:bg-[#2E293D]/45'
                        : 'border-[#E5DFD5] bg-[#F8F6F2] hover:border-[#8570B5]/60 dark:border-[#323238] dark:bg-[#1E1E22]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-serif text-base font-semibold">
                          {season}
                        </span>
                        {isUserSaved && (
                          <CheckCircle2 className="h-4 w-4 text-[#8570B5]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                        {profile.undertone} · {profile.contrast} Contrast
                      </p>
                    </div>

                    <div className="mt-3 flex items-center gap-1">
                      {profile.recommendedColors.slice(0, 5).map((swatch) => (
                        <span
                          key={swatch.hex}
                          className="h-4 flex-1 rounded-full border border-black/10"
                          style={{ backgroundColor: swatch.hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Middle: Interactive Virtual Draping Studio */}
      {portraitUrl && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl font-semibold">
                Virtual Fabric Draping
              </h3>
              <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                Click any Recommended or Limit swatch below to drape it beneath your portrait.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant={splitMode ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setSplitMode((prev) => !prev)}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                {splitMode ? 'Split Compare: On' : 'Single Drape'}
              </Button>

              {splitMode && (
                <div className="inline-flex rounded-lg border border-[#E5DFD5] bg-[#F8F6F2] p-0.5 text-xs dark:border-[#323238] dark:bg-[#1E1E22]">
                  <button
                    type="button"
                    onClick={() => setActiveDrapeSlot('primary')}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      activeDrapeSlot === 'primary'
                        ? 'bg-white text-[#8570B5] shadow-xs dark:bg-[#2E293D]'
                        : 'text-[#666666] dark:text-[#A1A1AA]'
                    }`}
                  >
                    Edit Left
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDrapeSlot('compare')}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      activeDrapeSlot === 'compare'
                        ? 'bg-white text-[#8570B5] shadow-xs dark:bg-[#2E293D]'
                        : 'text-[#666666] dark:text-[#A1A1AA]'
                    }`}
                  >
                    Edit Right
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <VirtualDrapeCanvas
                portraitDataUrl={portraitUrl}
                primaryHex={primaryDrape.hex}
                compareHex={compareDrape.hex}
                primaryLabel={primaryDrape.label}
                compareLabel={compareDrape.label}
                splitMode={splitMode}
              />
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setActiveDrapeSlot('primary')}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                    !splitMode || activeDrapeSlot === 'primary'
                      ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/35 dark:bg-[#2E293D]/40'
                      : 'border-[#E5DFD5] bg-[#F8F6F2] dark:border-[#323238] dark:bg-[#1E1E22]'
                  }`}
                >
                  <span
                    className="h-9 w-9 shrink-0 rounded-lg border border-black/15"
                    style={{ backgroundColor: primaryDrape.hex }}
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#858585]">
                      {splitMode ? 'Left Drape Slot' : 'Active Drape'}
                    </p>
                    <p className="truncate text-sm font-semibold">
                      {primaryDrape.label}
                    </p>
                    <p className="font-mono text-xs text-[#666666] dark:text-[#A1A1AA]">
                      {primaryDrape.hex.toUpperCase()}
                    </p>
                  </div>
                </button>

                {splitMode && (
                  <button
                    type="button"
                    onClick={() => setActiveDrapeSlot('compare')}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                      activeDrapeSlot === 'compare'
                        ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/35 dark:bg-[#2E293D]/40'
                        : 'border-[#E5DFD5] bg-[#F8F6F2] dark:border-[#323238] dark:bg-[#1E1E22]'
                    }`}
                  >
                    <span
                      className="h-9 w-9 shrink-0 rounded-lg border border-black/15"
                      style={{ backgroundColor: compareDrape.hex }}
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#858585]">
                        Right Drape Slot
                      </p>
                      <p className="truncate text-sm font-semibold">
                        {compareDrape.label}
                      </p>
                      <p className="font-mono text-xs text-[#666666] dark:text-[#A1A1AA]">
                        {compareDrape.hex.toUpperCase()}
                      </p>
                    </div>
                  </button>
                )}
              </div>

              <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                Compare a recommended shade side by side with a shade to limit against a neutral gray backdrop. Stronger jaw shadows or duller skin clarity usually indicate a weaker match.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Bottom: Recommended & Avoid Swatch Palettes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recommended Colors */}
        <Card className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#8570B5]" />
              <h3 className="font-serif text-xl font-semibold">
                {displayedSubSeason} Recommended Swatches
              </h3>
            </div>
            <Badge variant="violet">
              Metals: {displayedMetals.join(' · ')}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {displayedRecommended.map((swatch) => (
              <ColorSwatch
                key={swatch.hex}
                swatch={swatch}
                selected={
                  primaryDrape.hex.toUpperCase() === swatch.hex.toUpperCase() ||
                  (splitMode &&
                    compareDrape.hex.toUpperCase() === swatch.hex.toUpperCase())
                }
                onSelect={handleSelectSwatch}
              />
            ))}
          </div>
        </Card>

        {/* Avoid Colors */}
        <Card className="space-y-4 lg:col-span-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            <h3 className="font-serif text-xl font-semibold">
              Shades to Limit
            </h3>
          </div>
          <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
            Click any shade below to compare it directly on the drape canvas for{' '}
            {displayedSubSeason}.
          </p>

          <div className="grid grid-cols-2 gap-3">
            {displayedAvoid.map((swatch) => (
              <ColorSwatch
                key={swatch.hex}
                swatch={swatch}
                compact
                selected={
                  primaryDrape.hex.toUpperCase() === swatch.hex.toUpperCase() ||
                  (splitMode &&
                    compareDrape.hex.toUpperCase() === swatch.hex.toUpperCase())
                }
                onSelect={handleSelectSwatch}
              />
            ))}
          </div>
        </Card>
      </div>

      {/* Analysis History */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#8570B5]" />
            <h3 className="font-serif text-lg font-semibold">
              Recent Analysis History
            </h3>
          </div>
          {historyLoading && (
            <span className="text-xs text-[#858585]">Refreshing...</span>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-[#858585]">
            No saved scans yet. Run a portrait analysis above to log daylight vs. indoor comparisons.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5DFD5] text-[#858585] dark:border-[#323238]">
                  <th className="pb-2 font-medium">When</th>
                  <th className="pb-2 font-medium">Skin Tone</th>
                  <th className="pb-2 font-medium">Sub-Season</th>
                  <th className="pb-2 font-medium">Undertone</th>
                  <th className="pb-2 font-medium">ITA°</th>
                  <th className="pb-2 font-medium">Contrast</th>
                  <th className="pb-2 text-right font-medium">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DFD5]/60 dark:divide-[#323238]/60">
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2 text-[#666666] dark:text-[#A1A1AA]">
                      {formatHistoryDate(item.created_at)}
                    </td>
                    <td className="py-2">
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: item.skin_hex }}
                        />
                        {item.skin_hex}
                      </span>
                    </td>
                    <td className="py-2 font-semibold">{item.sub_season}</td>
                    <td className="py-2">{item.undertone}</td>
                    <td className="py-2 font-mono">{item.ita_deg}°</td>
                    <td className="py-2">{item.contrast_level}</td>
                    <td className="py-2 text-right font-mono font-semibold text-[#8570B5]">
                      {Math.round(item.confidence * 100)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
