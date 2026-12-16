import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Palette,
  Plus,
  Search,
  Shirt,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES } from '../../data/demoData';

type MilestoneCategory =
  | 'All'
  | 'Color Analysis'
  | 'Wardrobe'
  | 'Outfits'
  | 'Style Notes';

interface LocalTimelineItem {
  id: string;
  title: string;
  description: string;
  date: string;
  badge?: string;
  accentHex: string;
  category: Exclude<MilestoneCategory, 'All'>;
  isCustom?: boolean;
}

const FILTER_CATEGORIES: MilestoneCategory[] = [
  'All',
  'Color Analysis',
  'Wardrobe',
  'Outfits',
  'Style Notes',
];

// Infer a display category from an entry's badge or text when not explicitly tagged
function inferEntryCategory(entry: {
  title: string;
  description: string;
  badge?: string;
}): Exclude<MilestoneCategory, 'All'> {
  const combined = `${entry.badge || ''} ${entry.title} ${entry.description}`.toLowerCase();
  if (
    combined.includes('season') ||
    combined.includes('undertone') ||
    combined.includes('palette') ||
    combined.includes('analysis') ||
    combined.includes('drap')
  ) {
    return 'Color Analysis';
  }
  if (
    combined.includes('outfit') ||
    combined.includes('look') ||
    combined.includes('try-on') ||
    combined.includes('edit')
  ) {
    return 'Outfits';
  }
  if (
    combined.includes('closet') ||
    combined.includes('rack') ||
    combined.includes('garment') ||
    combined.includes('capsule')
  ) {
    return 'Wardrobe';
  }
  return 'Style Notes';
}

