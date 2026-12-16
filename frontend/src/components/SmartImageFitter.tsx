import React, { useEffect, useRef, useState } from "react";

interface SmartImageFitterProps {
  imageSrc: string;
  targetWidth?: number;
  targetHeight?: number;
  onApply: (fittedFile: File, previewUrl: string) => void;
  onCancel?: () => void;
}

export const SmartImageFitter: React.FC<SmartImageFitterProps> = ({
  imageSrc,
  targetWidth = 768,
  targetHeight = 1024,
  onApply,
  onCancel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [scale, setScale] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [startPt, setStartPt] = useState({ x: 0, y: 0 });

  const fitWithWhitePadding = (img: HTMLImageElement, shrinkFactor = 1.0) => {
    const containScale =
      Math.min(targetWidth / img.width, targetHeight / img.height) * shrinkFactor;
    setScale(Number(containScale.toFixed(3)));
    setOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      fitWithWhitePadding(img, 1.0);
    };
    img.src = imageSrc;
  }, [imageSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    const w = img.width * scale;
    const h = img.height * scale;
    const x = (targetWidth - w) / 2 + offset.x;
    const y = (targetHeight - h) / 2 + offset.y;

    ctx.drawImage(img, x, y, w, h);
  }, [scale, offset, imageSrc, targetWidth, targetHeight]);

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const previewUrl = canvas.toDataURL("image/png");
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], "fitted-image.png", { type: "image/png" });
        onApply(file, previewUrl);
      }
    }, "image/png");
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas
        ref={canvasRef}
        width={targetWidth}
        height={targetHeight}
        onPointerDown={(e) => {
          setDragging(true);
          setStartPt({ x: e.clientX - offset.x, y: e.clientY - offset.y });
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          setOffset({ x: e.clientX - startPt.x, y: e.clientY - startPt.y });
        }}
        onPointerUp={() => setDragging(false)}
        onPointerLeave={() => setDragging(false)}
        className="w-[270px] h-[360px] rounded-xl border border-slate-300 bg-white touch-none"
        style={{ cursor: dragging ? "grabbing" : "grab" }}
      />

      <div className="flex items-center gap-2 w-[270px]">
        <span className="text-xs text-slate-500">Zoom Out</span>
        <input
          type="range"
          min={0.12}
          max={2.5}
          step={0.02}
          value={scale}
          onChange={(e) => setScale(parseFloat(e.target.value))}
          className="flex-1 accent-indigo-600"
        />
        <span className="text-xs text-slate-500">Zoom In</span>
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        <button
          type="button"
          onClick={() => imgRef.current && fitWithWhitePadding(imgRef.current, 1.0)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Fit Window (White BG)
        </button>
        <button
          type="button"
          onClick={() => imgRef.current && fitWithWhitePadding(imgRef.current, 0.8)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Zoom Out + Margin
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
          onClick={handleConfirm}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
        >
          Apply Framed Image
        </button>
      </div>
    </div>
  );
};
