import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Palette,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { ColorSwatch } from '../../components/ColorSwatch';
import { FaceOvalCropper } from '../../components/FaceOvalCropper';
import { ImageUploadBox } from '../../components/ImageUploadBox';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES, STUDIO_IMAGES } from '../../data/demoData';
import { Season, Undertone } from '../../types';

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

const SKIN_DEPTH_LEVELS = [
  { level: 1, label: 'Porcelain Ivory', hex: '#F4DEC9' },
  { level: 2, label: 'Light Beige', hex: '#E6C3A1' },
  { level: 3, label: 'Warm Golden', hex: '#CFA074' },
  { level: 4, label: 'Rich Amber', hex: '#AD764A' },
  { level: 5, label: 'Deep Chestnut', hex: '#7D4E2D' },
  { level: 6, label: 'Espresso Ebony', hex: '#4B2E1E' },
];

export const ColorAnalysisPage: React.FC = () => {
  const { user, updateUserSeason, updateUserProfile, showToast } =
    useToneCraft();

  // Portrait image used in the analysis card
  const [portraitUrl, setPortraitUrl] = useState<string>(user.avatarUrl);

  // Simulated scan progress state (0 = idle, 1-99 = running, 100 = complete)
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(100);
  const [confidenceScore, setConfidenceScore] = useState(94);

  // Currently inspected season card (defaults to user's saved season)
  const [inspectedSeason, setInspectedSeason] = useState<Season>(user.season);

  // Keep inspectedSeason synced if user switches gender/profile externally
  useEffect(() => {
    setInspectedSeason(user.season);
  }, [user.season]);

  const activeProfile = SEASON_PROFILES[inspectedSeason];
  const isCurrentUserSeason = inspectedSeason === user.season;

  // Simulated portrait color analysis workflow
  const handleRunAnalysis = () => {
    if (!portraitUrl) {
      showToast('Please upload or select a portrait photo first.', 'error');
      return;
    }

    setIsAnalyzing(true);
    setProgress(12);

    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval);
          return 100;
        }
        return Math.min(100, prev + 22);
      });
    }, 260);

    window.setTimeout(() => {
      window.clearInterval(interval);
      setProgress(100);
      setIsAnalyzing(false);

      // Cycle deterministically to demonstrate live re-classification on demo portraits
      const nextSeasonIndex =
        (SEASONS.indexOf(inspectedSeason) + 1) % SEASONS.length;
      const detectedSeason =
        portraitUrl === user.avatarUrl ? user.season : SEASONS[nextSeasonIndex];
      const nextConfidence = detectedSeason === 'Autumn' ? 96 : 93;

      setInspectedSeason(detectedSeason);
      setConfidenceScore(nextConfidence);
      updateUserSeason(
        detectedSeason,
        SEASON_PROFILES[detectedSeason].subSeason,
        SEASON_PROFILES[detectedSeason].undertone
      );
    }, 1350);
  };

  const [ovalAdjustOpen, setOvalAdjustOpen] = useState(false);

  const handleApplySeason = (season: Season) => {
    setInspectedSeason(season);
    const profile = SEASON_PROFILES[season];
    updateUserSeason(season, profile.subSeason, profile.undertone);
  };

  return (
    <div className="space-y-6">
      {/* Top Split: Portrait Uploader + Analysis Metrics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Portrait Upload & Demo Scan Trigger */}
        <Card className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <Badge variant="violet">Demo Portrait Studio</Badge>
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
                helperText="Natural daylight photos give the clearest undertone preview"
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

          {/* Quick Demo Sample Portraits */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] px-3 py-2 text-xs dark:border-[#323238] dark:bg-[#1E1E22]">
            <span className="text-[#666666] dark:text-[#A1A1AA]">
              Quick demo portraits:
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

          {/* Progress Bar while simulating scan */}
          {isAnalyzing && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-[#8570B5]">
                  Sampling skin undertone & contrast...
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E9E1D5] dark:bg-[#323238]">
                <div
                  className="h-full rounded-full bg-[#8570B5] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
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
            {isAnalyzing ? 'Analyzing Portrait...' : 'Run Color Analysis'}
          </Button>

          <p className="text-[11px] text-[#858585]">
            Demo Simulation · Runs locally in browser state without external
            server calls.
          </p>
        </Card>

        {/* Right: Undertone, Contrast, Confidence & 6-Step Skin Depth Scale */}
        <div className="space-y-6 lg:col-span-7">
          {/* 3 Summary Metrics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card padding="sm" className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                Undertone
              </p>
              <p className="font-serif text-2xl font-bold text-[#252525] dark:text-[#F5F3EF]">
                {activeProfile.undertone}
              </p>
              <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                {activeProfile.undertone === 'Warm'
                  ? 'Golden & peachy base'
                  : 'Rosy & blue-olive base'}
              </p>
            </Card>

            <Card padding="sm" className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                Contrast Level
              </p>
              <p className="font-serif text-2xl font-bold text-[#252525] dark:text-[#F5F3EF]">
                {activeProfile.contrast}
              </p>
              <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                Hair, eye & skin value spread
              </p>
            </Card>

            <Card padding="sm" className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                Match Confidence
              </p>
              <p className="font-serif text-2xl font-bold text-[#8570B5]">
                {confidenceScore}%
              </p>
              <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                {activeProfile.subSeason}
              </p>
            </Card>
          </div>

          {/* 6-Step Skin Depth Scale */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-semibold">
                  6-Step Skin Depth Calibration
                </h3>
                <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                  Select the value closest to your natural complexion to tune
                  light/dark neutral anchors.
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
                    onClick={() =>
                      updateUserProfile({ skinDepth: step.level })
                    }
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
                  Click any season to preview its swatches or set it as your
                  active profile.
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
                    onClick={() => setInspectedSeason(season)}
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

      {/* Bottom: Recommended & Avoid Swatch Palettes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recommended Colors */}
        <Card className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#8570B5]" />
              <h3 className="font-serif text-xl font-semibold">
                {activeProfile.subSeason} Recommended Swatches
              </h3>
            </div>
            <Badge variant="violet">
              Metals: {activeProfile.metals.join(' · ')}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {activeProfile.recommendedColors.map((swatch) => (
              <ColorSwatch key={swatch.hex} swatch={swatch} />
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
            These tones can cast shadows or dull clarity when worn right beneath
            the jawline in {inspectedSeason}.
          </p>

          <div className="grid grid-cols-2 gap-3">
            {activeProfile.avoidColors.map((swatch) => (
              <ColorSwatch key={swatch.hex} swatch={swatch} compact />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};