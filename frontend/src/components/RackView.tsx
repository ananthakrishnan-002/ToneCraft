import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Shirt,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ScoredClosetItem } from './WardrobeGapPanel';
import { ClosetItem, ClothingCategory, Outfit } from '../types';

export interface RackViewProps {
  items: ClosetItem[];
  savedOutfits?: Outfit[];
  isMen: boolean;
  scoreMap?: Map<string, ScoredClosetItem>;
  onTryOn: (item: ClosetItem) => void;
  onView: (item: ClosetItem) => void;
  onEdit: (item: ClosetItem) => void;
  onDelete: (item: ClosetItem) => void;
  onAddToOutfitRack?: (item: ClosetItem) => void;
  onSwitchToGrid: () => void;
}

const HANGABLE_CATEGORIES: ReadonlySet<ClothingCategory> = new Set([
  'Tops',
  'Outerwear',
  'Dresses',
  'Bottoms',
]);

// Category-scaled garment heights so coats/dresses hang longer than tops
const CATEGORY_HEIGHT_CLASSES: Record<ClothingCategory, string> = {
  Dresses: 'h-[290px] sm:h-[360px]',
  Outerwear: 'h-[270px] sm:h-[330px]',
  Bottoms: 'h-[245px] sm:h-[300px]',
  Tops: 'h-[205px] sm:h-[250px]',
  Shoes: 'h-[190px] sm:h-[220px]',
  Accessories: 'h-[190px] sm:h-[220px]',
};

const MODAL_HEIGHT_CLASSES: Record<ClothingCategory, string> = {
  Dresses: 'max-h-[58vh]',
  Outerwear: 'max-h-[56vh]',
  Bottoms: 'max-h-[54vh]',
  Tops: 'max-h-[50vh]',
  Shoes: 'max-h-[45vh]',
  Accessories: 'max-h-[45vh]',
};

interface ResolvedOutfit {
  outfit: Outfit;
  items: ClosetItem[];
}

