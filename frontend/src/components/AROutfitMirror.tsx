import React, { useEffect, useRef, useState } from 'react';
import {
  FilesetResolver,
  ImageSegmenter,
  PoseLandmarker,
} from '@mediapipe/tasks-vision';
import {
  Camera,
  CameraOff,
  Crosshair,
  Download,
  RefreshCw,
  Scissors,
  Sparkles,
} from 'lucide-react';

interface AROutfitMirrorProps {
  garmentImageUrl: string;
  garmentName?: string;
  recommendedSourceMode?: 'model' | 'product';
}

type GarmentSourceMode = 'model' | 'product';
type FitRegion = 'upper' | 'full';

function stripUniformBackground(sourceImg: HTMLImageElement): HTMLCanvasElement {
  const offscreen = document.createElement('canvas');
  offscreen.width = sourceImg.naturalWidth || sourceImg.width || 420;
  offscreen.height = sourceImg.naturalHeight || sourceImg.height || 440;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return offscreen;

  ctx.drawImage(sourceImg, 0, 0, offscreen.width, offscreen.height);

  try {
    const imgData = ctx.getImageData(0, 0, offscreen.width, offscreen.height);
    const data = imgData.data;

    // If the image already has transparent corners (e.g., top-only jacket cutouts or PNGs), keep as-is
    if (data[3] < 20) {
      return offscreen;
    }

    const bgR = data[0];
    const bgG = data[1];
    const bgB = data[2];

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const isNearWhite = r > 238 && g > 238 && b > 238;
      const matchesCornerBg =
        Math.abs(r - bgR) < 28 &&
        Math.abs(g - bgG) < 28 &&
        Math.abs(b - bgB) < 28;

      if (isNearWhite || matchesCornerBg) {
        data[i + 3] = 0;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Keep original image if external URL blocks pixel read via CORS
  }

  return offscreen;
}

function cropToTightBounds(
  canvas: HTMLCanvasElement,
  upperTorsoOnly: boolean
): HTMLCanvasElement {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 20) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!found || maxX <= minX || maxY <= minY) return canvas;

  const fullCropW = maxX - minX + 1;
  const fullCropH = maxY - minY + 1;

  const isFullBodyAspect = fullCropH > fullCropW * 1.25;
  const finalCropH =
    upperTorsoOnly && isFullBodyAspect
      ? Math.round(fullCropH * 0.56)
      : fullCropH;

  const cropped = document.createElement('canvas');
  cropped.width = fullCropW;
  cropped.height = Math.max(finalCropH, 1);
  cropped
    .getContext('2d')
    ?.drawImage(
      canvas,
      minX,
      minY,
      fullCropW,
      cropped.height,
      0,
      0,
      fullCropW,
      cropped.height
    );

  return cropped;
}

function extractClothingCanvas(
  sourceImg: HTMLImageElement,
  segmenter: ImageSegmenter,
  upperTorsoOnly: boolean
): HTMLCanvasElement {
  const width = sourceImg.naturalWidth || sourceImg.width || 420;
  const height = sourceImg.naturalHeight || sourceImg.height || 440;

  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = width;
  fullCanvas.height = height;
  const fullCtx = fullCanvas.getContext('2d');
  if (!fullCtx) return fullCanvas;

  fullCtx.drawImage(sourceImg, 0, 0, width, height);

  const segmentation = segmenter.segment(sourceImg);
  const mask = segmentation.categoryMask?.getAsUint8Array();
  if (!mask) {
    return cropToTightBounds(stripUniformBackground(sourceImg), upperTorsoOnly);
  }

  const imgData = fullCtx.getImageData(0, 0, width, height);
  const pixels = imgData.data;

  for (let i = 0; i < mask.length; i++) {
    if (mask[i] !== 4) {
      pixels[i * 4 + 3] = 0;
    }
  }

  fullCtx.putImageData(imgData, 0, 0);
  segmentation.close();

  return cropToTightBounds(fullCanvas, upperTorsoOnly);
}

