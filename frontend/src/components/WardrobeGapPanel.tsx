import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Palette,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card } from './ui';

export interface ExtractedColorCluster {
  hex: string;
  name: string;
  percentage: number;
  is_neutral: boolean;
  l_star: number;
  a_star: number;
  b_star: number;
}

export interface GarmentColorExtractionResponse {
  dominant_hex: string;
  dominant_name: string;
  colors: ExtractedColorCluster[];
  segmentation_method: string;
  foreground_ratio: number;
}

export interface GarmentColorScoreResponse {
  color_hex: string;
  color_name: string;
  sub_season: string;
  score: number;
  verdict: 'Excellent' | 'Good' | 'Neutral' | 'Avoid' | string;
  delta_e_rec: number;
  delta_e_avoid: number;
  closest_recommended_hex: string;
  closest_avoid_hex: string;
  is_neutral: boolean;
  chroma: number;
  lightness: number;
}

export interface ScoredClosetItem extends GarmentColorScoreResponse {
  id: number | string | null;
  name: string;
  category: string;
}

export interface PaletteCoverageItem {
  hex: string;
  name: string;
  covered: boolean;
  closest_delta_e: number | null;
  closest_item_id: number | string | null;
  closest_item_name: string | null;
}

export interface CategoryBalanceItem {
  category: string;
  count: number;
  target: number;
  deficit: number;
}

export interface WardrobeGapAnalysisResponse {
  season: string;
  sub_season: string;
  best_metals: string[];
  total_items: number;
  average_harmony_score: number;
  neutral_ratio: number;
  distribution: {
    Excellent: number;
    Good: number;
    Neutral: number;
    Avoid: number;
  };
  palette_coverage: PaletteCoverageItem[];
  missing_palette_hexes: string[];
  category_balance: CategoryBalanceItem[];
  item_scores: ScoredClosetItem[];
  suggestions: string[];
}

export interface WardrobeGapPanelProps {
  analysis: WardrobeGapAnalysisResponse | null;
  loading: boolean;
  error: string | null;
  hasToken: boolean;
  onRefresh: () => void;
}

export function getVerdictBadgeClasses(verdict: string): string {
  switch (verdict) {
    case 'Excellent':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60';
    case 'Good':
      return 'bg-[#EEE9F6] text-[#5F4B8B] border-[#D7CDEA] dark:bg-[#2E293D] dark:text-[#C5B6E8] dark:border-[#494061]';
    case 'Avoid':
      return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60';
    default:
      return 'bg-[#F3EFE8] text-[#555555] border-[#E5DFD5] dark:bg-[#252529] dark:text-[#A1A1AA] dark:border-[#383840]';
  }
}

