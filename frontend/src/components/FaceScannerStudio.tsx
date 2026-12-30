import React, { useEffect, useRef, useState } from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

interface FaceRingBox {
  cx: number;
  cy: number;
  r: number;
}

interface RecommendationCard {
  id: string;
  title: string;
  image_url: string;
  reason: string;
  beard?: string;
  barber_note?: string;
}

interface AnalysisResult {
  face_shape: string;
  confidence: number;
  summary: string;
  frame_size_hint: string;
  season_palette: {
    frame_materials: string[];
    lens_tints: { name: string; hex: string }[];
    reason: string;
  };
  sunglasses: RecommendationCard[];
  haircuts: RecommendationCard[];
  has_profile?: boolean;
}

type LandmarkPt = { x: number; y: number };

const TARGET_FRAMES = 20;
const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.15;

const env = (import.meta as { env?: Record<string, string> }).env;
const API_BASE =
  env?.VITE_API_URL ||
  env?.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000";

export const FaceScannerStudio: React.FC<{ token: string }> = ({ token }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const uploadedImgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const imageLandmarkerRef = useRef<FaceLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const validBufferRef = useRef<Record<string, number>[]>([]);
  const uploadedUrlRef = useRef<string | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const [sourceMode, setSourceMode] = useState<"webcam" | "upload">("webcam");
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  // Zoom / size & drag-to-center framing state
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusHint, setStatusHint] = useState("Position your face inside the ring");
  const [ringBox, setRingBox] = useState<FaceRingBox>({ cx: 320, cy: 240, r: 120 });
  const [isAligned, setIsAligned] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<"sunglasses" | "haircuts">("sunglasses");

  const clampZoom = (value: number) =>
    Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(value.toFixed(2))));

  const clampPan = (nextPan: { x: number; y: number }) => {
    const rect = stageRef.current?.getBoundingClientRect();
    const maxX = rect ? rect.width * 0.65 : 260;
    const maxY = rect ? rect.height * 0.85 : 280;
    return {
      x: Math.min(maxX, Math.max(-maxX, nextPan.x)),
      y: Math.min(maxY, Math.max(-maxY, nextPan.y)),
    };
  };

  const setZoomValue = (value: number) => {
    const next = clampZoom(value);
    setZoom(next);
    setPan((prev) => clampPan(prev));
  };

  const centerFace = () => {
    setPan({ x: 0, y: 0 });
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const resetViewport = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    dragStartRef.current = null;
    setIsDragging(false);
  };

  // Load saved face-shape & eyewear profile on mount
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/style-profile/profile`, {
          headers: {
            Authorization: `Bearer ${
              token || localStorage.getItem("tonecraft_access_token") || ""
            }`,
          },
        });
        if (!res.ok || cancelled) return;
        const data: AnalysisResult = await res.json();
        if (!cancelled && data.has_profile) {
          setResult(data);
        }
      } catch {
        // Ignore initial preload failure; user can still scan
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Initialize MediaPipe FaceLandmarker (pinned to 1.5.0 WASM) for both VIDEO and IMAGE modes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm"
      );
      const baseOptions = {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        delegate: "GPU" as const,
      };

      const [videoLandmarker, imageLandmarker] = await Promise.all([
        FaceLandmarker.createFromOptions(vision, {
          baseOptions,
          runningMode: "VIDEO",
          numFaces: 1,
        }),
        FaceLandmarker.createFromOptions(vision, {
          baseOptions,
          runningMode: "IMAGE",
          numFaces: 1,
        }),
      ]);

      if (!cancelled) {
        landmarkerRef.current = videoLandmarker;
        imageLandmarkerRef.current = imageLandmarker;
      } else {
        videoLandmarker.close();
        imageLandmarker.close();
      }
    })();

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      landmarkerRef.current?.close();
      imageLandmarkerRef.current?.close();
      if (uploadedUrlRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(uploadedUrlRef.current);
      }
    };
  }, []);

  const dist = (a: LandmarkPt, b: LandmarkPt) => Math.hypot(a.x - b.x, a.y - b.y);

  const angleDeg = (a: LandmarkPt, b: LandmarkPt, c: LandmarkPt) => {
    const v1x = a.x - b.x;
    const v1y = a.y - b.y;
    const v2x = c.x - b.x;
    const v2y = c.y - b.y;
    const dot = v1x * v2x + v1y * v2y;
    const mag = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y) + 1e-9;
    return (Math.acos(Math.min(1, Math.max(-1, dot / mag))) * 180) / Math.PI;
  };

  const computeRatiosAndRing = (
    landmarks: { x: number; y: number }[],
    width: number,
    height: number
  ) => {
    const pts = landmarks.map((lm) => ({ x: lm.x * width, y: lm.y * height }));
    const top = pts[10];
    const chin = pts[152];
    const cheekL = pts[234];
    const cheekR = pts[454];
    const jawL = pts[172];
    const jawR = pts[397];
    const foreL = pts[54];
    const foreR = pts[284];
    const nose = pts[1];
    const irisL = pts[468] ?? pts[33];
    const irisR = pts[473] ?? pts[263];

    const centerX = (cheekL.x + cheekR.x) / 2;
    const centerY = (top.y + chin.y) / 2;
    const radius = Math.max(dist(cheekL, cheekR), dist(top, chin)) * 0.62;
    const cheekWidth = dist(cheekL, cheekR);
    const noseOffset = Math.abs(nose.x - centerX) / (cheekWidth + 1e-6);
    const eyeTiltDeg = Math.abs(
      (Math.atan2(irisR.y - irisL.y, irisR.x - irisL.x) * 180) / Math.PI
    );

    return {
      ring: { cx: centerX, cy: centerY, r: radius },
      cheekWidth,
      noseOffset,
      eyeTiltDeg,
      ratios: {
        length_ratio: dist(top, chin) / cheekWidth,
        jaw_ratio: dist(jawL, jawR) / cheekWidth,
        forehead_ratio: dist(foreL, foreR) / cheekWidth,
        jaw_angle: angleDeg(jawL, chin, jawR),
        inter_iris_ratio: dist(irisL, irisR) / cheekWidth,
      },
    };
  };

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanning(false);
  };

  const submitRatios = async (ratios: Record<string, number>) => {
    stopCamera();
    setProgress(100);
    setStatusHint("Generating sunglasses & haircut matches...");

    try {
      const res = await fetch(`${API_BASE}/api/style-profile/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${
            token || localStorage.getItem("tonecraft_access_token") || ""
          }`,
        },
        body: JSON.stringify({ ratios, save_to_profile: true }),
      });
      if (res.ok) {
        setResult(await res.json());
        setStatusHint("Face geometry profile saved");
      } else {
        setStatusHint("Could not save profile — check login session");
      }
    } catch {
      setStatusHint("Network error reaching ToneCraft backend");
    }
  };

  const submitStabilizedRatios = async () => {
    const frames = validBufferRef.current;
    if (!frames.length) return;
    const keys = [
      "length_ratio",
      "jaw_ratio",
      "forehead_ratio",
      "jaw_angle",
      "inter_iris_ratio",
    ];
    const averaged: Record<string, number> = {};
    for (const k of keys) {
      averaged[k] = frames.reduce((acc, f) => acc + f[k], 0) / frames.length;
    }
    await submitRatios(averaged);
  };

  const detectLoop = () => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !landmarker || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(detectLoop);
      return;
    }

    const w = video.videoWidth;
    const h = video.videoHeight;
    const detections = landmarker.detectForVideo(video, performance.now());

    if (!detections.faceLandmarks?.length) {
      setIsAligned(false);
      setStatusHint("No face detected - step into even light");
      rafRef.current = requestAnimationFrame(detectLoop);
      return;
    }

    const metrics = computeRatiosAndRing(detections.faceLandmarks[0], w, h);
    setRingBox(metrics.ring);

    if (metrics.cheekWidth / w < 0.22) {
      setIsAligned(false);
      setStatusHint("Move slightly closer to the camera");
    } else if (metrics.noseOffset > 0.12 || metrics.eyeTiltDeg > 8) {
      setIsAligned(false);
      setStatusHint("Look straight ahead and keep head level");
    } else {
      setIsAligned(true);
      setStatusHint("Hold steady - scanning facial geometry...");
      validBufferRef.current.push(metrics.ratios);

      const pct = Math.min(
        100,
        Math.round((validBufferRef.current.length / TARGET_FRAMES) * 100)
      );
      setProgress(pct);

      if (validBufferRef.current.length >= TARGET_FRAMES) {
        submitStabilizedRatios();
        return;
      }
    }

    rafRef.current = requestAnimationFrame(detectLoop);
  };

  const startScan = async () => {
    if (!landmarkerRef.current) {
      setStatusHint("Face model still loading — try again in a second");
      return;
    }
    setSourceMode("webcam");
    resetViewport();
    setResult(null);
    setProgress(0);
    validBufferRef.current = [];
    setScanning(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        detectLoop();
      }
    } catch {
      setScanning(false);
      setStatusHint("Camera access blocked — allow webcam permissions or insert an image");
    }
  };

  const analyzeUploadedImage = async () => {
    const img = uploadedImgRef.current;
    const landmarker = imageLandmarkerRef.current;
    if (!img || !img.complete || !img.naturalWidth) return;

    if (!landmarker) {
      setStatusHint("Face model still loading — try again in a second");
      return;
    }

    setResult(null);
    setProgress(35);
    setStatusHint("Detecting facial landmarks from uploaded portrait...");

    const detections = landmarker.detect(img);
    if (!detections.faceLandmarks?.length) {
      setIsAligned(false);
      setProgress(0);
      setStatusHint("No face detected in image — use a clearer front-facing portrait");
      return;
    }

    const metrics = computeRatiosAndRing(
      detections.faceLandmarks[0],
      img.naturalWidth,
      img.naturalHeight
    );

    // Map landmark coordinates accurately onto the object-contain rendered box inside 640x480
    const stageW = 640;
    const stageH = 480;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const stageRatio = stageW / stageH;

    let renderW = stageW;
    let renderH = stageH;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > stageRatio) {
      renderH = stageW / imgRatio;
      offsetY = (stageH - renderH) / 2;
    } else {
      renderW = stageH * imgRatio;
      offsetX = (stageW - renderW) / 2;
    }

    setRingBox({
      cx: offsetX + (metrics.ring.cx / img.naturalWidth) * renderW,
      cy: offsetY + (metrics.ring.cy / img.naturalHeight) * renderH,
      r: Math.min(180, (metrics.ring.r / img.naturalWidth) * renderW),
    });
    setIsAligned(true);
    await submitRatios(metrics.ratios);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setStatusHint("Please select a valid PNG, JPG, or WEBP image");
      return;
    }

    stopCamera();
    resetViewport();
    if (uploadedUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(uploadedUrlRef.current);
    }

    const nextUrl = URL.createObjectURL(file);
    uploadedUrlRef.current = nextUrl;
    setUploadedImageUrl(nextUrl);
    setSourceMode("upload");
    setProgress(0);
    setStatusHint("Analyzing uploaded image...");
  };

  const switchToWebcam = () => {
    setSourceMode("webcam");
    resetViewport();
    setProgress(0);
    setIsAligned(false);
    setStatusHint("Position your face inside the ring");
  };

  const canAdjustFrame =
    sourceMode === "webcam" ? scanning : Boolean(uploadedImageUrl);
  const isCentered = pan.x === 0 && pan.y === 0;
  const circumference = 2 * Math.PI * ringBox.r;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="mx-auto max-w-5xl space-y-6 rounded-3xl border border-[#252525]/10 bg-[#F8F6F2] p-6 text-[#252525] shadow-sm">
      {/* Scanner Card */}
      <div className="rounded-2xl border border-[#252525]/10 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-[#252525]/10 bg-[#F8F6F2] p-1">
            <button
              type="button"
              onClick={switchToWebcam}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                sourceMode === "webcam"
                  ? "bg-[#8570B5] text-white"
                  : "text-[#252525]/75 hover:text-[#252525]"
              }`}
            >
              Webcam
            </button>
            <button
              type="button"
              onClick={() => {
                setSourceMode("upload");
                stopCamera();
                fileInputRef.current?.click();
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                sourceMode === "upload"
                  ? "bg-[#8570B5] text-white"
                  : "text-[#252525]/75 hover:text-[#252525]"
              }`}
            >
              Insert Image
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImageFileChange}
            className="hidden"
          />

          {sourceMode === "upload" && uploadedImageUrl && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg border border-[#252525]/15 bg-[#F8F6F2] px-3 py-1.5 text-xs font-medium text-[#252525] transition hover:bg-[#EEE9F6]"
              >
                Change Image
              </button>
              <button
                type="button"
                onClick={analyzeUploadedImage}
                className="rounded-lg bg-[#252525] px-3 py-1.5 text-xs font-medium text-[#F8F6F2] transition hover:bg-[#383838]"
              >
                Re-analyze Image
              </button>
            </div>
          )}
        </div>

        {/* Interactive Framing Stage (Zoom + Drag-to-Center) */}
        <div
          ref={stageRef}
          onWheel={(e) => {
            if (!canAdjustFrame) return;
            e.preventDefault();
            setZoomValue(zoom + (e.deltaY < 0 ? 0.1 : -0.1));
          }}
          onPointerDown={(e) => {
            if (!canAdjustFrame) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setIsDragging(true);
            dragStartRef.current = {
              x: e.clientX - pan.x,
              y: e.clientY - pan.y,
            };
          }}
          onPointerMove={(e) => {
            if (!dragStartRef.current || !canAdjustFrame) return;
            setPan(
              clampPan({
                x: e.clientX - dragStartRef.current.x,
                y: e.clientY - dragStartRef.current.y,
              })
            );
          }}
          onPointerUp={() => {
            dragStartRef.current = null;
            setIsDragging(false);
          }}
          onPointerCancel={() => {
            dragStartRef.current = null;
            setIsDragging(false);
          }}
          className={`relative mx-auto aspect-[4/3] w-full max-w-[640px] touch-none overflow-hidden rounded-2xl border border-[#252525]/15 bg-[#1C1B1F] ${
            canAdjustFrame
              ? isDragging
                ? "cursor-grabbing"
                : "cursor-grab"
              : ""
          }`}
        >
          <div
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transformOrigin: "center center",
            }}
            className={`relative flex h-full w-full items-center justify-center ${
              isDragging ? "" : "transition-transform duration-150 ease-out"
            }`}
          >
            {sourceMode === "webcam" ? (
              <video
                ref={videoRef}
                muted
                playsInline
                className="h-full w-full -scale-x-100 object-cover object-top"
              />
            ) : uploadedImageUrl ? (
              <img
                ref={uploadedImgRef}
                src={uploadedImageUrl}
                alt="Uploaded face portrait"
                draggable={false}
                onLoad={analyzeUploadedImage}
                className="h-full w-full select-none object-contain"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-[#F8F6F2]/80">
                <p className="text-sm font-medium">
                  Insert a front-facing portrait to analyze face geometry.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-full bg-[#8570B5] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#725DA3]"
                >
                  Choose Image
                </button>
              </div>
            )}

            {(scanning || (sourceMode === "upload" && isAligned)) && (
              <svg
                viewBox="0 0 640 480"
                className={`pointer-events-none absolute inset-0 h-full w-full ${
                  sourceMode === "webcam" ? "-scale-x-100" : ""
                }`}
              >
                <circle
                  cx={ringBox.cx}
                  cy={ringBox.cy}
                  r={ringBox.r}
                  fill="none"
                  stroke="rgba(248,246,242,0.28)"
                  strokeWidth="6"
                  strokeDasharray="6 6"
                />
                <circle
                  cx={ringBox.cx}
                  cy={ringBox.cy}
                  r={ringBox.r}
                  fill="none"
                  stroke={isAligned ? "#8B6FE8" : "#E4DCF4"}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  transform={`rotate(-90 ${ringBox.cx} ${ringBox.cy})`}
                  className="transition-all duration-100 ease-out"
                />
              </svg>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 px-4">
            {scanning ? (
              <div className="flex items-center gap-2 rounded-full border border-[#E4DCF4]/40 bg-[#252525]/85 px-4 py-1.5 text-sm font-medium text-[#F8F6F2] backdrop-blur-md">
                <span>{statusHint}</span>
                <span className="text-[#E4DCF4]">·</span>
                <span className="font-semibold text-[#E4DCF4]">{progress}%</span>
              </div>
            ) : sourceMode === "webcam" ? (
              <button
                type="button"
                onClick={startScan}
                className="rounded-full bg-[#252525] px-6 py-2.5 text-sm font-semibold text-[#F8F6F2] shadow-lg transition hover:bg-[#383838]"
              >
                {result ? "Rescan Face Geometry" : "Start Face Scan"}
              </button>
            ) : null}
          </div>
        </div>

        {/* Size / Zoom & Drag-to-Center Bar */}
        {canAdjustFrame && (
          <div className="mx-auto mt-3 flex max-w-[640px] flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#252525]/10 bg-[#F8F6F2] px-3.5 py-2 text-xs text-[#252525]">
            <div className="flex items-center gap-2">
              <span className="font-medium text-[#252525]/75">Size & Framing</span>
              {!isCentered && (
                <button
                  type="button"
                  onClick={centerFace}
                  className="rounded-lg border border-[#8570B5]/30 bg-white px-2.5 py-1 font-medium text-[#5F4B8B] transition hover:bg-[#EEE9F6]"
                >
                  Center Face
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomValue(zoom - ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out"
                className="rounded-lg border border-[#252525]/15 bg-white px-2.5 py-1 font-semibold text-[#252525] transition hover:bg-[#EEE9F6] disabled:opacity-40"
              >
                −
              </button>

              <input
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoomValue(parseFloat(e.target.value))}
                aria-label="Zoom level"
                className="h-1.5 w-24 cursor-pointer accent-[#8570B5] sm:w-28"
              />

              <button
                type="button"
                onClick={() => setZoomValue(zoom + ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
                className="rounded-lg border border-[#252525]/15 bg-white px-2.5 py-1 font-semibold text-[#252525] transition hover:bg-[#EEE9F6] disabled:opacity-40"
              >
                +
              </button>

              <span className="min-w-[3.25rem] rounded-md border border-[#252525]/10 bg-white px-2 py-0.5 text-center font-semibold text-[#252525]">
                {Math.round(zoom * 100)}%
              </span>

              {(zoom !== 1 || !isCentered) && (
                <button
                  type="button"
                  onClick={resetViewport}
                  className="rounded-lg border border-[#7C5CFA]/25 bg-[#EEE9F6] px-2.5 py-1 font-medium text-[#5F4B8B] transition hover:bg-[#E4DCF4]"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[#252525]/70">
          <span>
            {canAdjustFrame
              ? `${statusHint} · Drag to center, scroll or slide to adjust size`
              : statusHint}
          </span>
          {scanning && (
            <button
              type="button"
              onClick={stopCamera}
              className="rounded-lg border border-[#252525]/15 bg-[#F8F6F2] px-3 py-1.5 font-medium text-[#252525] transition hover:bg-[#EEE9F6]"
            >
              Stop Camera
            </button>
          )}
        </div>
      </div>

      {/* Analysis Results */}
      {result && (
        <div className="space-y-6 rounded-2xl border border-[#252525]/10 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#252525]/10 pb-4">
            <div>
              <span className="inline-flex items-center rounded-full border border-[#7C5CFA]/20 bg-[#EEE9F6] px-3 py-0.5 text-xs font-semibold tracking-wide text-[#252525]">
                Detected Geometry · {Math.round(result.confidence * 100)}% Match
              </span>
              <h2
                className="mt-2 text-2xl font-semibold capitalize text-[#252525]"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {result.face_shape} Face Shape
              </h2>
              <p className="mt-1 text-sm text-[#252525]/75">{result.summary}</p>
            </div>

            <div className="flex gap-1.5 rounded-xl border border-[#252525]/10 bg-[#F8F6F2] p-1">
              <button
                type="button"
                onClick={() => setActiveTab("sunglasses")}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  activeTab === "sunglasses"
                    ? "bg-[#252525] text-[#F8F6F2] shadow-sm"
                    : "text-[#252525]/70 hover:bg-[#EEE9F6] hover:text-[#252525]"
                }`}
              >
                Sunglasses & Tints ({result.sunglasses.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("haircuts")}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  activeTab === "haircuts"
                    ? "bg-[#252525] text-[#F8F6F2] shadow-sm"
                    : "text-[#252525]/70 hover:bg-[#EEE9F6] hover:text-[#252525]"
                }`}
              >
                Haircuts & Beard ({result.haircuts.length})
              </button>
            </div>
          </div>

          {activeTab === "sunglasses" && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#7C5CFA]/20 bg-[#EEE9F6]/75 p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#252525]/60">
                  Recommended Fit & Seasonal Finish
                </p>
                <p className="mt-1 text-sm font-medium text-[#252525]">
                  Size:{" "}
                  <span className="rounded-md border border-[#252525]/10 bg-white px-2 py-0.5 text-[#252525]">
                    {result.frame_size_hint}
                  </span>{" "}
                  · {result.season_palette.frame_materials.slice(0, 2).join(" or ")}
                </p>
                <p className="mt-1 text-xs text-[#252525]/75">
                  {result.season_palette.reason}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {result.season_palette.lens_tints.map((tint) => (
                  <div
                    key={tint.name}
                    className="flex items-center gap-1.5 rounded-full border border-[#252525]/10 bg-white px-3 py-1 text-xs font-medium text-[#252525]"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-[#252525]/25"
                      style={{ backgroundColor: tint.hex }}
                    />
                    {tint.name}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {(activeTab === "sunglasses" ? result.sunglasses : result.haircuts).map(
              (item) => (
                <div
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#252525]/10 bg-[#F8F6F2]/60 shadow-sm transition hover:border-[#7C5CFA]/40 hover:bg-white"
                >
                  <div className="aspect-[4/3] overflow-hidden border-b border-[#252525]/10 bg-[#18181B]">
                    <img
                      src={item.image_url}
                      alt={item.title}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.dataset.fallbackApplied) return;
                        img.dataset.fallbackApplied = "1";
                        img.src =
                          activeTab === "sunglasses"
                            ? "/eyewear/wayfarer.webp"
                            : "/haircuts/side-part.webp";
                      }}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                    <div>
                      <h3 className="text-base font-semibold text-[#252525]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#252525]/75">
                        {item.reason}
                      </p>
                    </div>
                    {item.beard && (
                      <div className="space-y-1.5 rounded-xl border border-[#252525]/10 bg-white p-2.5 text-xs">
                        <p className="font-semibold text-[#252525]">
                          Beard:{" "}
                          <span className="font-medium text-[#5B43B8]">
                            {item.beard}
                          </span>
                        </p>
                        {item.barber_note && (
                          <p className="italic text-[#252525]/70">
                            "{item.barber_note}"
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
