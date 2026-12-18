import React, { useEffect, useRef } from "react";
import { Download } from "lucide-react";

interface VirtualDrapeCanvasProps {
  portraitDataUrl: string;
  primaryHex: string;
  compareHex?: string | null;
  primaryLabel?: string;
  compareLabel?: string;
  splitMode: boolean;
}

function normalizeHex(hex: string): string {
  const clean = (hex || "").replace("#", "").trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toUpperCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const expanded = clean
      .split("")
      .map((ch) => ch + ch)
      .join("");
    return `#${expanded.toUpperCase()}`;
  }
  return "#6B705C";
}

function shadeHex(hex: string, factor: number): string {
  const clean = normalizeHex(hex).slice(1);
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

export const VirtualDrapeCanvas: React.FC<VirtualDrapeCanvasProps> = ({
  portraitDataUrl,
  primaryHex,
  compareHex,
  primaryLabel = "Recommended",
  compareLabel = "Compare",
  splitMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const safePrimary = normalizeHex(primaryHex);
  const safeCompare = compareHex ? normalizeHex(compareHex) : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !portraitDataUrl) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    const img = new Image();
    if (!portraitDataUrl.startsWith("data:") && !portraitDataUrl.startsWith("blob:")) {
      img.crossOrigin = "anonymous";
    }

    img.onload = () => {
      if (cancelled) return;
      const W = 420;
      const H = 480;
      canvas.width = W;
      canvas.height = H;

      // 1. Neutral light-gray backdrop to reduce simultaneous contrast bias
      ctx.fillStyle = "#EAECEF";
      ctx.fillRect(0, 0, W, H);

      // 2. Shaded fabric drape beneath chin/shoulders
      const drawDrapeHalf = (hex: string, xStart: number, xEnd: number) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(xStart, H * 0.56, xEnd - xStart, H * 0.44);
        ctx.clip();

        const grad = ctx.createLinearGradient(0, H * 0.56, 0, H);
        grad.addColorStop(0, shadeHex(hex, 1.06));
        grad.addColorStop(0.55, hex);
        grad.addColorStop(1, shadeHex(hex, 0.72));
        ctx.fillStyle = grad;
        ctx.fillRect(xStart, H * 0.56, xEnd - xStart, H * 0.44);

        // Subtle diagonal fabric fold lines
        ctx.strokeStyle = "rgba(0,0,0,0.08)";
        ctx.lineWidth = 10;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(xStart + i * 70 - 20, H * 0.62);
          ctx.quadraticCurveTo(xStart + i * 70 + 18, H * 0.8, xStart + i * 70 - 10, H);
          ctx.stroke();
        }
        ctx.restore();
      };

      if (splitMode && safeCompare) {
        drawDrapeHalf(safePrimary, 0, W / 2);
        drawDrapeHalf(safeCompare, W / 2, W);
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(W / 2, 0);
        ctx.lineTo(W / 2, H);
        ctx.stroke();
      } else {
        drawDrapeHalf(safePrimary, 0, W);
      }

      // 3. Portrait clipped cleanly inside oval above the drape
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(W / 2, H * 0.42, 138, 174, 0, 0, Math.PI * 2);
      ctx.clip();
      const scale = Math.max(290 / img.width, 360 / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, W / 2 - dw / 2, H * 0.42 - dh / 2, dw, dh);
      ctx.restore();

      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(W / 2, H * 0.42, 138, 174, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 4. Bottom hex label pills
      ctx.font = "600 12px Inter, system-ui, sans-serif";
      const drawBadge = (text: string, x: number, y: number) => {
        const padX = 10;
        const tw = ctx.measureText(text).width;
        const rx = x - tw / 2 - padX;
        const ry = y - 14;
        const rw = tw + padX * 2;
        const rh = 24;

        ctx.fillStyle = "rgba(17,24,39,0.8)";
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(rx, ry, rw, rh, 12);
        } else {
          ctx.rect(rx, ry, rw, rh);
        }
        ctx.fill();

        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.fillText(text, x, y + 2);
      };

      if (splitMode && safeCompare) {
        drawBadge(`${primaryLabel} · ${safePrimary}`, W * 0.25, H - 18);
        drawBadge(`${compareLabel} · ${safeCompare}`, W * 0.75, H - 18);
      } else {
        drawBadge(`${primaryLabel} · ${safePrimary}`, W * 0.5, H - 18);
      }
    };

    img.src = portraitDataUrl;
    return () => {
      cancelled = true;
    };
  }, [portraitDataUrl, safePrimary, safeCompare, primaryLabel, compareLabel, splitMode]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `tonecraft-drape-${safePrimary.slice(1)}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas
        ref={canvasRef}
        className="w-full max-w-[380px] rounded-2xl shadow-md border border-slate-200"
      />
      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        Save Drape Snapshot
      </button>
    </div>
  );
};