export const RackView: React.FC<RackViewProps> = ({
  items,
  savedOutfits = [],
  isMen,
  scoreMap,
  onTryOn,
  onView,
  onEdit,
  onDelete,
  onAddToOutfitRack,
  onSwitchToGrid,
}) => {
  const [sourceMode, setSourceMode] = useState<'outfits' | 'all'>('outfits');
  const [selectedOutfitId, setSelectedOutfitId] = useState<string>('ALL_SAVED');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const lastPointerTypeRef = useRef<string>('mouse');
  const touchActivatedThisPressRef = useRef<boolean>(false);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const lastFocusedIdRef = useRef<string | null>(null);

  // Split hangable garments vs Shoes/Accessories (and exclude Dresses for menswear)
  const { hangableItems, excludedCount } = useMemo(() => {
    const hangable: ClosetItem[] = [];
    let excluded = 0;

    for (const item of items) {
      const allowed =
        HANGABLE_CATEGORIES.has(item.category) &&
        !(isMen && item.category === 'Dresses');
      if (allowed) {
        hangable.push(item);
      } else {
        excluded += 1;
      }
    }

    return { hangableItems: hangable, excludedCount: excluded };
  }, [items, isMen]);

  const hangableById = useMemo(() => {
    const map = new Map<string, ClosetItem>();
    for (const item of hangableItems) {
      map.set(item.id, item);
    }
    return map;
  }, [hangableItems]);

  // Match saved SQLite outfits against hangable closet items
  const resolvedOutfits = useMemo<ResolvedOutfit[]>(() => {
    const list: ResolvedOutfit[] = [];
    for (const outfit of savedOutfits) {
      const ids = outfit.itemIds ?? [];
      if (ids.length === 0) continue;
      const matched = ids
        .map((id) => hangableById.get(id))
        .filter((item): item is ClosetItem => Boolean(item));
      if (matched.length > 0) {
        list.push({ outfit, items: matched });
      }
    }
    return list;
  }, [savedOutfits, hangableById]);

  const hasLinkedOutfits = resolvedOutfits.length > 0;
  const effectiveSourceMode = hasLinkedOutfits ? sourceMode : 'all';

  const effectiveSelectedOutfitId = useMemo(() => {
    if (selectedOutfitId === 'ALL_SAVED') return 'ALL_SAVED';
    return resolvedOutfits.some((entry) => entry.outfit.id === selectedOutfitId)
      ? selectedOutfitId
      : 'ALL_SAVED';
  }, [resolvedOutfits, selectedOutfitId]);

  // Displayed garments + optional outfit context badge for each item
  const { rackItems, outfitMetaByItemId } = useMemo(() => {
    const meta = new Map<string, { name: string; harmonyScore: number }>();

    if (effectiveSourceMode === 'outfits' && hasLinkedOutfits) {
      if (effectiveSelectedOutfitId !== 'ALL_SAVED') {
        const chosen = resolvedOutfits.find(
          (entry) => entry.outfit.id === effectiveSelectedOutfitId
        );
        if (chosen) {
          for (const item of chosen.items) {
            meta.set(item.id, {
              name: chosen.outfit.name,
              harmonyScore: chosen.outfit.harmonyScore,
            });
          }
          return { rackItems: chosen.items, outfitMetaByItemId: meta };
        }
      }

      const unique: ClosetItem[] = [];
      const seen = new Set<string>();
      for (const entry of resolvedOutfits) {
        for (const item of entry.items) {
          if (!meta.has(item.id)) {
            meta.set(item.id, {
              name: entry.outfit.name,
              harmonyScore: entry.outfit.harmonyScore,
            });
          }
          if (!seen.has(item.id)) {
            seen.add(item.id);
            unique.push(item);
          }
        }
      }
      return { rackItems: unique, outfitMetaByItemId: meta };
    }

    return { rackItems: hangableItems, outfitMetaByItemId: meta };
  }, [
    effectiveSourceMode,
    effectiveSelectedOutfitId,
    hasLinkedOutfits,
    resolvedOutfits,
    hangableItems,
  ]);

  const activeIndex = useMemo(() => {
    if (!activeId) return -1;
    return rackItems.findIndex((item) => item.id === activeId);
  }, [rackItems, activeId]);

  const focusedItem =
    focusedIndex !== null && rackItems[focusedIndex]
      ? rackItems[focusedIndex]
      : null;

  const isModalOpen = focusedItem !== null;

  const focusedScore = focusedItem ? scoreMap?.get(focusedItem.id) : undefined;
  const focusedOutfitMeta = focusedItem
    ? outfitMetaByItemId.get(focusedItem.id)
    : undefined;

  const openFocusedModal = (index: number) => {
    const target = rackItems[index];
    if (!target) return;
    lastFocusedIdRef.current = target.id;
    setActiveId(target.id);
    setFocusedIndex(index);
  };

  const closeFocusedModal = (restoreFocus = true) => {
    const restoreId = lastFocusedIdRef.current;
    setFocusedIndex(null);
    if (restoreFocus && restoreId) {
      window.requestAnimationFrame(() => {
        triggerRefs.current[restoreId]?.focus({ preventScroll: true });
      });
    }
  };

  const stepFocused = (delta: number) => {
    if (rackItems.length <= 1) return;
    setFocusedIndex((prev) => {
      if (prev === null) return null;
      const next = (prev + delta + rackItems.length) % rackItems.length;
      lastFocusedIdRef.current = rackItems[next]?.id ?? null;
      setActiveId(rackItems[next]?.id ?? null);
      return next;
    });
  };

  // Keep focusedIndex valid if items are filtered or deleted
  useEffect(() => {
    if (focusedIndex !== null && focusedIndex >= rackItems.length) {
      setFocusedIndex(rackItems.length > 0 ? rackItems.length - 1 : null);
    }
  }, [rackItems.length, focusedIndex]);

  // Body scroll lock while modal is open
  useEffect(() => {
    if (!isModalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isModalOpen]);

  // Modal keyboard navigation
  useEffect(() => {
    if (!isModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeFocusedModal();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepFocused(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepFocused(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  });

  if (hangableItems.length === 0) {
    return (
      <div className="rounded-xl bg-[#F8F6F2] px-6 py-20 text-center font-sans text-[#252525] dark:bg-[#18181B] dark:text-[#F5F3EF]">
        <p className="font-serif text-2xl font-normal tracking-tight">
          Nothing to hang yet
        </p>
        <p className="mx-auto mt-3 max-w-md text-sm text-[#252525]/70 dark:text-[#F5F3EF]/65">
          {excludedCount > 0
            ? 'Rack View holds tops, outerwear, dresses, and bottoms. Your shoes and accessories are waiting in Grid View.'
            : isMen
            ? 'Add tops, outerwear, or bottoms to see them hanging on your editorial rail.'
            : 'Add tops, outerwear, dresses, or bottoms to see them hanging on your editorial rail.'}
        </p>
        {excludedCount > 0 && (
          <button
            type="button"
            onClick={onSwitchToGrid}
            className="mt-6 inline-flex items-center rounded-full bg-[#EEE9F6] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[#252525] motion-safe:transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6F2] dark:bg-[#2E293D] dark:text-[#F5F3EF] dark:focus-visible:ring-[#EEE9F6] dark:focus-visible:ring-offset-[#18181B]"
          >
            Return to Grid View
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#F8F6F2] font-sans text-[#252525] dark:bg-[#18181B] dark:text-[#F5F3EF]">
      {/* Top source bar (shown only when SQLite saved outfits link to closet items) */}
      {hasLinkedOutfits && (
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 pt-6 sm:px-10">
          <div
            role="tablist"
            aria-label="Rack data source"
            className="inline-flex items-center rounded-full bg-[#252525]/[0.05] p-1 dark:bg-[#F8F6F2]/[0.08]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveSourceMode === 'outfits'}
              onClick={() => {
                setSourceMode('outfits');
                setActiveId(null);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-[0.06em] motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:focus-visible:ring-[#EEE9F6] ${
                effectiveSourceMode === 'outfits'
                  ? 'bg-[#EEE9F6] text-[#252525] dark:bg-[#2E293D] dark:text-[#F5F3EF]'
                  : 'text-[#252525]/65 hover:text-[#252525] dark:text-[#F5F3EF]/65 dark:hover:text-[#F5F3EF]'
              }`}
            >
              Saved Outfits
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveSourceMode === 'all'}
              onClick={() => {
                setSourceMode('all');
                setActiveId(null);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-[0.06em] motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:focus-visible:ring-[#EEE9F6] ${
                effectiveSourceMode === 'all'
                  ? 'bg-[#EEE9F6] text-[#252525] dark:bg-[#2E293D] dark:text-[#F5F3EF]'
                  : 'text-[#252525]/65 hover:text-[#252525] dark:text-[#F5F3EF]/65 dark:hover:text-[#F5F3EF]'
              }`}
            >
              All Garments
            </button>
          </div>

          {effectiveSourceMode === 'outfits' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedOutfitId('ALL_SAVED');
                  setActiveId(null);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-medium tracking-[0.04em] motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:focus-visible:ring-[#EEE9F6] ${
                  effectiveSelectedOutfitId === 'ALL_SAVED'
                    ? 'bg-[#252525] text-[#F8F6F2] dark:bg-[#EEE9F6] dark:text-[#252525]'
                    : 'bg-[#252525]/[0.06] text-[#252525]/75 hover:bg-[#252525]/[0.1] dark:bg-[#F8F6F2]/[0.08] dark:text-[#F5F3EF]/75'
                }`}
              >
                All ({resolvedOutfits.length})
              </button>
              {resolvedOutfits.map(({ outfit }) => (
                <button
                  key={outfit.id}
                  type="button"
                  onClick={() => {
                    setSelectedOutfitId(outfit.id);
                    setActiveId(null);
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium tracking-[0.04em] motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:focus-visible:ring-[#EEE9F6] ${
                    effectiveSelectedOutfitId === outfit.id
                      ? 'bg-[#252525] text-[#F8F6F2] dark:bg-[#EEE9F6] dark:text-[#252525]'
                      : 'bg-[#252525]/[0.06] text-[#252525]/75 hover:bg-[#252525]/[0.1] dark:bg-[#F8F6F2]/[0.08] dark:text-[#F5F3EF]/75'
                  }`}
                >
                  {outfit.name} · {outfit.harmonyScore}%
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Horizontal scrollable boutique rail */}
      <div
        className={`relative overflow-x-auto pb-16 pt-20 sm:pb-24 sm:pt-24 ${
          focusedItem ? 'pointer-events-none select-none opacity-40 blur-[6px]' : ''
        }`}
        onClick={(e) => {
          // Tapping empty rail space clears active selection on touch screens
          if (e.target === e.currentTarget) {
            setActiveId(null);
          }
        }}
        onMouseLeave={() => {
          if (lastPointerTypeRef.current !== 'touch') {
            setActiveId(null);
          }
        }}
      >
        <div
          className="relative mx-auto w-max min-w-full px-16 sm:px-24"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setActiveId(null);
            }
          }}
        >
          {/* Thin neutral rail line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-6 right-6 top-0 h-px bg-[#252525]/30 dark:bg-[#F8F6F2]/30"
          />

          {/* Overlapping front-facing garments aligned flush to top rail */}
          <div
            className="mx-auto flex w-max items-start"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setActiveId(null);
              }
            }}
          >
            {rackItems.map((item, idx) => {
              const isActive = activeIndex === idx;
              const isLeftNeighbor = activeIndex !== -1 && idx < activeIndex;
              const isRightNeighbor = activeIndex !== -1 && idx > activeIndex;
              const isDimmed = activeIndex !== -1 && !isActive;

              const transformClass = isActive
                ? '-translate-y-2.5 scale-[1.04]'
                : isLeftNeighbor
                ? '-translate-x-7 sm:-translate-x-11'
                : isRightNeighbor
                ? 'translate-x-7 sm:translate-x-11'
                : 'translate-x-0 translate-y-0 scale-100';

              const opacityClass = isDimmed ? 'opacity-80' : 'opacity-100';

              // Outline drop-shadow for transparent cutouts; neat lift for opaque fallback photos
              const shadowClass = item.isCutout
                ? isActive
                  ? '[filter:drop-shadow(0_20px_26px_rgba(37,37,37,0.22))] dark:[filter:drop-shadow(0_22px_30px_rgba(0,0,0,0.62))_drop-shadow(0_0_1px_rgba(238,233,246,0.34))]'
                  : '[filter:drop-shadow(0_10px_14px_rgba(37,37,37,0.13))] dark:[filter:drop-shadow(0_10px_16px_rgba(0,0,0,0.46))_drop-shadow(0_0_1px_rgba(248,246,242,0.2))]'
                : isActive
                ? 'rounded-[3px] [filter:drop-shadow(0_18px_24px_rgba(37,37,37,0.2))] dark:[filter:drop-shadow(0_20px_28px_rgba(0,0,0,0.6))]'
                : 'rounded-[3px] [filter:drop-shadow(0_8px_12px_rgba(37,37,37,0.11))] dark:[filter:drop-shadow(0_8px_14px_rgba(0,0,0,0.45))]';

              return (
                <button
                  key={`${item.id}-${idx}`}
                  ref={(el) => {
                    triggerRefs.current[item.id] = el;
                  }}
                  type="button"
                  aria-label={`${item.name}, ${item.category}, ${item.season}`}
                  aria-pressed={isActive}
                  style={{ zIndex: isActive ? 40 : idx + 1 }}
                  onPointerDown={(e) => {
                    lastPointerTypeRef.current = e.pointerType;
                    if (e.pointerType === 'touch') {
                      if (activeId !== item.id) {
                        touchActivatedThisPressRef.current = true;
                        setActiveId(item.id);
                      } else {
                        touchActivatedThisPressRef.current = false;
                      }
                    }
                  }}
                  onMouseEnter={() => {
                    if (lastPointerTypeRef.current !== 'touch') {
                      setActiveId(item.id);
                    }
                  }}
                  onFocus={() => {
                    if (lastPointerTypeRef.current !== 'touch') {
                      setActiveId(item.id);
                    }
                  }}
                  onBlur={() => {
                    if (lastPointerTypeRef.current !== 'touch') {
                      setActiveId((curr) => (curr === item.id ? null : curr));
                    }
                  }}
                  onClick={() => {
                    if (touchActivatedThisPressRef.current) {
                      touchActivatedThisPressRef.current = false;
                      return;
                    }
                    openFocusedModal(idx);
                  }}
                  className={`group relative shrink-0 origin-top select-none bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F8F6F2] dark:focus-visible:ring-[#EEE9F6] dark:focus-visible:ring-offset-[#18181B] motion-safe:transition-[transform,opacity] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    idx === 0 ? 'ml-0' : '-ml-[78px] sm:-ml-[102px]'
                  } ${transformClass} ${opacityClass}`}
                >
                  {/* Item name shown only on hover or keyboard/tap focus */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-full left-1/2 mb-5 -translate-x-1/2 whitespace-nowrap text-xs tracking-[0.04em] text-[#252525] motion-safe:transition-opacity motion-safe:duration-200 dark:text-[#F5F3EF] ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <span className="font-serif text-[13px]">{item.name}</span>
                  </span>

                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    draggable={false}
                    loading="lazy"
                    className={`block w-auto max-w-[185px] object-contain object-top sm:max-w-[240px] ${CATEGORY_HEIGHT_CLASSES[item.category]} ${shadowClass}`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quiet footer note */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-6 pb-6 text-xs text-[#252525]/55 dark:text-[#F5F3EF]/55 sm:px-10">
        <span>
          {rackItems.length} {rackItems.length === 1 ? 'piece' : 'pieces'} on
          the rail · Hover or tap to inspect
        </span>
        {excludedCount > 0 && (
          <button
            type="button"
            onClick={onSwitchToGrid}
            className="underline decoration-[#252525]/30 underline-offset-4 hover:text-[#252525] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:decoration-[#F5F3EF]/30 dark:hover:text-[#F5F3EF] dark:focus-visible:ring-[#EEE9F6]"
          >
            {excludedCount} {excludedCount === 1 ? 'item' : 'items'} (shoes /
            accessories) in Grid View
          </button>
        )}
      </div>

      {/* Focused garment overlay */}
      {focusedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={focusedItem.name}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#F8F6F2]/80 p-4 backdrop-blur-md dark:bg-[#18181B]/85 sm:p-8"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeFocusedModal();
            }
          }}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={() => closeFocusedModal()}
            aria-label="Close focused view"
            className="fixed right-5 top-5 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F8F6F2]/90 text-[#252525] ring-1 ring-[#252525]/15 hover:bg-[#EEE9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:bg-[#252529]/90 dark:text-[#F5F3EF] dark:ring-[#F5F3EF]/20 dark:hover:bg-[#2E293D] dark:focus-visible:ring-[#EEE9F6]"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Previous / Next arrows */}
          {rackItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => stepFocused(-1)}
                aria-label="Previous garment"
                className="fixed left-3 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#F8F6F2]/90 text-[#252525] ring-1 ring-[#252525]/15 hover:bg-[#EEE9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:bg-[#252529]/90 dark:text-[#F5F3EF] dark:ring-[#F5F3EF]/20 dark:hover:bg-[#2E293D] dark:focus-visible:ring-[#EEE9F6] sm:left-6"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => stepFocused(1)}
                aria-label="Next garment"
                className="fixed right-3 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#F8F6F2]/90 text-[#252525] ring-1 ring-[#252525]/15 hover:bg-[#EEE9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:bg-[#252529]/90 dark:text-[#F5F3EF] dark:ring-[#F5F3EF]/20 dark:hover:bg-[#2E293D] dark:focus-visible:ring-[#EEE9F6] sm:right-6"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          {/* Centered garment & editorial metadata */}
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-8 text-center">
            <img
              src={focusedItem.imageUrl}
              alt={focusedItem.name}
              className={`block w-auto max-w-[min(78vw,440px)] object-contain ${
                MODAL_HEIGHT_CLASSES[focusedItem.category]
              } ${
                focusedItem.isCutout
                  ? '[filter:drop-shadow(0_24px_34px_rgba(37,37,37,0.22))] dark:[filter:drop-shadow(0_26px_38px_rgba(0,0,0,0.68))_drop-shadow(0_0_1px_rgba(238,233,246,0.3))]'
                  : 'rounded-[4px] [filter:drop-shadow(0_20px_28px_rgba(37,37,37,0.2))] dark:[filter:drop-shadow(0_24px_34px_rgba(0,0,0,0.62))]'
              }`}
            />

            <h3 className="mt-7 font-serif text-2xl font-normal tracking-tight text-[#252525] dark:text-[#F5F3EF] sm:text-3xl">
              {focusedItem.name}
            </h3>

            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs uppercase tracking-[0.12em] text-[#252525]/65 dark:text-[#F5F3EF]/65">
              <span>{focusedItem.category}</span>
              <span aria-hidden="true">·</span>
              <span>{focusedItem.season}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 normal-case tracking-normal">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-[#252525]/20 dark:ring-[#F5F3EF]/25"
                  style={{ backgroundColor: focusedItem.colorHex }}
                />
                {focusedItem.colorHex}
              </span>
              {focusedScore && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="rounded-full bg-[#EEE9F6] px-2.5 py-0.5 text-[10px] font-medium text-[#252525] dark:bg-[#2E293D] dark:text-[#F5F3EF]">
                    {focusedScore.verdict}
                  </span>
                </>
              )}
              {focusedOutfitMeta && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="normal-case tracking-normal">
                    {focusedOutfitMeta.name} ({focusedOutfitMeta.harmonyScore}
                    %)
                  </span>
                </>
              )}
            </div>

            {!focusedItem.isCutout && (
              <p className="mt-2 text-[11px] text-[#252525]/50 dark:text-[#F5F3EF]/50">
                Showing original photo
              </p>
            )}

            {/* Actions matching the Grid card */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = focusedItem;
                  closeFocusedModal(false);
                  onTryOn(target);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#252525] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.1em] text-[#F8F6F2] motion-safe:transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6F2] dark:bg-[#EEE9F6] dark:text-[#252525] dark:focus-visible:ring-[#EEE9F6] dark:focus-visible:ring-offset-[#18181B]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Try On
              </button>

              {onAddToOutfitRack && (
                <button
                  type="button"
                  onClick={() => onAddToOutfitRack(focusedItem)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#EEE9F6] px-4 py-2.5 text-xs font-medium text-[#252525] hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:bg-[#2E293D] dark:text-[#F5F3EF] dark:focus-visible:ring-[#EEE9F6]"
                >
                  <Shirt className="h-3.5 w-3.5" />
                  To Rack
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const target = focusedItem;
                  closeFocusedModal(false);
                  onView(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-medium text-[#252525] ring-1 ring-[#252525]/20 hover:bg-[#252525]/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:text-[#F5F3EF] dark:ring-[#F5F3EF]/25 dark:hover:bg-[#F8F6F2]/[0.08] dark:focus-visible:ring-[#EEE9F6]"
              >
                <Eye className="h-3.5 w-3.5" />
                Details
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = focusedItem;
                  closeFocusedModal(false);
                  onEdit(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-medium text-[#252525] ring-1 ring-[#252525]/20 hover:bg-[#252525]/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:text-[#F5F3EF] dark:ring-[#F5F3EF]/25 dark:hover:bg-[#F8F6F2]/[0.08] dark:focus-visible:ring-[#EEE9F6]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = focusedItem;
                  closeFocusedModal(false);
                  onDelete(target);
                }}
                aria-label={`Delete ${focusedItem.name}`}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-medium text-[#252525]/75 ring-1 ring-[#252525]/20 hover:bg-[#252525]/[0.06] hover:text-[#252525] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252525] dark:text-[#F5F3EF]/75 dark:ring-[#F5F3EF]/25 dark:hover:bg-[#F8F6F2]/[0.08] dark:hover:text-[#F5F3EF] dark:focus-visible:ring-[#EEE9F6]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