export const AROutfitMirror: React.FC<AROutfitMirrorProps> = ({
  garmentImageUrl,
  garmentName = 'Selected Garment',
  recommendedSourceMode,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const segmenterRef = useRef<ImageSegmenter | null>(null);
  const garmentCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const smoothedPoseRef = useRef<{
    lsX: number;
    lsY: number;
    rsX: number;
    rsY: number;
  } | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [isExtractingGarment, setIsExtractingGarment] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sourceMode, setSourceMode] = useState<GarmentSourceMode>(
    recommendedSourceMode || 'product'
  );
  const [fitRegion, setFitRegion] = useState<FitRegion>('upper');
  const [showGuides, setShowGuides] = useState(true);

  const [widthScale, setWidthScale] = useState(1.95);
  const [verticalOffset, setVerticalOffset] = useState(-0.22);
  const [horizontalOffset, setHorizontalOffset] = useState(0);

  useEffect(() => {
    if (recommendedSourceMode) {
      setSourceMode(recommendedSourceMode);
    }
  }, [recommendedSourceMode, garmentImageUrl]);

  const getVisionFileset = () =>
    FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
    );

  const ensureClothesSegmenter = async (): Promise<ImageSegmenter> => {
    if (segmenterRef.current) return segmenterRef.current;
    const vision = await getVisionFileset();
    const segmenter = await ImageSegmenter.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
        delegate: 'GPU',
      },
      runningMode: 'IMAGE',
      outputCategoryMask: true,
      outputConfidenceMasks: false,
    });
    segmenterRef.current = segmenter;
    return segmenter;
  };

  const ensurePoseModel = async (): Promise<PoseLandmarker> => {
    if (poseLandmarkerRef.current) return poseLandmarkerRef.current;
    const vision = await getVisionFileset();
    const landmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.6,
      minPosePresenceConfidence: 0.6,
      minTrackingConfidence: 0.6,
    });
    poseLandmarkerRef.current = landmarker;
    return landmarker;
  };

  useEffect(() => {
    if (!garmentImageUrl) return;
    let cancelled = false;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      if (cancelled) return;
      const upperOnly = fitRegion === 'upper';

      if (sourceMode === 'model') {
        setIsExtractingGarment(true);
        setError(null);
        try {
          const segmenter = await ensureClothesSegmenter();
          if (!cancelled) {
            garmentCanvasRef.current = extractClothingCanvas(
              img,
              segmenter,
              upperOnly
            );
          }
        } catch {
          if (!cancelled) {
            garmentCanvasRef.current = cropToTightBounds(
              stripUniformBackground(img),
              upperOnly
            );
          }
        } finally {
          if (!cancelled) setIsExtractingGarment(false);
        }
      } else {
        garmentCanvasRef.current = cropToTightBounds(
          stripUniformBackground(img),
          upperOnly
        );
      }
    };
    img.src = garmentImageUrl;

    return () => {
      cancelled = true;
    };
  }, [garmentImageUrl, sourceMode, fitRegion]);

  const stopCamera = () => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    const video = videoRef.current;
    if (video?.srcObject) {
      (video.srcObject as MediaStream)
        .getTracks()
        .forEach((track) => track.stop());
      video.srcObject = null;
    }
    smoothedPoseRef.current = null;
    setCameraActive(false);
  };

  const startCamera = async () => {
    setError(null);
    setIsLoadingModel(true);

    try {
      const landmarker = await ensurePoseModel();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });

      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();

      setCameraActive(true);
      setIsLoadingModel(false);

      let lastVideoTime = -1;

      const renderLoop = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');

        if (video && canvas && ctx && video.readyState >= 2) {
          if (canvas.width !== video.videoWidth) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
          }

          ctx.save();
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          ctx.restore();

          if (video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime;
            const result = landmarker.detectForVideo(video, performance.now());
            const landmarks = result.landmarks?.[0];

            if (landmarks && landmarks.length > 12) {
              const leftShoulder = landmarks[11];
              const rightShoulder = landmarks[12];

              const rawLsX = (1 - leftShoulder.x) * canvas.width;
              const rawLsY = leftShoulder.y * canvas.height;
              const rawRsX = (1 - rightShoulder.x) * canvas.width;
              const rawRsY = rightShoulder.y * canvas.height;

              const prev = smoothedPoseRef.current;
              const alpha = 0.38;
              if (!prev) {
                smoothedPoseRef.current = {
                  lsX: rawLsX,
                  lsY: rawLsY,
                  rsX: rawRsX,
                  rsY: rawRsY,
                };
              } else {
                smoothedPoseRef.current = {
                  lsX: prev.lsX + alpha * (rawLsX - prev.lsX),
                  lsY: prev.lsY + alpha * (rawLsY - prev.lsY),
                  rsX: prev.rsX + alpha * (rawRsX - prev.rsX),
                  rsY: prev.rsY + alpha * (rawRsY - prev.rsY),
                };
              }
            }
          }

          const pose = smoothedPoseRef.current;
          const garment = garmentCanvasRef.current;

          if (pose && garment) {
            const { lsX, lsY, rsX, rsY } = pose;
            const centerX = (lsX + rsX) / 2;
            const centerY = (lsY + rsY) / 2;
            const shoulderDist = Math.hypot(rsX - lsX, rsY - lsY);
            const angle = Math.atan2(rsY - lsY, rsX - lsX);

            const drawWidth = shoulderDist * widthScale;
            const aspectRatio = garment.height / Math.max(garment.width, 1);
            const drawHeight = drawWidth * aspectRatio;

            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.rotate(angle);
            ctx.drawImage(
              garment,
              -drawWidth / 2 + drawWidth * horizontalOffset,
              drawHeight * verticalOffset,
              drawWidth,
              drawHeight
            );
            ctx.restore();

            if (showGuides) {
              ctx.save();
              ctx.strokeStyle = 'rgba(133, 112, 181, 0.85)';
              ctx.lineWidth = 2;
              ctx.setLineDash([5, 5]);
              ctx.beginPath();
              ctx.moveTo(lsX, lsY);
              ctx.lineTo(rsX, rsY);
              ctx.stroke();

              [
                [lsX, lsY],
                [rsX, rsY],
              ].forEach(([px, py]) => {
                ctx.beginPath();
                ctx.arc(px, py, 5, 0, Math.PI * 2);
                ctx.fillStyle = '#8570B5';
                ctx.fill();
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 1.5;
                ctx.stroke();
              });
              ctx.restore();
            }
          }
        }

        rafIdRef.current = requestAnimationFrame(renderLoop);
      };

      rafIdRef.current = requestAnimationFrame(renderLoop);
    } catch (err) {
      setIsLoadingModel(false);
      setError(
        err instanceof Error
          ? err.message
          : 'Camera permission denied or webcam unavailable.'
      );
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleCaptureSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `tonecraft-ar-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#DDD5C8] bg-white p-4 dark:border-[#383840] dark:bg-[#222226]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8570B5]">
            <Sparkles className="h-3.5 w-3.5" />
            Live On-Device AR Mirror
          </span>
          <h3 className="font-serif text-lg font-semibold">{garmentName}</h3>
        </div>

        <div className="flex items-center gap-2">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              disabled={isLoadingModel || isExtractingGarment || !garmentImageUrl}
              className="inline-flex items-center gap-2 rounded-xl bg-[#8570B5] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#735FA3] disabled:opacity-60"
            >
              {isLoadingModel || isExtractingGarment ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  {isExtractingGarment
                    ? 'Extracting Outfit...'
                    : 'Loading Full Pose Tracker...'}
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" />
                  Start Live AR Camera
                </>
              )}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCaptureSnapshot}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD5C8] px-3 py-2 text-xs font-semibold hover:bg-[#F8F6F2] dark:border-[#383840] dark:hover:bg-[#2D2D33]"
              >
                <Download className="h-3.5 w-3.5" />
                Save Snapshot
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <CameraOff className="h-3.5 w-3.5" />
                Stop
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8F6F2] p-2.5 text-xs dark:bg-[#18181B]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-medium text-[#555555] dark:text-[#A1A1AA]">
            <Scissors className="h-3.5 w-3.5 text-[#8570B5]" />
            Source:
          </span>
          <button
            type="button"
            onClick={() => setSourceMode('product')}
            className={`rounded-lg px-2.5 py-1 font-semibold transition ${
              sourceMode === 'product'
                ? 'bg-[#8570B5] text-white'
                : 'bg-white text-[#555555] dark:bg-[#252529] dark:text-[#A1A1AA]'
            }`}
          >
            Top-Only / Flat Jacket
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('model')}
            className={`rounded-lg px-2.5 py-1 font-semibold transition ${
              sourceMode === 'model'
                ? 'bg-[#8570B5] text-white'
                : 'bg-white text-[#555555] dark:bg-[#252529] dark:text-[#A1A1AA]'
            }`}
          >
            Extract from Person
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFitRegion(fitRegion === 'upper' ? 'full' : 'upper')}
            className="rounded-lg border border-[#DDD5C8] bg-white px-2.5 py-1 font-semibold text-[#555555] hover:border-[#8570B5] dark:border-[#383840] dark:bg-[#252529] dark:text-[#E4E4E7]"
          >
            Crop: {fitRegion === 'upper' ? 'Upper Body Only' : 'Full Outfit'}
          </button>

          <button
            type="button"
            onClick={() => setShowGuides((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
              showGuides
                ? 'bg-[#EEE9F6] text-[#8570B5] dark:bg-[#2E293D] dark:text-[#C4B5FD]'
                : 'bg-white text-[#666666] dark:bg-[#252529] dark:text-[#A1A1AA]'
            }`}
          >
            <Crosshair className="h-3 w-3" />
            Shoulder Dots
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </p>
      )}

      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#18181B]">
        <video ref={videoRef} playsInline muted className="hidden" />
        <canvas
          ref={canvasRef}
          className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
        />
        {!cameraActive && (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-white/80">
            <Camera className="mb-2 h-8 w-8 text-[#9D88CE]" />
            <p className="text-sm font-medium">
              Sit or stand about an arm&apos;s length from your webcam so both
              shoulders are visible
            </p>
            <p className="mt-1 text-xs text-white/60">
              Local webcam processing — video stays inside your browser.
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-[#666666] dark:text-[#A1A1AA]">
            Sleeve &amp; Shoulder Width ({Math.round(widthScale * 100)}%)
          </span>
          <input
            type="range"
            min="1.3"
            max="2.6"
            step="0.05"
            value={widthScale}
            onChange={(e) => setWidthScale(parseFloat(e.target.value))}
            className="accent-[#8570B5]"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-[#666666] dark:text-[#A1A1AA]">
            Collar Height ({verticalOffset.toFixed(2)})
          </span>
          <input
            type="range"
            min="-0.45"
            max="0.15"
            step="0.02"
            value={verticalOffset}
            onChange={(e) => setVerticalOffset(parseFloat(e.target.value))}
            className="accent-[#8570B5]"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-[#666666] dark:text-[#A1A1AA]">
            Left / Right Center ({horizontalOffset.toFixed(2)})
          </span>
          <input
            type="range"
            min="-0.2"
            max="0.2"
            step="0.01"
            value={horizontalOffset}
            onChange={(e) => setHorizontalOffset(parseFloat(e.target.value))}
            className="accent-[#8570B5]"
          />
        </label>
      </div>
    </div>
  );
};
