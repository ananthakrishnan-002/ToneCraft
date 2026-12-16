import { TryOnGeneratingOverlay } from "../../components/TryOnGeneratingOverlay";
import { SmartImageFitter } from "../../components/SmartImageFitter";
﻿import React, { useEffect, useRef, useState } from "react";

interface TryOnMetrics {
  ssim: number;
  lpips: number;
  latency_seconds: number;
}

interface TryOnResponse {
  result_image: string;
  engine: string;
  category: string;
  metrics: TryOnMetrics;
}

interface PresetGarment {
  id: string;
  name: string;
  category: "upper_body" | "lower_body" | "dresses";
  color: string;
  accent: string;
}

const PRESET_GARMENTS: PresetGarment[] = [
  { id: "navy-blazer", name: "Navy Tailored Blazer", category: "upper_body", color: "#1e3a5f", accent: "#0f233c" },
  { id: "olive-jacket", name: "Olive Utility Jacket", category: "upper_body", color: "#4b5d3a", accent: "#2f3c24" },
  { id: "charcoal-tee", name: "Charcoal Crewneck Tee", category: "upper_body", color: "#2d3138", accent: "#181a1f" },
  { id: "burgundy-shirt", name: "Burgundy Casual Shirt", category: "upper_body", color: "#6e2639", accent: "#471522" },
  { id: "denim-jacket", name: "Classic Indigo Denim", category: "upper_body", color: "#355c8c", accent: "#203a5c" },
  { id: "emerald-kurta", name: "Emerald Tunic / Dress", category: "dresses", color: "#1d6352", accent: "#113d32" },
];

function createGarmentFile(preset: PresetGarment): Promise<File> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 640;
    const ctx = canvas.getContext("2d")!;

    // Clean white studio background for CatVTON padding
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Garment silhouette
    ctx.fillStyle = preset.color;
    ctx.strokeStyle = preset.accent;
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(175, 70);
    ctx.lineTo(220, 95);
    ctx.lineTo(292, 95);
    ctx.lineTo(337, 70);
    ctx.lineTo(445, 130);
    ctx.lineTo(475, 340);
    ctx.lineTo(410, 355);
    ctx.lineTo(385, 200);
    ctx.lineTo(385, preset.category === "dresses" ? 575 : 510);
    ctx.lineTo(127, preset.category === "dresses" ? 575 : 510);
    ctx.lineTo(127, 200);
    ctx.lineTo(102, 355);
    ctx.lineTo(37, 340);
    ctx.lineTo(67, 130);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Collar / placket detail
    ctx.beginPath();
    ctx.moveTo(256, 95);
    ctx.lineTo(256, preset.category === "dresses" ? 560 : 495);
    ctx.stroke();

    canvas.toBlob((blob) => {
      resolve(new File([blob!], `${preset.id}.png`, { type: "image/png" }));
    }, "image/png");
  });
}

