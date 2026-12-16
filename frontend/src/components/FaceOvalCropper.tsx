import React, { useEffect, useRef, useState } from "react";

interface FaceOvalCropperProps {
  imageSrc: string;
  onConfirm: (alignedDataUrl: string, alignedFile: File) => void;
  onCancel?: () => void;
}

export const FaceOvalCropper: React.FC<FaceOvalCropperProps> = ({
  imageSrc,
  onConfirm,
  onCancel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const CANVAS_W = 360;
  const CANVAS_H = 440;

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      const fitScale = Math.max(CANVAS_W / img.width, CANVAS_H / img.height);
      setZoom(Number(fitScale.toFixed(3)));
      setOffset({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const drawW = img.width * zoom;
    const drawH = img.height * zoom;
    const drawX = (CANVAS_W - drawW) / 2 + offset.x;
    const drawY = (CANVAS_H - drawH) / 2 + offset.y;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    // Darken region outside the central oval guide
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.62)";
    ctx.beginPath();
    ctx.rect(0, 0, CANVAS_W, CANVAS_H);
    ctx.ellipse(CANVAS_W / 2, CANVAS_H / 2 - 10, 105, 140, 0, 0, Math.PI * 2, true);
    ctx.fill();

    // Dashed oval face alignment outline
    ctx.strokeStyle = "#818cf8";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(CANVAS_W / 2, CANVAS_H / 2 - 10, 105, 140, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }, [zoom, offset, imageSrc]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handlePointerUp = () => setIsDragging(false);

  const exportAlignedFace = () => {
    const img = imgRef.current;
    if (!img) return;

    const outCanvas = document.createElement("canvas");
    outCanvas.width = CANVAS_W;
    outCanvas.height = CANVAS_H;
    const outCtx = outCanvas.getContext("2d");
    if (!outCtx) return;

    const drawW = img.width * zoom;
    const drawH = img.height * zoom;
    const drawX = (CANVAS_W - drawW) / 2 + offset.x;
    const drawY = (CANVAS_H - drawH) / 2 + offset.y;

    outCtx.fillStyle = "#ffffff";
    outCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    outCtx.drawImage(img, drawX, drawY, drawW, drawH);

    const dataUrl = outCanvas.toDataURL("image/png");
    outCanvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], "aligned-face.png", { type: "image/png" });
        onConfirm(dataUrl, file);
      }
    }, "image/png");
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full max-w-[320px] aspect-[360/440] rounded-xl border border-slate-300 touch-none"
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
      />

      <div className="flex items-center gap-2 w-full max-w-[320px]">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.2, Number((z - 0.08).toFixed(2))))}
          className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-bold hover:bg-slate-50"
        >
          -
        </button>
        <input
          type="range"
          min={0.2}
          max={3.0}
          step={0.02}
          value={zoom}
          onChange={(e) => setZoom(parseFloat(e.target.value))}
          className="flex-1 accent-indigo-600"
        />
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(3.0, Number((z + 0.08).toFixed(2))))}
          className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-bold hover:bg-slate-50"
        >
          +
        </button>
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        <button
          type="button"
          onClick={() => {
            if (!imgRef.current) return;
            const fit = Math.min(CANVAS_W / imgRef.current.width, CANVAS_H / imgRef.current.height);
            setZoom(Number(fit.toFixed(3)));
            setOffset({ x: 0, y: 0 });
          }}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Fit Full Image
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={exportAlignedFace}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
        >
          Confirm Face Alignment
        </button>
      </div>
    </div>
  );
};
