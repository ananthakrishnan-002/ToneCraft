import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  RefreshCw,
  ScanLine,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ColorSwatch } from '../../components/ColorSwatch';
import { ImageUploadBox } from '../../components/ImageUploadBox';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES, STUDIO_IMAGES } from '../../data/demoData';
import { Season } from '../../types';

const SCAN_STAGES = [
  'Stage 1 of 3 · Mapping facial lighting & skin depth...',
  'Stage 2 of 3 · Measuring warm vs. cool chroma balance...',
  'Stage 3 of 3 · Matching seasonal palette & jewelry metals...',
];

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

export const StylistScannerPage: React.FC = () => {
  const { user, updateUserSeason, showToast } = useToneCraft();

  // Input source mode: uploaded/sample selfie vs. live browser webcam
  const [inputMode, setInputMode] = useState<'upload' | 'camera'>('upload');
  const [selfieUrl, setSelfieUrl] = useState<string>(user.avatarUrl);

  // Webcam stream refs & status
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  // Simulated 3-stage scan state
  const [isScanning, setIsScanning] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [scanCompleted, setScanCompleted] = useState(true);
  const [detectedSeason, setDetectedSeason] = useState<Season>(user.season);

  // Stop any active camera tracks cleanly
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  // Cleanup webcam stream when leaving the page
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Keep detectedSeason aligned if user switches profile externally before scanning
  useEffect(() => {
    setDetectedSeason(user.season);
  }, [user.season]);

  // Start optional webcam preview
  const handleStartCamera = async () => {
    setCameraError('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Webcam preview is not supported in this browser context. Please upload a selfie instead.'
      );
      return;
    }

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      // Attach stream once the video element mounts
      window.requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraError(
        'Camera permission was denied or no webcam was found. Switch to Upload Selfie to continue.'
      );
      setCameraActive(false);
    }
  };

  // Capture a still frame from the live webcam into selfieUrl
  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    if (!video || !cameraActive) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const snapshotDataUrl = canvas.toDataURL('image/png');
      setSelfieUrl(snapshotDataUrl);
      stopCamera();
      setInputMode('upload');
      showToast('Selfie frame captured—ready to scan');
    }
  };

  const handleSwitchMode = (nextMode: 'upload' | 'camera') => {
    setInputMode(nextMode);
    if (nextMode === 'upload') {
      stopCamera();
    } else {
      handleStartCamera();
    }
  };

  // Run the 3-stage simulated scan
  const handleStartScan = () => {
    if (!selfieUrl && !cameraActive) {
      showToast('Please upload a selfie or start the webcam first.', 'error');
      return;
    }

    // If webcam is live, capture current frame automatically before scanning
    if (inputMode === 'camera' && cameraActive) {
      handleCaptureSnapshot();
    }

    setIsScanning(true);
    setScanCompleted(false);
    setStageIndex(0);

    window.setTimeout(() => setStageIndex(1), 650);
    window.setTimeout(() => setStageIndex(2), 1300);
    window.setTimeout(() => {
      setIsScanning(false);
      setScanCompleted(true);

      // Keep user's current season on default portrait, or rotate for newly uploaded selfies
      const nextSeason =
        selfieUrl === user.avatarUrl
          ? user.season
          : SEASONS[(SEASONS.indexOf(detectedSeason) + 1) % SEASONS.length];

      setDetectedSeason(nextSeason);
      showToast(
        `Scan complete: ${SEASON_PROFILES[nextSeason].subSeason} detected`
      );
    }, 1950);
  };

  const resultProfile = SEASON_PROFILES[detectedSeason];
  const dailyEditPath =
    user.gender === 'men'
      ? '/dashboard/men-daily-edit'
      : '/dashboard/women-daily-edit';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Selfie / Webcam Frame + Face Guide Oval */}
        <Card className="space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge variant="violet">
                <ScanLine className="h-3.5 w-3.5" />
                Guided Face Framing
              </Badge>
              <h2 className="mt-1.5 font-serif text-xl font-semibold">
                Stylist Portrait Scanner
              </h2>
            </div>

            {/* Upload vs. Webcam Mode Switch */}
            <div className="inline-flex rounded-xl border border-[#DDD5C8] bg-[#F8F6F2] p-1 dark:border-[#383840] dark:bg-[#1E1E22]">
              <button
                type="button"
                onClick={() => handleSwitchMode('upload')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  inputMode === 'upload'
                    ? 'bg-white text-[#252525] shadow-xs dark:bg-[#252529] dark:text-[#F5F3EF]'
                    : 'text-[#666666] dark:text-[#A1A1AA]'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Selfie
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('camera')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  inputMode === 'camera'
                    ? 'bg-white text-[#252525] shadow-xs dark:bg-[#252529] dark:text-[#F5F3EF]'
                    : 'text-[#666666] dark:text-[#A1A1AA]'
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                Webcam
              </button>
            </div>
          </div>

          {/* Interactive Framing Stage with Face Guide Oval */}
          <div className="relative h-80 w-full overflow-hidden rounded-2xl border border-[#E5DFD5] bg-[#1E1E22] dark:border-[#323238]">
            {inputMode === 'camera' ? (
              cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full -scale-x-100 object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-white">
                  <CameraOff className="h-8 w-8 text-[#C5B6E8]" />
                  <p className="text-sm font-medium">
                    {cameraError || 'Webcam preview is currently paused.'}
                  </p>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleStartCamera}
                  >
                    Enable Camera
                  </Button>
                </div>
              )
            ) : selfieUrl ? (
              <img
                src={selfieUrl}
                alt="Selfie framing preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center text-white/80">
                <p className="text-sm">Upload a clear selfie below to begin.</p>
              </div>
            )}

            {/* Centered Face Guide Oval Overlay */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div
                className={`h-56 w-44 rounded-[999px] border-2 border-dashed transition-colors ${
                  isScanning
                    ? 'animate-pulse border-[#C5B6E8] shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]'
                    : 'border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]'
                }`}
              />
            </div>

            {/* Helper Alignment Pill */}
            <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
              <span className="rounded-full bg-black/65 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                {isScanning
                  ? SCAN_STAGES[stageIndex]
                  : 'Center face inside the oval in even daylight'}
              </span>
            </div>
          </div>

          {/* Controls below preview */}
          {inputMode === 'camera' && cameraActive ? (
            <div className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleCaptureSnapshot}
              >
                <Camera className="h-4 w-4" />
                Capture Frame
              </Button>
              <Button
                type="button"
                variant="primary"
                className="flex-1"
                onClick={handleStartScan}
              >
                <ScanLine className="h-4 w-4" />
                Capture & Scan Now
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <ImageUploadBox
                imageUrl=""
                onImageChange={(url) => {
                  if (url) {
                    setSelfieUrl(url);
                    setScanCompleted(false);
                  }
                }}
                buttonLabel="Upload a new selfie"
                helperText="Or switch between built-in Women's & Men's demo portraits"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[#858585]">Demo presets:</span>
                  <button
                    type="button"
                    onClick={() => setSelfieUrl(STUDIO_IMAGES.womenPortrait)}
                    className="font-semibold text-[#8570B5] hover:underline"
                  >
                    Women Portrait
                  </button>
                  <span className="text-[#CCCCCC]">·</span>
                  <button
                    type="button"
                    onClick={() => setSelfieUrl(STUDIO_IMAGES.menPortrait)}
                    className="font-semibold text-[#8570B5] hover:underline"
                  >
                    Men Portrait
                  </button>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  disabled={isScanning}
                  onClick={handleStartScan}
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isScanning ? 'animate-spin' : ''}`}
                  />
                  {isScanning ? 'Scanning...' : 'Start Stylist Scan'}
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Right Column: Simulated Scan Stages & Seasonal Result Card */}
        <div className="space-y-6 lg:col-span-6">
          {/* 3-Stage Progress Tracker */}
          <Card className="space-y-3">
            <h3 className="font-serif text-lg font-semibold">
              Scan Pipeline Stages
            </h3>
            <div className="space-y-2">
              {SCAN_STAGES.map((stageLabel, idx) => {
                const done = scanCompleted || (isScanning && idx < stageIndex);
                const active = isScanning && idx === stageIndex;

                return (
                  <div
                    key={stageLabel}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                      active
                        ? 'border-[#8570B5] bg-[#EEE9F6]/60 font-semibold text-[#252525] dark:border-[#9D88CE] dark:bg-[#2E293D]/60 dark:text-[#F5F3EF]'
                        : done
                        ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                        : 'border-[#E5DFD5] bg-[#F8F6F2] text-[#858585] dark:border-[#323238] dark:bg-[#1E1E22]'
                    }`}
                  >
                    <span>{stageLabel}</span>
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : active ? (
                      <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-[#8570B5]" />
                    ) : (
                      <span className="text-[10px] uppercase">Queued</span>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Seasonal Result Card */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="violet">
                    <Sparkles className="h-3 w-3" />
                    Seasonal Classification
                  </Badge>
                  <Badge variant="beige">
                    {resultProfile.undertone} Undertone
                  </Badge>
                </div>
                <h3 className="font-serif text-2xl font-semibold">
                  {resultProfile.subSeason}
                </h3>
              </div>

              <Button
                type="button"
                variant={
                  user.season === detectedSeason ? 'secondary' : 'primary'
                }
                size="sm"
                onClick={() =>
                  updateUserSeason(
                    detectedSeason,
                    resultProfile.subSeason,
                    resultProfile.undertone
                  )
                }
              >
                {user.season === detectedSeason
                  ? 'Active on Profile'
                  : `Apply ${detectedSeason}`}
              </Button>
            </div>

            <p className="text-sm leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
              {resultProfile.description}
            </p>

            <div className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 text-xs dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="font-semibold text-[#252525] dark:text-[#F5F3EF]">
                Recommended Metals & Contrast:
              </p>
              <p className="mt-1 text-[#666666] dark:text-[#A1A1AA]">
                {resultProfile.metals.join(', ')} · {resultProfile.contrast}{' '}
                contrast balance
              </p>
            </div>

            {/* Top 4 Recommended Swatches */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#858585]">
                Key Face-Framing Swatches
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {resultProfile.recommendedColors.slice(0, 4).map((swatch) => (
                  <ColorSwatch key={swatch.hex} swatch={swatch} compact />
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD5] pt-3 dark:border-[#323238]">
              <Link
                to="/dashboard/self-analysis"
                className="text-xs font-semibold text-[#8570B5] hover:underline"
              >
                Fine-tune with Self-Analysis Draping →
              </Link>
              <Link to={dailyEditPath}>
                <Button variant="outline" size="sm">
                  View {user.gender === 'men' ? "Men's" : "Women's"} Edit
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};