export function VirtualTryOnPage() {
  // Person input state (supports BOTH file upload and webcam capture)
  const [inputMode, setInputMode] = useState<"upload" | "webcam">("upload");
  const [personFile, setPersonFile] = useState<File | null>(null);
  const [personPreview, setPersonPreview] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  // Garment input state
  const [garmentFile, setGarmentFile] = useState<File | null>(null);
  const [garmentPreview, setGarmentPreview] = useState<string | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PRESET_GARMENTS[0].id);
  const [category, setCategory] = useState<"upper_body" | "lower_body" | "dresses">("upper_body");

  // Output & evaluation state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultData, setResultData] = useState<TryOnResponse | null>(null);
  const [sliderPos, setSliderPos] = useState(50);
  const [adjustTarget, setAdjustTarget] = useState<"person" | "garment" | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const personInputRef = useRef<HTMLInputElement | null>(null);
  const garmentInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize default preset garment
  useEffect(() => {
    handleSelectPreset(PRESET_GARMENTS[0]);
  }, []);

  // Stop camera cleanly when switching tabs or leaving page
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleModeSwitch = (mode: "upload" | "webcam") => {
    setError(null);
    if (mode === "upload") {
      stopCamera();
    }
    setInputMode(mode);
  };

  // Option A: Handle local image file upload (JPG / PNG / WebP)
  const handlePersonFileUpload = (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select a valid JPEG, PNG, or WebP image.");
      return;
    }
    stopCamera();
    setError(null);
    setResultData(null);
    setPersonFile(file);

    const reader = new FileReader();
    reader.onload = () => setPersonPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  // Option B: Start webcam stream
  const startCamera = async () => {
    setError(null);
    setResultData(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 768 }, height: { ideal: 1024 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 50);
    } catch {
      setError("Unable to access webcam. Check browser camera permissions or switch to Upload Image.");
    }
  };

  // Capture still frame from webcam into a File
  const captureWebcamPhoto = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 768;
    canvas.height = video.videoHeight || 1024;
    const ctx = canvas.getContext("2d")!;

    // Mirror horizontally to match natural selfie preview
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL("image/png");
    setPersonPreview(dataUrl);

    canvas.toBlob((blob) => {
      if (blob) {
        setPersonFile(new File([blob], "webcam_capture.png", { type: "image/png" }));
      }
      stopCamera();
    }, "image/png");
  };

  // Garment preset selection
  const handleSelectPreset = async (preset: PresetGarment) => {
    setSelectedPresetId(preset.id);
    setCategory(preset.category);
    const file = await createGarmentFile(preset);
    setGarmentFile(file);

    const reader = new FileReader();
    reader.onload = () => setGarmentPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  // Custom garment file upload
  const handleGarmentFileUpload = (file: File | undefined) => {
    if (!file) return;
    setSelectedPresetId("custom");
    setGarmentFile(file);

    const reader = new FileReader();
    reader.onload = () => setGarmentPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  // Call FastAPI /api/tryon/generate
  const handleRunTryOn = async () => {
    if (!personFile || !garmentFile) {
      setError("Please provide both your photo and an outfit before running Virtual Try-On.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("person_image", personFile);
      formData.append("garment_image", garmentFile);
      formData.append("category", category);

      const token = localStorage.getItem("token") || localStorage.getItem("access_token");
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch("http://127.0.0.1:8000/api/tryon/generate", {
        method: "POST",
        headers,
        body: formData,
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.detail || `Server responded with HTTP ${response.status}`);
      }

      const data: TryOnResponse = await response.json();
      setResultData(data);
      setSliderPos(50);
    } catch (err: any) {
      setError(err.message || "Virtual Try-On request failed. Check that FastAPI is running on port 8000.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Virtual Try-On Studio</h1>
          <p className="text-sm text-slate-500">
            Upload a portrait or capture via webcam, choose a garment, and synthesize a realistic fit.
          </p>
        </div>
        {resultData && (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
            Engine: {resultData.engine}
          </span>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* STEP 1: PERSON PHOTO (UPLOAD OR WEBCAM) */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">1. Your Photo</h2>
              <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => handleModeSwitch("upload")}
                  className={`px-2.5 py-1 rounded-md transition ${
                    inputMode === "upload"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Upload Image
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch("webcam")}
                  className={`px-2.5 py-1 rounded-md transition ${
                    inputMode === "webcam"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Use Webcam
                </button>
              </div>
            </div>

            {inputMode === "upload" ? (
              <div
                onClick={() => personInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handlePersonFileUpload(e.dataTransfer.files?.[0]);
                }}
                className="relative aspect-[3/4] w-full rounded-lg border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50 flex flex-col items-center justify-center cursor-pointer overflow-hidden transition"
              >
                {personPreview ? (
                  <>
                    <img
                      src={personPreview}
                      alt="Uploaded person"
                      className="w-full h-full object-contain bg-white"
                    />
                    <div className="absolute bottom-2 right-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAdjustTarget("person");
                        }}
                        className="bg-indigo-600/90 hover:bg-indigo-700 text-white text-xs px-2.5 py-1 rounded-md shadow"
                      >
                        Fit / White BG
                      </button>
                      <span className="bg-black/70 text-white text-xs px-2.5 py-1 rounded-md">
                        Change Photo
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="text-center p-4 space-y-1">
                    <p className="text-sm font-medium text-slate-700">
                      Click or drag a photo here
                    </p>
                    <p className="text-xs text-slate-400">
                      Front-facing portrait (JPG, PNG, WebP up to 8 MB)
                    </p>
                  </div>
                )}
                <input
                  ref={personInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handlePersonFileUpload(e.target.files?.[0])}
                />
              </div>
            ) : (
              <div className="relative aspect-[3/4] w-full rounded-lg border border-slate-200 bg-slate-900 flex flex-col items-center justify-center overflow-hidden">
                {cameraActive ? (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover -scale-x-100"
                    />
                    <button
                      type="button"
                      onClick={captureWebcamPhoto}
                      className="absolute bottom-3 px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-lg"
                    >
                      Capture Snapshot
                    </button>
                  </>
                ) : personPreview ? (
                  <>
                    <img
                      src={personPreview}
                      alt="Captured snapshot"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={startCamera}
                      className="absolute bottom-3 px-3 py-1.5 rounded-md bg-black/75 text-white text-xs font-medium"
                    >
                      Retake with Webcam
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
                  >
                    Turn On Camera
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* STEP 2: GARMENT SELECTION OR UPLOAD */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">2. Select Outfit</h2>
              <button
                type="button"
                onClick={() => garmentInputRef.current?.click()}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                + Upload Garment Photo
              </button>
              <input
                ref={garmentInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleGarmentFileUpload(e.target.files?.[0])}
              />
            </div>

            <div className="relative aspect-[3/4] max-h-60 w-full rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden">
              {garmentPreview ? (
                <>
                  <img
                    src={garmentPreview}
                    alt="Selected garment"
                    className="max-h-full max-w-full object-contain p-2"
                  />
                  <button
                    type="button"
                    onClick={() => setAdjustTarget("garment")}
                    className="absolute bottom-2 right-2 bg-indigo-600/90 hover:bg-indigo-700 text-white text-xs px-2.5 py-1 rounded-md shadow"
                  >
                    Fit / White BG
                  </button>
                </>
              ) : (
                <span className="text-xs text-slate-400">No garment selected</span>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Garment Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="upper_body">Upper Body (Shirt / Jacket / Top)</option>
                <option value="lower_body">Lower Body (Trousers / Skirt)</option>
                <option value="dresses">Full Outfit / Dress / Kurta</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {PRESET_GARMENTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPreset(item)}
                  className={`flex items-center gap-2 p-2 rounded-lg border text-left text-xs transition ${
                    selectedPresetId === item.id
                      ? "border-indigo-600 bg-indigo-50/60 font-semibold text-slate-900"
                      : "border-slate-200 hover:border-slate-300 text-slate-700"
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate">{item.name}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={loading || !personFile || !garmentFile}
            onClick={handleRunTryOn}
            className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-sm font-semibold transition shadow-sm"
          >
            {loading ? "Generating Try-On (~80–100s)..." : "Fit Selected Outfit to Photo"}
          </button>
        </div>

        {/* STEP 3: BEFORE / AFTER COMPARISON & METRICS */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">3. Try-On Result</h2>
              {resultData && (
                <a
                  href={resultData.result_image}
                  download="tonecraft_tryon.png"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                >
                  Download PNG
                </a>
              )}
            </div>

            <div className="relative aspect-[3/4] w-full rounded-lg border border-slate-200 bg-slate-50 overflow-hidden select-none">
              {resultData && personPreview ? (
                <>
                  {/* Synthesized After Image */}
                  <img
                    src={resultData.result_image}
                    alt="Try-on output"
                    className="w-full h-full object-cover"
                  />
                  {/* Original Before Image Clipped by Slider */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    <img
                      src={personPreview}
                      alt="Original before"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {/* Divider Line */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow"
                    style={{ left: `${sliderPos}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPos}
                    onChange={(e) => setSliderPos(Number(e.target.value))}
                    aria-label="Before and After Comparison"
                    className="absolute bottom-3 left-3 right-3 accent-indigo-600 cursor-ew-resize"
                  />
                </>
              ) : loading ? (
                <TryOnGeneratingOverlay
                  isGenerating={loading}
                  engineLabel="CatVTON Diffusion"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6 text-center text-xs text-slate-400">
                  Your synthesized outfit preview and Before/After slider will appear here.
                </div>
              )}
            </div>
          </div>

          {resultData && (
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
              <div className="p-2 rounded-lg bg-slate-50">
                <div className="text-[11px] text-slate-500">SSIM</div>
                <div className="text-sm font-bold text-slate-800">
                  {resultData.metrics.ssim}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-50">
                <div className="text-[11px] text-slate-500">LPIPS (VGG)</div>
                <div className="text-sm font-bold text-slate-800">
                  {resultData.metrics.lpips}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-50">
                <div className="text-[11px] text-slate-500">Latency</div>
                <div className="text-sm font-bold text-slate-800">
                  {resultData.metrics.latency_seconds}s
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {adjustTarget && (adjustTarget === "person" ? personPreview : garmentPreview) && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Adjust & Fit {adjustTarget === "person" ? "Portrait" : "Garment"} (768×1024)
              </h3>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Drag to center and zoom out to add a clean white studio background.
            </p>
            <SmartImageFitter
              imageSrc={(adjustTarget === "person" ? personPreview : garmentPreview)!}
              targetWidth={768}
              targetHeight={1024}
              onCancel={() => setAdjustTarget(null)}
              onApply={(fittedFile, previewUrl) => {
                if (adjustTarget === "person") {
                  setPersonFile(fittedFile);
                  setPersonPreview(previewUrl);
                } else {
                  setSelectedPresetId("custom");
                  setGarmentFile(fittedFile);
                  setGarmentPreview(previewUrl);
                }
                setAdjustTarget(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default VirtualTryOnPage;

