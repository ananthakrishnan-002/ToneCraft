import React, { useEffect, useState } from "react";
import "./TryOnGeneratingOverlay.css";

interface TryOnGeneratingOverlayProps {
  isGenerating: boolean;
  engineLabel?: string;
}

const GENERATION_STAGES = [
  { maxSec: 18, title: "Analyzing body pose & mask...", subtitle: "Running DensePose & human parsing" },
  { maxSec: 45, title: "Aligning garment contours...", subtitle: "Mapping fabric geometry to torso" },
  { maxSec: 78, title: "Synthesizing realistic folds...", subtitle: "Running CatVTON diffusion steps" },
  { maxSec: Infinity, title: "Refining textures & lighting...", subtitle: "Finalizing 768x1024 render" },
];

export const TryOnGeneratingOverlay: React.FC<TryOnGeneratingOverlayProps> = ({
  isGenerating,
  engineLabel = "CatVTON Diffusion",
}) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isGenerating) {
      setElapsed(0);
      return;
    }

    const startTime = Date.now();
    const interval = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 500);

    return () => window.clearInterval(interval);
  }, [isGenerating]);

  if (!isGenerating) return null;

  const currentStage =
    GENERATION_STAGES.find((stage) => elapsed < stage.maxSec) ||
    GENERATION_STAGES[GENERATION_STAGES.length - 1];

  const progressPercent = Math.min(94, Math.round((1 - Math.exp(-elapsed / 42)) * 100));

  return (
    <div className="vton-gen-card" role="status" aria-live="polite">
      <div className="vton-aurora vton-aurora-1" />
      <div className="vton-aurora vton-aurora-2" />
      <div className="vton-aurora vton-aurora-3" />
      <div className="vton-shimmer-sweep" />
      <div className="vton-silhouette-ring" />

      <div className="vton-gen-content">
        <div className="vton-sparkle-wrapper">
          <div className="vton-sparkle-glow" />
          <svg
            className="vton-sparkle-icon"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="geminiSparkleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="50%" stopColor="#C084FC" />
                <stop offset="100%" stopColor="#F472B6" />
              </linearGradient>
            </defs>
            <path
              d="M12 2C12.3 7.6 16.4 11.7 22 12C16.4 12.3 12.3 16.4 12 22C11.7 16.4 7.6 12.3 2 12C7.6 11.7 11.7 7.6 12 2Z"
              fill="url(#geminiSparkleGrad)"
            />
          </svg>
        </div>

        <span className="vton-engine-pill">{engineLabel}</span>
        <h4 className="vton-stage-title">{currentStage.title}</h4>
        <p className="vton-stage-subtitle">{currentStage.subtitle}</p>

        <div className="vton-progress-wrap">
          <div className="vton-progress-track">
            <div
              className="vton-progress-fill"
              style={{ width: `${Math.max(6, progressPercent)}%` }}
            />
          </div>
          <div className="vton-progress-meta">
            <span>{progressPercent}%</span>
            <span>{elapsed}s / ~90s</span>
          </div>
        </div>
      </div>
    </div>
  );
};
