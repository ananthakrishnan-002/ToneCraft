import React, { useState } from 'react';
import { Ban, Check, Copy } from 'lucide-react';
import { useToneCraft } from '../context/ToneCraftContext';
import { ColorSwatch as ColorSwatchType } from '../types';
import { formatRgb, getContrastTextColor } from '../utils/colorUtils';

export interface ColorSwatchProps {
  swatch: ColorSwatchType;
  compact?: boolean;
  selected?: boolean;
  onSelect?: (swatch: ColorSwatchType) => void;
}

export const ColorSwatch: React.FC<ColorSwatchProps> = ({
  swatch,
  compact = false,
  selected = false,
  onSelect,
}) => {
  const { showToast } = useToneCraft();
  const [copied, setCopied] = useState(false);

  const normalizedHex = swatch.hex.toUpperCase();
  const rgbLabel = formatRgb(normalizedHex);
  const overlayTextColor = getContrastTextColor(normalizedHex);

  // Copy HEX string to clipboard without triggering parent onSelect
  const handleCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(normalizedHex);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = normalizedHex;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }

      setCopied(true);
      showToast(`Copied ${swatch.name} (${normalizedHex})`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Could not copy color code to clipboard', 'error');
    }
  };

  return (
    <div
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onClick={() => onSelect?.(swatch)}
      onKeyDown={(e) => {
        if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelect(swatch);
        }
      }}
      className={`group overflow-hidden rounded-2xl border bg-white transition-all dark:bg-[#252529] ${
        selected
          ? 'border-[#8570B5] ring-2 ring-[#8570B5]/35'
          : swatch.avoid
          ? 'border-rose-200 dark:border-rose-900/60'
          : 'border-[#E5DFD5] dark:border-[#323238]'
      } ${onSelect ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''}`}
    >
      {/* Color preview block */}
      <div
        className={`relative flex w-full items-start justify-between p-3 ${
          compact ? 'h-20' : 'h-28'
        }`}
        style={{ backgroundColor: normalizedHex }}
      >
        {/* Role or Avoid pill with automatic luminance-based text color */}
        {swatch.avoid ? (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold backdrop-blur-xs"
            style={{
              color: overlayTextColor,
              backgroundColor:
                overlayTextColor === '#FFFFFF'
                  ? 'rgba(0, 0, 0, 0.28)'
                  : 'rgba(255, 255, 255, 0.55)',
            }}
          >
            <Ban className="h-3 w-3" />
            Avoid
          </span>
        ) : swatch.role ? (
          <span
            className="rounded-full px-2 py-0.5 text-[11px] font-medium backdrop-blur-xs"
            style={{
              color: overlayTextColor,
              backgroundColor:
                overlayTextColor === '#FFFFFF'
                  ? 'rgba(0, 0, 0, 0.25)'
                  : 'rgba(255, 255, 255, 0.55)',
            }}
          >
            {swatch.role}
          </span>
        ) : (
          <span />
        )}

        {/* Copy-to-clipboard button */}
        <button
          type="button"
          onClick={handleCopy}
          title={`Copy ${normalizedHex}`}
          aria-label={`Copy ${swatch.name} hex code ${normalizedHex}`}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/85 text-[#252525] shadow-xs backdrop-blur-xs transition-transform hover:scale-105 hover:bg-white"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Swatch metadata footer */}
      <div className="space-y-1 p-3">
        <p className="truncate text-sm font-semibold text-[#252525] dark:text-[#F5F3EF]">
          {swatch.name}
        </p>
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#858585] dark:text-[#A1A1AA]">
          <span className="font-mono font-medium text-[#555555] dark:text-[#D4D4D8]">
            {normalizedHex}
          </span>
          {!compact && <span className="truncate font-mono">{rgbLabel}</span>}
        </div>
      </div>
    </div>
  );
};