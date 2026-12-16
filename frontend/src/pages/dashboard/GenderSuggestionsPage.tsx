import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Filter,
  Layers,
  Plus,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { GENDER_SUGGESTIONS } from '../../data/demoData';
import { GenderPageKey, GenderSuggestion, OutfitOccasion } from '../../types';

export interface GenderSuggestionsPageProps {
  pageKey: GenderPageKey;
}

interface PageMeta {
  title: string;
  eyebrow: string;
  description: string;
  gender: 'women' | 'men';
  siblingLabel: string;
  siblingPath: string;
}

const PAGE_METADATA: Record<GenderPageKey, PageMeta> = {
  'women-daily-edit': {
    title: "Women's Daily Edit",
    eyebrow: 'Womenswear · Everyday Capsule',
    description:
      'Relaxed tailoring, tonal knitwear, and breathable layers matched to your natural undertone for effortless weekday dressing.',
    gender: 'women',
    siblingLabel: "Switch to Women's Dresses & Evening",
    siblingPath: '/dashboard/women-occasion-edit',
  },
  'women-occasion-edit': {
    title: "Women's Dresses & Evening",
    eyebrow: 'Womenswear · Occasion & Gallery',
    description:
      'Draped satin, luminous silk, and sculpted evening dresses selected to flatter your contrast level and seasonal harmony.',
    gender: 'women',
    siblingLabel: "Switch to Women's Daily Edit",
    siblingPath: '/dashboard/women-daily-edit',
  },
  'men-daily-edit': {
    title: "Men's Daily Edit",
    eyebrow: 'Menswear · Everyday Capsule',
    description:
      'Structured field overshirts, unbleached linen, and fine-knit polos calibrated for warm, balanced everyday styling.',
    gender: 'men',
    siblingLabel: "Switch to Men's Formal & Travel",
    siblingPath: '/dashboard/men-formal-edit',
  },
  'men-formal-edit': {
    title: "Men's Formal & Travel",
    eyebrow: 'Menswear · Tailoring & Transit',
    description:
      'Soft-shoulder blazers, crease-resistant travel suiting, and coordinated leather staples designed for seamless transitions.',
    gender: 'men',
    siblingLabel: "Switch to Men's Daily Edit",
    siblingPath: '/dashboard/men-daily-edit',
  },
};

