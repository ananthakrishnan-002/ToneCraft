import { SEASON_PROFILES } from '../data/demoData';
import { Season } from '../types';

export type MatchVerdict =
  | 'Perfect Match'
  | 'Harmonious'
  | 'Neutral Fit'
  | 'Avoid Color';

export interface ColorMatchResult {
  score: number;
  verdict: MatchVerdict;
  closestColorName: string;
  closestColorHex: string;
  reason: string;
}

// Convert a 3-digit or 6-digit HEX string (e.g., "#8570B5") into { r, g, b }
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace('#', '').trim();
  const fullHex =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((char) => char + char)
          .join('')
      : cleaned.padEnd(6, '0');

  const num = parseInt(fullHex, 16);
  if (Number.isNaN(num)) {
    return { r: 133, g: 112, b: 181 };
  }

  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

// Format a HEX color as a readable CSS RGB string
export function formatRgb(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgb(${r}, ${g}, ${b})`;
}

// Convert 0-255 RGB channels back into an uppercase HEX string
export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)));

  const toHex = (value: number) => clamp(value).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

// Compute sRGB relative luminance (0 = darkest black, 1 = lightest white)
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);

  const linearize = (channel: number) => {
    const srgb = channel / 255;
    return srgb <= 0.04045
      ? srgb / 12.92
      : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };

  return (
    0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
  );
}

// Pick high-contrast text color (#252525 or #FFFFFF) for labels placed on a swatch
export function getContrastTextColor(hex: string): '#252525' | '#FFFFFF' {
  return getRelativeLuminance(hex) > 0.35 ? '#252525' : '#FFFFFF';
}

// Euclidean distance between two colors in 3D RGB space (0 to ~441.67)
export function colorDistance(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return Math.sqrt(
    Math.pow(a.r - b.r, 2) +
      Math.pow(a.g - b.g, 2) +
      Math.pow(a.b - b.b, 2)
  );
}

// Evaluate how well a scanned or selected garment color fits a user's Season
export function evaluateColorMatch(
  targetHex: string,
  season: Season
): ColorMatchResult {
  const profile = SEASON_PROFILES[season];

  // 1. Check proximity to the season's "Avoid" colors first
  let closestAvoid = profile.avoidColors[0];
  let minAvoidDist = Infinity;

  for (const avoid of profile.avoidColors) {
    const dist = colorDistance(targetHex, avoid.hex);
    if (dist < minAvoidDist) {
      minAvoidDist = dist;
      closestAvoid = avoid;
    }
  }

  // 2. Check proximity to the season's recommended palette
  let closestRec = profile.recommendedColors[0];
  let minRecDist = Infinity;

  for (const rec of profile.recommendedColors) {
    const dist = colorDistance(targetHex, rec.hex);
    if (dist < minRecDist) {
      minRecDist = dist;
      closestRec = rec;
    }
  }

  // Flag as Avoid Color if very close to an avoid swatch and further from recommended colors
  if (minAvoidDist < 58 && minAvoidDist < minRecDist) {
    const penaltyScore = Math.max(18, Math.round(38 - (58 - minAvoidDist) * 0.4));
    return {
      score: penaltyScore,
      verdict: 'Avoid Color',
      closestColorName: closestAvoid.name,
      closestColorHex: closestAvoid.hex,
      reason: `Too close to ${closestAvoid.name}, which can clash with ${season} undertones.`,
    };
  }

  // Normalize distance into a 0-100 harmony score
  const normalizedScore = Math.max(
    45,
    Math.min(99, Math.round(100 - (minRecDist / 260) * 55))
  );

  if (normalizedScore >= 85) {
    return {
      score: normalizedScore,
      verdict: 'Perfect Match',
      closestColorName: closestRec.name,
      closestColorHex: closestRec.hex,
      reason: `Aligns closely with ${closestRec.name} in your ${profile.subSeason} palette.`,
    };
  }

  if (normalizedScore >= 70) {
    return {
      score: normalizedScore,
      verdict: 'Harmonious',
      closestColorName: closestRec.name,
      closestColorHex: closestRec.hex,
      reason: `Blends smoothly alongside ${closestRec.name} for balanced ${season} styling.`,
    };
  }

  return {
    score: normalizedScore,
    verdict: 'Neutral Fit',
    closestColorName: closestRec.name,
    closestColorHex: closestRec.hex,
    reason: `Wearable as a secondary accent—pair near the face with ${closestRec.name}.`,
  };
}