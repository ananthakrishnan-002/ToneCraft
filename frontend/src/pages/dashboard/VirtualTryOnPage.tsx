import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TryOnGeneratingOverlay } from "../../components/TryOnGeneratingOverlay";
import { SmartImageFitter } from "../../components/SmartImageFitter";
import { useToneCraft } from "../../context/ToneCraftContext";
import { ClothingCategory } from "../../types";

const viteEnv = (import.meta as { env?: Record<string, string> }).env;
const API_BASE_URL = (viteEnv?.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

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

type TryOnCategory = "upper_body" | "lower_body" | "dresses";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function mapClothingCategoryToTryOn(category: ClothingCategory): TryOnCategory | null {
  switch (category) {
    case "Tops":
    case "Outerwear":
      return "upper_body";
    case "Bottoms":
      return "lower_body";
    case "Dresses":
      return "dresses";
    case "Shoes":
    case "Accessories":
    default:
      return null;
  }
}

function inferCategoryFromName(name: string): TryOnCategory {
  if (/\b(dress|kurta|gown|jumpsuit|saree|tunic|anarkali)\b/i.test(name)) {
    return "dresses";
  }
  if (/\b(trouser|pant|jean|skirt|short|chino|jogger|legging)\b/i.test(name)) {
    return "lower_body";
  }
  return "upper_body";
}

function makeSafeFilename(name: string, ext: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  return `${slug || "rack_garment"}.${ext}`;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read garment preview."));
    reader.readAsDataURL(file);
  });
}