export const GenderSuggestionsPage: React.FC<GenderSuggestionsPageProps> = ({
  pageKey,
}) => {
  const navigate = useNavigate();
  const {
    user,
    activeRack,
    addRackItem,
    setActiveTryOnGarment,
    showToast,
  } = useToneCraft();

  const meta = PAGE_METADATA[pageKey];
  const isMenPage = meta.gender === 'men';

  // Local filter controls
  const [selectedOccasion, setSelectedOccasion] =
    useState<OutfitOccasion>('All');
  const [onlyMySeason, setOnlyMySeason] = useState(false);

  // Filter curated looks for this pageKey & enforce strict gender rules
  const pageSuggestions = useMemo(() => {
    return GENDER_SUGGESTIONS.filter((item) => {
      if (item.pageKey !== pageKey) return false;
      if (isMenPage && (item.category === 'Dresses' || /dress|blouse|skirt/i.test(item.title))) {
        return false;
      }
      if (selectedOccasion !== 'All' && item.occasion !== selectedOccasion) {
        return false;
      }
      if (onlyMySeason && item.season !== user.season) {
        return false;
      }
      return true;
    });
  }, [pageKey, isMenPage, selectedOccasion, onlyMySeason, user.season]);

  // Check if a suggestion has already been added to the active gender's rack
  const isAlreadyOnRack = (title: string) =>
    activeRack.some(
      (rackItem) => rackItem.name.toLowerCase() === title.toLowerCase()
    );

  const handleAddToRack = (item: GenderSuggestion) => {
    if (isAlreadyOnRack(item.title)) {
      showToast(`"${item.title}" is already on your rack.`, 'info');
      return;
    }

    addRackItem({
      name: item.title,
      category: item.category,
      colorName: item.colorName,
      colorHex: item.colorHex,
      imageUrl: item.imageUrl,
      gender: item.gender,
      picked: true,
      source: 'curated',
      notes: item.stylingNote,
    });
  };

  const handleTryOn = (item: GenderSuggestion) => {
    setActiveTryOnGarment({
      name: item.title,
      imageUrl: item.imageUrl,
      colorHex: item.colorHex,
    });
    showToast(`Loaded "${item.title}" into Virtual Try-On`);
    navigate('/dashboard/virtual-try-on');
  };

  const occasions: OutfitOccasion[] = isMenPage
    ? ['All', 'Casual', 'Office', 'Travel']
    : ['All', 'Casual', 'Office', 'Party'];

  return (
    <div className="space-y-6">
      {/* 1. Editorial Header Banner */}
      <Card className="bg-gradient-to-br from-white via-[#F8F6F2] to-[#EEE9F6]/50 dark:from-[#252529] dark:via-[#222226] dark:to-[#2E293D]/40">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">{meta.eyebrow}</Badge>
              <Badge variant="beige">Tailored for {user.subSeason}</Badge>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#252525] dark:text-[#F5F3EF] sm:text-3xl">
              {meta.title}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
              {meta.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link to={meta.siblingPath}>
              <Button variant="outline" size="md">
                {meta.siblingLabel}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* 2. Filter Bar & Rack Status Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Occasion Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {occasions.map((occ) => {
            const active = selectedOccasion === occ;
            return (
              <button
                key={occ}
                type="button"
                onClick={() => setSelectedOccasion(occ)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#8570B5] text-white shadow-xs'
                    : 'border border-[#DDD5C8] bg-white text-[#555555] hover:border-[#8570B5] dark:border-[#383840] dark:bg-[#252529] dark:text-[#A1A1AA]'
                }`}
              >
                {occ}
              </button>
            );
          })}
        </div>

        {/* Season Filter Toggle & Rack Shortcut */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={onlyMySeason ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setOnlyMySeason((prev) => !prev)}
          >
            <Filter className="h-3.5 w-3.5" />
            {onlyMySeason
              ? `Showing ${user.season} Only`
              : `Filter by ${user.season}`}
          </Button>

          <Link to="/dashboard/virtual-closet">
            <Button variant="ghost" size="sm">
              <Shirt className="h-3.5 w-3.5 text-[#8570B5]" />
              {isMenPage ? 'My Menswear Rack' : 'My Outfit Rack'} (
              {activeRack.length})
            </Button>
          </Link>
        </div>
      </div>

      {/* 3. Curated Suggestion Cards Grid */}
      {pageSuggestions.length === 0 ? (
        <Card className="py-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#8570B5]" />
          <h3 className="mt-3 font-serif text-xl font-semibold">
            No looks match this filter combination
          </h3>
          <p className="mt-1 text-xs text-[#858585] dark:text-[#A1A1AA]">
            Reset the occasion or season filter to view all curated pieces in{' '}
            {meta.title}.
          </p>
          <div className="mt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedOccasion('All');
                setOnlyMySeason(false);
              }}
            >
              Reset Filters
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {pageSuggestions.map((item) => {
            const onRack = isAlreadyOnRack(item.title);

            return (
              <Card
                key={item.id}
                padding="none"
                hover
                className="flex flex-col overflow-hidden"
              >
                {/* Look Image + Match & Season Badges */}
                <div className="relative h-72 w-full overflow-hidden bg-[#E9E1D5] dark:bg-[#18181B]">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                  <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                    <Badge variant="violet">{item.matchScore}% Match</Badge>
                    <Badge variant="default">{item.occasion}</Badge>
                  </div>
                  <div className="absolute bottom-3 left-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-[#252525] shadow-xs backdrop-blur-xs">
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      {item.colorName}
                    </span>
                  </div>
                </div>

                {/* Card Copy & Actions */}
                <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#858585]">
                      <span>{item.category}</span>
                      <span>{item.season} Palette</span>
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
                      {item.title}
                    </h3>
                    <p className="text-xs font-medium text-[#666666] dark:text-[#A1A1AA]">
                      {item.subtitle}
                    </p>
                    <p className="rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] p-3 text-xs leading-relaxed text-[#555555] dark:border-[#323238] dark:bg-[#1E1E22] dark:text-[#D4D4D8]">
                      <span className="font-semibold text-[#8570B5]">
                        Stylist Note:{' '}
                      </span>
                      {item.stylingNote}
                    </p>
                  </div>

                  {/* Add to Rack & Try On Buttons */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <Button
                      type="button"
                      variant={onRack ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => handleAddToRack(item)}
                    >
                      {onRack ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          On Rack
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          Add to Rack
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => handleTryOn(item)}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      Try On
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};