export const StyleTimelinePage: React.FC = () => {
  const ctx = useToneCraft();
  const { user, timeline, closetItems, outfits, showToast } = ctx;
  const seasonProfile = SEASON_PROFILES[user.season];

  // Maintain user-created milestones alongside live entries from ToneCraftContext
  const [customEntries, setCustomEntries] = useState<LocalTimelineItem[]>([]);

  // Filter & search states
  const [selectedCategory, setSelectedCategory] =
    useState<MilestoneCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state for logging a new milestone
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [milestoneCategory, setMilestoneCategory] =
    useState<Exclude<MilestoneCategory, 'All'>>('Style Notes');
  const [accentHex, setAccentHex] = useState(
    seasonProfile.recommendedColors[0]?.hex || '#8570B5'
  );
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setAccentHex(seasonProfile.recommendedColors[0]?.hex || '#8570B5');
  }, [seasonProfile]);

  // Combine custom entries + context timeline entries into a unified list
  const mergedEntries = useMemo<LocalTimelineItem[]>(() => {
    const contextMapped: LocalTimelineItem[] = timeline.map((entry) => ({
      id: entry.id,
      title: entry.title,
      description: entry.description,
      date: entry.date,
      badge: entry.badge,
      accentHex: entry.accentHex || '#8570B5',
      category: inferEntryCategory(entry),
      isCustom: false,
    }));

    return [...customEntries, ...contextMapped];
  }, [customEntries, timeline]);

  // Filtered entries for the vertical timeline
  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return mergedEntries.filter((item) => {
      if (
        selectedCategory !== 'All' &&
        item.category !== selectedCategory
      ) {
        return false;
      }
      if (q) {
        const haystack =
          `${item.title} ${item.description} ${item.badge || ''} ${item.category} ${item.date}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [mergedEntries, selectedCategory, searchQuery]);

  const handleOpenModal = () => {
    setTitle('');
    setMilestoneCategory('Style Notes');
    setAccentHex(seasonProfile.recommendedColors[0]?.hex || '#8570B5');
    setDescription('');
    setFormError('');
    setModalOpen(true);
  };

  const handleAddMilestone = (event: React.FormEvent) => {
    event.preventDefault();

    if (!title.trim()) {
      setFormError('Please enter a milestone title.');
      return;
    }
    if (!description.trim()) {
      setFormError('Please add a brief note describing this milestone.');
      return;
    }

    const todayLabel = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const newItem: LocalTimelineItem = {
      id: `milestone-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      date: todayLabel,
      badge: milestoneCategory,
      accentHex,
      category: milestoneCategory,
      isCustom: true,
    };

    setCustomEntries((prev) => [newItem, ...prev]);

    // Forward to ToneCraftContext if an optional timeline helper exists
    const contextAny = ctx as unknown as {
      addTimelineEntry?: (entry: {
        title: string;
        description: string;
        date: string;
        badge?: string;
        accentHex?: string;
      }) => void;
    };
    contextAny.addTimelineEntry?.({
      title: newItem.title,
      description: newItem.description,
      date: newItem.date,
      badge: newItem.badge,
      accentHex: newItem.accentHex,
    });

    setModalOpen(false);
    showToast(`Logged "${newItem.title}" on your Style Timeline`);
  };

  const handleDeleteCustomEntry = (id: string) => {
    setCustomEntries((prev) => prev.filter((item) => item.id !== id));
    showToast('Removed milestone from timeline', 'info');
  };

  const renderCategoryIcon = (cat: Exclude<MilestoneCategory, 'All'>) => {
    switch (cat) {
      case 'Color Analysis':
        return <Palette className="h-3.5 w-3.5 text-white" />;
      case 'Wardrobe':
        return <Shirt className="h-3.5 w-3.5 text-white" />;
      case 'Outfits':
        return <Sparkles className="h-3.5 w-3.5 text-white" />;
      default:
        return <CheckCircle2 className="h-3.5 w-3.5 text-white" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Editorial Header & Evolution Metrics */}
      <Card className="bg-gradient-to-br from-white via-[#F8F6F2] to-[#EEE9F6]/55 dark:from-[#252529] dark:via-[#222226] dark:to-[#2E293D]/40">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">
                <Clock className="h-3.5 w-3.5" />
                Wardrobe & Palette Journal
              </Badge>
              <Badge variant="beige">{user.subSeason}</Badge>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
              Style Evolution Timeline
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-[#666666] dark:text-[#A1A1AA] sm:text-sm">
              Track seasonal palette discoveries, newly digitized closet staples,
              and styling milestones in chronological order.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="rounded-2xl border border-[#E5DFD5] bg-white px-4 py-2.5 text-center dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#858585]">
                Milestones
              </p>
              <p className="font-serif text-xl font-bold text-[#8570B5]">
                {mergedEntries.length}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5DFD5] bg-white px-4 py-2.5 text-center dark:border-[#323238] dark:bg-[#1E1E22]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#858585]">
                Closet / Looks
              </p>
              <p className="font-serif text-xl font-bold text-[#252525] dark:text-[#F5F3EF]">
                {closetItems.length} / {outfits.length}
              </p>
            </div>

            <Button type="button" variant="primary" onClick={handleOpenModal}>
              <Plus className="h-4 w-4" />
              Log Milestone
            </Button>
          </div>
        </div>
      </Card>

      {/* 2. Category Filter Pills & Search Input */}
      <Card className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#8570B5] text-white shadow-xs'
                    : 'border border-[#DDD5C8] bg-[#F8F6F2] text-[#555555] hover:border-[#8570B5] dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#A1A1AA]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#858585]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search timeline events..."
            aria-label="Search style timeline"
            className="w-full rounded-xl border border-[#DDD5C8] bg-white py-2 pl-8 pr-3 text-xs text-[#252525] placeholder:text-[#999999] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
          />
        </div>
      </Card>

      {/* 3. Chronological Vertical Timeline Feed */}
      {visibleEntries.length === 0 ? (
        <Card className="py-12 text-center">
          <Clock className="mx-auto h-8 w-8 text-[#8570B5]" />
          <h3 className="mt-3 font-serif text-xl font-semibold">
            No timeline entries match this filter
          </h3>
          <p className="mt-1 text-xs text-[#858585] dark:text-[#A1A1AA]">
            Reset your filters or log a new style milestone above.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleOpenModal}
            >
              Log Milestone
            </Button>
          </div>
        </Card>
      ) : (
        <div className="relative space-y-5 pl-6 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-0.5 before:bg-[#DDD5C8] dark:before:bg-[#323238] sm:pl-8">
          {visibleEntries.map((entry) => (
            <div key={entry.id} className="relative">
              {/* Swatch Timeline Node */}
              <span
                style={{ backgroundColor: entry.accentHex }}
                className="absolute -left-6 top-5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white shadow-sm dark:border-[#18181B] sm:-left-8"
              >
                {renderCategoryIcon(entry.category)}
              </span>

              <Card hover className="space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="violet">{entry.category}</Badge>
                    {entry.badge && entry.badge !== entry.category && (
                      <Badge variant="beige">{entry.badge}</Badge>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs text-[#858585]">
                      <Calendar className="h-3 w-3" />
                      {entry.date}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DFD5] bg-[#F8F6F2] px-2.5 py-0.5 font-mono text-[11px] dark:border-[#323238] dark:bg-[#1E1E22]">
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                        style={{ backgroundColor: entry.accentHex }}
                      />
                      {entry.accentHex}
                    </span>

                    {entry.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomEntry(entry.id)}
                        aria-label={`Delete ${entry.title}`}
                        className="rounded-lg p-1 text-[#858585] hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="font-serif text-lg font-semibold text-[#252525] dark:text-[#F5F3EF]">
                  {entry.title}
                </h3>

                <p className="text-sm leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
                  {entry.description}
                </p>
              </Card>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Log New Style Milestone */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Style Milestone"
        subtitle="Record a seasonal color insight, capsule refresh, or favorite outfit note."
      >
        <form onSubmit={handleAddMilestone} className="space-y-4">
          <Input
            label="Milestone Title"
            placeholder="e.g., Switched Everyday Metals to Brushed Gold"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Category
              </label>
              <select
                value={milestoneCategory}
                onChange={(e) =>
                  setMilestoneCategory(
                    e.target.value as Exclude<MilestoneCategory, 'All'>
                  )
                }
                className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              >
                {(['Color Analysis', 'Wardrobe', 'Outfits', 'Style Notes'] as const).map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Marker Swatch
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={accentHex}
                  onChange={(e) => setAccentHex(e.target.value.toUpperCase())}
                  aria-label="Pick milestone swatch color"
                  className="h-10 w-11 cursor-pointer rounded-lg border border-[#DDD5C8] bg-white p-1 dark:border-[#383840] dark:bg-[#1E1E22]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {seasonProfile.recommendedColors.slice(0, 4).map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      onClick={() => setAccentHex(swatch.hex)}
                      className={`h-6 w-6 rounded-full border ${
                        accentHex.toUpperCase() === swatch.hex.toUpperCase()
                          ? 'ring-2 ring-[#8570B5] ring-offset-1'
                          : 'border-black/15'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="milestone-notes"
              className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]"
            >
              Notes & Takeaway
            </label>
            <textarea
              id="milestone-notes"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write what worked well for your undertone or capsule rotation..."
              className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
            />
          </div>

          {formError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Milestone
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};