export const WardrobeGapPanel: React.FC<WardrobeGapPanelProps> = ({
  analysis,
  loading,
  error,
  hasToken,
  onRefresh,
}) => {
  const [expanded, setExpanded] = useState(true);

  const coveredCount = analysis
    ? analysis.palette_coverage.filter((p) => p.covered).length
    : 0;
  const totalSwatches = analysis ? analysis.palette_coverage.length : 0;

  return (
    <Card className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEE9F6] text-[#8570B5] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
            <Palette className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif text-lg font-semibold text-[#252525] dark:text-[#F5F3EF]">
                Season Match &amp; Gap Analysis
              </h3>
              {analysis && (
                <Badge variant="violet">{analysis.sub_season}</Badge>
              )}
              {analysis && analysis.best_metals.length > 0 && (
                <Badge variant="beige">
                  Metals: {analysis.best_metals.join(' · ')}
                </Badge>
              )}
            </div>
            <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
              Lightweight CIELAB ΔE₇₆ scoring across your visible closet items.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasToken && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={onRefresh}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              {loading ? 'Scoring...' : 'Refresh'}
            </Button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={
              expanded ? 'Collapse gap analysis' : 'Expand gap analysis'
            }
            className="rounded-lg border border-[#DDD5C8] bg-white p-1.5 text-[#555555] transition hover:border-[#8570B5] hover:text-[#8570B5] dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#A1A1AA]"
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {!expanded ? null : !hasToken ? (
        <div className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] px-4 py-3 text-xs text-[#666666] dark:border-[#323238] dark:bg-[#1E1E22] dark:text-[#A1A1AA]">
          Sign in to score your closet items against your sub-season palette and
          enable automatic color extraction from garment photos.
        </div>
      ) : error ? (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : !analysis && loading ? (
        <div className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] px-4 py-6 text-center text-xs text-[#858585] dark:border-[#323238] dark:bg-[#1E1E22]">
          Calculating CIELAB ΔE₇₆ distances for your wardrobe...
        </div>
      ) : !analysis ? null : (
        <div className="space-y-5 border-t border-[#E5DFD5] pt-4 dark:border-[#323238]">
          {/* 4 Summary Metrics */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                Avg Harmony
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-[#8570B5]">
                {analysis.average_harmony_score}
                <span className="ml-1 font-sans text-xs font-medium text-[#858585]">
                  / 100
                </span>
              </p>
              <p className="text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                Across {analysis.total_items} item
                {analysis.total_items === 1 ? '' : 's'}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                Palette Coverage
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-[#252525] dark:text-[#F5F3EF]">
                {coveredCount} / {totalSwatches}
              </p>
              <p className="text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                {analysis.missing_palette_hexes.length} shade
                {analysis.missing_palette_hexes.length === 1 ? '' : 's'} missing
              </p>
            </div>

            <div className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                Neutral Ratio
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-[#252525] dark:text-[#F5F3EF]">
                {Math.round(analysis.neutral_ratio * 100)}%
              </p>
              <p className="text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                Low-chroma anchor basics
              </p>
            </div>

            <div className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#858585]">
                Match Spread
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                <span className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {analysis.distribution.Excellent} Exc
                </span>
                <span className="rounded-md border border-[#D7CDEA] bg-[#EEE9F6] px-1.5 py-0.5 text-[#5F4B8B] dark:border-[#494061] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
                  {analysis.distribution.Good} Good
                </span>
                <span className="rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                  {analysis.distribution.Avoid} Limit
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                {analysis.distribution.Neutral} neutral-tier
              </p>
            </div>
          </div>

          {/* Middle Split: Swatch Coverage + Category Balance */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Palette Coverage */}
            <div className="space-y-2.5 lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                {analysis.sub_season} Swatch Coverage
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {analysis.palette_coverage.map((swatch) => (
                  <div
                    key={swatch.hex}
                    title={
                      swatch.closest_item_name
                        ? `Closest: ${swatch.closest_item_name} (ΔE ${swatch.closest_delta_e})`
                        : 'No closet match yet'
                    }
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-xs ${
                      swatch.covered
                        ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                        : 'border-dashed border-[#D3CBBF] bg-[#F8F6F2] dark:border-[#3A3A44] dark:bg-[#1E1E22]'
                    }`}
                  >
                    <span
                      className="h-7 w-7 shrink-0 rounded-lg border border-black/15"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="truncate font-semibold text-[#252525] dark:text-[#F5F3EF]">
                          {swatch.name}
                        </span>
                        {swatch.covered && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        )}
                      </div>
                      <p className="truncate font-mono text-[10px] text-[#858585]">
                        {swatch.hex}
                        {swatch.closest_delta_e !== null
                          ? ` · ΔE ${swatch.closest_delta_e}`
                          : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Balance */}
            <div className="space-y-2.5 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Category Balance vs. Starter Capsule
              </p>
              <div className="space-y-2.5 rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-3.5 dark:border-[#323238] dark:bg-[#1E1E22]">
                {analysis.category_balance.map((row) => {
                  const pct =
                    row.target > 0
                      ? Math.min(100, Math.round((row.count / row.target) * 100))
                      : 100;
                  return (
                    <div key={row.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#252525] dark:text-[#F5F3EF]">
                          {row.category}
                        </span>
                        <span className="font-mono text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                          {row.target > 0
                            ? `${row.count} / ${row.target}`
                            : `${row.count} item${row.count === 1 ? '' : 's'}`}
                          {row.deficit > 0 ? ` (−${row.deficit})` : ''}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5DFD5] dark:bg-[#323238]">
                        <div
                          className={`h-full rounded-full transition-all ${
                            row.deficit > 0 ? 'bg-amber-500' : 'bg-[#8570B5]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Actionable Suggestions */}
          {analysis.suggestions.length > 0 && (
            <div className="rounded-xl border border-[#D7CDEA] bg-[#EEE9F6]/45 p-3.5 dark:border-[#494061] dark:bg-[#2E293D]/40">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#5F4B8B] dark:text-[#C5B6E8]">
                <Sparkles className="h-3.5 w-3.5" />
                Actionable Wardrobe Insights
              </div>
              <ul className="list-disc space-y-1 pl-4 text-xs text-[#444444] dark:text-[#D4D4D8]">
                {analysis.suggestions.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