async function imageUrlToFile(src: string, itemName: string): Promise<File> {
  let res: Response;
  try {
    res = await fetch(src);
  } catch {
    throw new Error(
      "This rack photo could not be read directly (the image host may block browser CORS). Download it and use + Upload Garment Photo."
    );
  }

  if (!res.ok) {
    throw new Error(`Could not load garment photo (HTTP ${res.status}).`);
  }

  const blob = await res.blob();
  if (!blob.size) {
    throw new Error("Selected garment image is empty.");
  }

  if (ALLOWED_IMAGE_TYPES.has(blob.type)) {
    const normalizedType = blob.type === "image/jpg" ? "image/jpeg" : blob.type;
    const ext =
      normalizedType === "image/png"
        ? "png"
        : normalizedType === "image/webp"
        ? "webp"
        : "jpg";
    return new File([blob], makeSafeFilename(itemName, ext), { type: normalizedType });
  }

  // Fallback: re-encode unusual MIME types (e.g., AVIF) to PNG via canvas
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode the selected garment image."));
      el.src = objectUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context is unavailable.");
    ctx.drawImage(img, 0, 0);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Image encoding failed."))),
        "image/png"
      );
    });
    return new File([pngBlob], makeSafeFilename(itemName, "png"), { type: "image/png" });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function VirtualTryOnPage() {
  const {
    user,
    activeRack,
    closetItems,
    activeTryOnGarment,
    setActiveTryOnGarment,
    showToast,
  } = useToneCraft();

  const isMen = user.gender === "men";
  const rackTitle = isMen ? "My Menswear Rack" : "My Outfit Rack";

  // Person input state (supports BOTH file upload and webcam capture)
  const [inputMode, setInputMode] = useState<"upload" | "webcam">("upload");
  const [personFile, setPersonFile] = useState<File | null>(null);
  const [personPreview, setPersonPreview] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  // Garment input state (real image upload or selected from My Rack)
  const [garmentFile, setGarmentFile] = useState<File | null>(null);
  const [garmentPreview, setGarmentPreview] = useState<string | null>(null);
  const [selectedRackId, setSelectedRackId] = useState<string | null>(null);
  const [selectedGarmentName, setSelectedGarmentName] = useState<string | null>(null);
  const [loadingRackId, setLoadingRackId] = useState<string | null>(null);
  const [rackOnlyPicked, setRackOnlyPicked] = useState(false);
  const [category, setCategory] = useState<TryOnCategory>("upper_body");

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
  const loadSeqRef = useRef(0);
  const lastHandoffRef = useRef<string | null>(null);

  // Apply the same menswear rule as OutfitRack.tsx
  const genderFilteredRack = useMemo(() => {
    const base = !isMen
      ? activeRack
      : activeRack.filter(
          (item) =>
            item.category !== "Dresses" && !/dress|blouse|skirt/i.test(item.name)
        );
    // Keep picked items first without mutating context state
    return [...base].sort((a, b) => Number(b.picked) - Number(a.picked));
  }, [activeRack, isMen]);

  const visibleRackItems = useMemo(
    () =>
      rackOnlyPicked
        ? genderFilteredRack.filter((item) => item.picked)
        : genderFilteredRack,
    [genderFilteredRack, rackOnlyPicked]
  );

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

  const loadGarmentFromUrl = useCallback(
    async ({
      name,
      imageUrl,
      tryOnCategory,
      rackId,
      fromHandoff = false,
    }: {
      name: string;
      imageUrl: string;
      tryOnCategory: TryOnCategory;
      rackId: string | null;
      fromHandoff?: boolean;
    }) => {
      const seq = ++loadSeqRef.current;
      setLoadingRackId(rackId ?? "__handoff__");
      setError(null);
      setResultData(null);

      try {
        const file = await imageUrlToFile(imageUrl, name);
        const preview = await fileToDataUrl(file);
        if (seq !== loadSeqRef.current) return;

        setGarmentFile(file);
        setGarmentPreview(preview);
        setCategory(tryOnCategory);
        setSelectedRackId(rackId);
        setSelectedGarmentName(name);

        if (!fromHandoff) {
          showToast(`Selected "${name}" from ${rackTitle}`);
        }
      } catch (err) {
        if (seq !== loadSeqRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : "Could not load the selected garment photo.";
        setError(message);
      } finally {
        if (seq === loadSeqRef.current) {
          setLoadingRackId(null);
        }
      }
    },
    [rackTitle, showToast]
  );

  // Receive garments sent via "Wear" (OutfitRack) or "Try On" (VirtualClosetPage)
  useEffect(() => {
    if (!activeTryOnGarment?.imageUrl) return;
    const handoffKey = `${activeTryOnGarment.name}::${activeTryOnGarment.imageUrl}`;
    if (lastHandoffRef.current === handoffKey) return;
    lastHandoffRef.current = handoffKey;

    const matchedRack = genderFilteredRack.find(
      (item) =>
        item.imageUrl === activeTryOnGarment.imageUrl &&
        item.name === activeTryOnGarment.name
    );
    const matchedCloset = matchedRack
      ? undefined
      : closetItems.find(
          (item) =>
            item.imageUrl === activeTryOnGarment.imageUrl &&
            item.name === activeTryOnGarment.name
        );

    const sourceCategory = matchedRack?.category ?? matchedCloset?.category;
    const mappedCategory = sourceCategory
      ? mapClothingCategoryToTryOn(sourceCategory)
      : inferCategoryFromName(activeTryOnGarment.name);

    if (!mappedCategory) {
      setError(
        `"${activeTryOnGarment.name}" is in ${sourceCategory}, which CatVTON does not support. Choose a Top, Outerwear, Bottom, or Dress/Kurta.`
      );
      setActiveTryOnGarment(null);
      return;
    }

    void loadGarmentFromUrl({
      name: activeTryOnGarment.name,
      imageUrl: activeTryOnGarment.imageUrl,
      tryOnCategory: mappedCategory,
      rackId: matchedRack?.id ?? null,
      fromHandoff: true,
    });

    setActiveTryOnGarment(null);
  }, [
    activeTryOnGarment,
    closetItems,
    genderFilteredRack,
    loadGarmentFromUrl,
    setActiveTryOnGarment,
  ]);

  const handleSelectRackItem = (item: (typeof genderFilteredRack)[number]) => {
    const mapped = mapClothingCategoryToTryOn(item.category);
    if (!mapped) {
      setError(
        `Virtual Try-On supports Tops, Outerwear, Bottoms, and Dresses/Kurtas. "${item.name}" (${item.category}) isn't supported yet.`
      );
      return;
    }

    void loadGarmentFromUrl({
      name: item.name,
      imageUrl: item.imageUrl,
      tryOnCategory: mapped,
      rackId: item.id,
    });
  };

  // Option A: Handle local person image file upload (JPG / PNG / WebP)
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
      setError(
        "Unable to access webcam. Check browser camera permissions or switch to Upload Image."
      );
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

  // Custom garment file upload (JPG / PNG / WebP)
  const handleGarmentFileUpload = (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select a valid JPEG, PNG, or WebP garment photo.");
      return;
    }
    loadSeqRef.current += 1;
    setLoadingRackId(null);
    setSelectedRackId(null);
    setSelectedGarmentName(null);
    setError(null);
    setResultData(null);
    setGarmentFile(file);

    const reader = new FileReader();
    reader.onload = () => setGarmentPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const clearGarment = () => {
    loadSeqRef.current += 1;
    setLoadingRackId(null);
    setGarmentFile(null);
    setGarmentPreview(null);
    setSelectedRackId(null);
    setSelectedGarmentName(null);
    setResultData(null);
    if (garmentInputRef.current) {
      garmentInputRef.current.value = "";
    }
  };

  // Call FastAPI /api/tryon/generate
  const handleRunTryOn = async () => {
    if (!personFile || !garmentFile) {
      setError(
        "Please provide both your photo and an outfit before running Virtual Try-On."
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("person_image", personFile);
      formData.append("garment_image", garmentFile);
      formData.append("category", category);

      const token =
        localStorage.getItem('tonecraft_access_token');
      const headers: Record<string, string> = {};
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}/api/tryon/generate`, {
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
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Virtual Try-On request failed. Check that FastAPI is running on port 8000.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Virtual Try-On Studio</h1>
          <p className="text-sm text-slate-500">
            Upload a portrait or capture via webcam, pick an outfit from {rackTitle} or upload one, and synthesize a realistic fit.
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
            <div className="flex items-center justify-between gap-2">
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
                  onChange={(e) => {
                    handlePersonFileUpload(e.target.files?.[0]);
                    e.target.value = "";
                  }}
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

        {/* STEP 2: GARMENT UPLOAD OR PICK FROM RACK */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold text-slate-800">2. Select Outfit</h2>
              <div className="flex items-center gap-2">
                {garmentPreview && (
                  <button
                    type="button"
                    onClick={clearGarment}
                    className="text-xs font-medium text-rose-600 hover:text-rose-800"
                  >
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => garmentInputRef.current?.click()}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                >
                  + Upload Garment Photo
                </button>
              </div>
              <input
                ref={garmentInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  handleGarmentFileUpload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>

            <div
              onClick={() => garmentInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleGarmentFileUpload(e.dataTransfer.files?.[0]);
              }}
              className="relative aspect-[3/4] max-h-64 w-full rounded-lg border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50 flex flex-col items-center justify-center cursor-pointer overflow-hidden transition"
            >
              {loadingRackId ? (
                <div className="text-center p-4 space-y-1">
                  <p className="text-xs font-medium text-indigo-700">
                    Loading garment photo...
                  </p>
                </div>
              ) : garmentPreview ? (
                <>
                  <img
                    src={garmentPreview}
                    alt={selectedGarmentName || "Selected garment"}
                    className="w-full h-full object-contain bg-white p-2"
                  />
                  {selectedGarmentName && (
                    <span className="absolute top-2 left-2 max-w-[75%] truncate rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white">
                      {selectedRackId ? `Rack: ${selectedGarmentName}` : selectedGarmentName}
                    </span>
                  )}
                  <div className="absolute bottom-2 right-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAdjustTarget("garment");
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
                    Click or drag a garment photo here
                  </p>
                  <p className="text-xs text-slate-400">
                    Or pick an outfit from {rackTitle} below
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Garment Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TryOnCategory)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-800"
              >
                <option value="upper_body">Upper Body (Shirt / Jacket / Top)</option>
                <option value="lower_body">Lower Body (Trousers / Skirt)</option>
                <option value="dresses">Full Outfit / Dress / Kurta</option>
              </select>
            </div>

            {/* PICK FROM MY RACK */}
            <div className="space-y-2 border-t border-slate-100 pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  From {rackTitle} ({genderFilteredRack.length})
                </span>
                {genderFilteredRack.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRackOnlyPicked((prev) => !prev)}
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-medium transition ${
                      rackOnlyPicked
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {rackOnlyPicked ? "Picked only" : "Show all"}
                  </button>
                )}
              </div>

              {visibleRackItems.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-[11px] text-slate-500">
                  {rackOnlyPicked
                    ? "No items are marked Picked on your rack right now."
                    : `Your ${rackTitle} is empty. Add outfits inside Virtual Closet to pick them here.`}
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {visibleRackItems.map((item) => {
                    const supported = Boolean(mapClothingCategoryToTryOn(item.category));
                    const isSelected = selectedRackId === item.id;
                    const isLoadingThis = loadingRackId === item.id;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!supported || isLoadingThis}
                        onClick={() => handleSelectRackItem(item)}
                        title={
                          supported
                            ? `Use ${item.name} in Virtual Try-On`
                            : `${item.category} is not supported by CatVTON`
                        }
                        className={`flex items-center gap-2 rounded-lg border p-1.5 text-left transition ${
                          isSelected
                            ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-500/30"
                            : supported
                            ? "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50"
                            : "border-slate-200 bg-slate-50 opacity-55 cursor-not-allowed"
                        }`}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-11 w-10 shrink-0 rounded-md object-cover bg-slate-100"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] font-semibold text-slate-800">
                            {isLoadingThis ? "Loading..." : item.name}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/10"
                              style={{ backgroundColor: item.colorHex }}
                            />
                            <span className="truncate">
                              {supported ? item.category : "Not supported"}
                            </span>
                          </div>
                          {item.picked && supported && (
                            <span className="mt-0.5 inline-block rounded bg-indigo-100 px-1 py-0 text-[9px] font-semibold text-indigo-700">
                              Picked
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={loading || Boolean(loadingRackId) || !personFile || !garmentFile}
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
                Adjust &amp; Fit {adjustTarget === "person" ? "Portrait" : "Garment"} (768×1024)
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