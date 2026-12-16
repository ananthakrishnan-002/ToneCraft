import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Eye,
  Plus,
  Search,
  Shirt,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ImageUploadBox } from '../../components/ImageUploadBox';
import { OutfitRack } from '../../components/OutfitRack';
import { Badge, Button, Card, Input, Modal } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import {
  ClosetItem,
  ClothingCategory,
  OutfitOccasion,
  Season,
} from '../../types';

const ALL_CATEGORIES: ClothingCategory[] = [
  'Tops',
  'Bottoms',
  'Outerwear',
  'Dresses',
  'Shoes',
  'Accessories',
];

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
const OCCASIONS: Exclude<OutfitOccasion, 'All'>[] = [
  'Casual',
  'Office',
  'Party',
  'Travel',
];

export const VirtualClosetPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    closetItems,
    addClosetItem,
    updateClosetItem,
    deleteClosetItem,
    addRackItem,
    setActiveTryOnGarment,
    showToast,
  } = useToneCraft();

  const isMen = user.gender === 'men';

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | ClothingCategory
  >('All');
  const [selectedColorHex, setSelectedColorHex] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal states: Add/Edit, View Details, and Delete Confirmation
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ClosetItem | null>(null);
  const [viewingItem, setViewingItem] = useState<ClosetItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<ClosetItem | null>(null);

  // Add / Edit form fields in plain useState
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ClothingCategory>('Tops');
  const [colorName, setColorName] = useState('Warm Ivory');
  const [colorHex, setColorHex] = useState('#F3ECE0');
  const [season, setSeason] = useState<Season>(user.season);
  const [occasion, setOccasion] =
    useState<Exclude<OutfitOccasion, 'All'>>('Casual');
  const [imageUrl, setImageUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Categories available for the active gender (excludes Dresses for Men)
  const availableCategories = useMemo(
    () =>
      isMen
        ? ALL_CATEGORIES.filter((cat) => cat !== 'Dresses')
        : ALL_CATEGORIES,
    [isMen]
  );

  // Gender-appropriate closet items
  const genderEligibleItems = useMemo(() => {
    if (!isMen) return closetItems;
    return closetItems.filter(
      (item) =>
        item.gender !== 'women' &&
        item.category !== 'Dresses' &&
        !/dress|blouse|skirt/i.test(item.name)
    );
  }, [closetItems, isMen]);

  // Unique color dots extracted from the visible closet
  const uniqueColorDots = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of genderEligibleItems) {
      const normalized = item.colorHex.toUpperCase();
      if (!map.has(normalized)) {
        map.set(normalized, item.colorName);
      }
    }
    return Array.from(map.entries()).map(([hex, label]) => ({ hex, label }));
  }, [genderEligibleItems]);

  // Filtered garment grid items
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return genderEligibleItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (
        selectedColorHex !== 'ALL' &&
        item.colorHex.toUpperCase() !== selectedColorHex
      ) {
        return false;
      }
      if (q) {
        const haystack =
          `${item.name} ${item.category} ${item.colorName} ${item.season} ${item.notes || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [genderEligibleItems, selectedCategory, selectedColorHex, searchQuery]);

  // Open modal for adding a new garment
  const openAddModal = () => {
    setEditingItem(null);
    setName('');
    setCategory('Tops');
    setColorName('Toasted Camel');
    setColorHex('#B98E62');
    setSeason(user.season);
    setOccasion('Casual');
    setImageUrl('');
    setNotes('');
    setFormError('');
    setFormModalOpen(true);
  };

  // Open modal pre-filled for editing an existing garment
  const openEditModal = (item: ClosetItem) => {
    setEditingItem(item);
    setName(item.name);
    setCategory(
      isMen && item.category === 'Dresses' ? 'Outerwear' : item.category
    );
    setColorName(item.colorName);
    setColorHex(item.colorHex);
    setSeason(item.season);
    setOccasion(item.occasion);
    setImageUrl(item.imageUrl);
    setNotes(item.notes || '');
    setFormError('');
    setFormModalOpen(true);
  };

  // Validate and save Add or Edit form
  const handleSaveGarment = (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      setFormError('Please enter a garment name.');
      return;
    }
    if (!imageUrl) {
      setFormError('Please upload a garment photo.');
      return;
    }

    const safeCategory =
      isMen && category === 'Dresses' ? 'Outerwear' : category;

    if (editingItem) {
      updateClosetItem(editingItem.id, {
        name: name.trim(),
        category: safeCategory,
        colorName: colorName.trim() || 'Custom Tone',
        colorHex,
        season,
        occasion,
        imageUrl,
        notes: notes.trim() || undefined,
      });
    } else {
      addClosetItem({
        name: name.trim(),
        category: safeCategory,
        colorName: colorName.trim() || 'Custom Tone',
        colorHex,
        season,
        occasion,
        imageUrl,
        gender: isMen ? 'men' : 'women',
        notes: notes.trim() || undefined,
      });
    }

    setFormModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    deleteClosetItem(deletingItem.id);
    setDeletingItem(null);
  };

  const handleSendToRack = (item: ClosetItem) => {
    addRackItem({
      name: item.name,
      category: item.category,
      colorName: item.colorName,
      colorHex: item.colorHex,
      imageUrl: item.imageUrl,
      gender: user.gender,
      picked: true,
      source: 'closet',
      notes: item.notes,
    });
  };

  const handleTryOnGarment = (item: ClosetItem) => {
    setActiveTryOnGarment({
      name: item.name,
      imageUrl: item.imageUrl,
      colorHex: item.colorHex,
    });
    showToast(`Loaded "${item.name}" into Virtual Try-On`);
    navigate('/dashboard/virtual-try-on');
  };

  return (
    <div className="space-y-6">
      {/* 1. Embedded Outfit Rack (My Outfit Rack / My Menswear Rack) */}
      <OutfitRack />

      {/* 2. Virtual Closet Header & Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif text-2xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
              Virtual Closet
            </h2>
            <Badge variant="beige">{genderEligibleItems.length} Garments</Badge>
          </div>
          <p className="mt-0.5 text-xs text-[#858585] dark:text-[#A1A1AA]">
            Filter your digitized wardrobe by category, tone swatch, or keyword.
          </p>
        </div>

        <Button type="button" variant="primary" onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Add Garment
        </Button>
      </div>

      {/* 3. Filter Controls: Search Box + Category Pills + Color Dots */}
      <Card className="space-y-4">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          {/* Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...availableCategories] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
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

          {/* Search Box */}
          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#858585]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search garments, colors..."
              aria-label="Search virtual closet"
              className="w-full rounded-xl border border-[#DDD5C8] bg-white py-2 pl-8 pr-3 text-xs text-[#252525] placeholder:text-[#999999] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
            />
          </div>
        </div>

        {/* Clickable Color Dots Strip */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#E5DFD5] pt-3 dark:border-[#323238]">
          <span className="text-xs font-medium text-[#666666] dark:text-[#A1A1AA]">
            Filter by color:
          </span>

          <button
            type="button"
            onClick={() => setSelectedColorHex('ALL')}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              selectedColorHex === 'ALL'
                ? 'bg-[#252525] text-white dark:bg-white dark:text-[#252525]'
                : 'border border-[#DDD5C8] bg-[#F8F6F2] text-[#666666] dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#A1A1AA]'
            }`}
          >
            All Tones
          </button>

          {uniqueColorDots.map((dot) => {
            const active = selectedColorHex === dot.hex;
            return (
              <button
                key={dot.hex}
                type="button"
                onClick={() =>
                  setSelectedColorHex(active ? 'ALL' : dot.hex)
                }
                title={`${dot.label} (${dot.hex})`}
                aria-label={`Filter by ${dot.label}`}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] transition ${
                  active
                    ? 'border-[#8570B5] bg-[#EEE9F6] font-semibold text-[#5F4B8B] dark:bg-[#2E293D] dark:text-[#C5B6E8]'
                    : 'border-[#DDD5C8] bg-white text-[#555555] hover:border-[#8570B5]/60 dark:border-[#383840] dark:bg-[#252529] dark:text-[#A1A1AA]'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: dot.hex }}
                />
                <span className="hidden sm:inline">{dot.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 4. Garment Grid */}
      {filteredItems.length === 0 ? (
        <Card className="py-12 text-center">
          <Shirt className="mx-auto h-8 w-8 text-[#8570B5]" />
          <h3 className="mt-3 font-serif text-xl font-semibold">
            No garments match your current filters
          </h3>
          <p className="mt-1 text-xs text-[#858585] dark:text-[#A1A1AA]">
            Try clearing your search or adding a new piece to your Virtual
            Closet.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCategory('All');
                setSelectedColorHex('ALL');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={openAddModal}
            >
              Add Garment
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredItems.map((item) => (
            <Card
              key={item.id}
              padding="none"
              hover
              className="flex flex-col overflow-hidden"
            >
              {/* Image Header */}
              <div className="relative h-52 w-full overflow-hidden bg-[#E9E1D5] dark:bg-[#18181B]">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
                <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                  <Badge variant="default">{item.category}</Badge>
                  <Badge variant="violet">{item.season}</Badge>
                </div>

                {/* Quick Icon Bar: View / Edit / Delete */}
                <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setViewingItem(item)}
                    title="Inspect garment"
                    aria-label={`View ${item.name}`}
                    className="rounded-lg bg-white/90 p-1.5 text-[#252525] shadow-xs transition hover:bg-white hover:text-[#8570B5]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    title="Edit garment"
                    aria-label={`Edit ${item.name}`}
                    className="rounded-lg bg-white/90 p-1.5 text-[#252525] shadow-xs transition hover:bg-white hover:text-[#8570B5]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingItem(item)}
                    title="Delete garment"
                    aria-label={`Delete ${item.name}`}
                    className="rounded-lg bg-white/90 p-1.5 text-[#252525] shadow-xs transition hover:bg-white hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Card Details */}
              <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                <div className="space-y-1.5">
                  <h3 className="line-clamp-1 text-sm font-semibold text-[#252525] dark:text-[#F5F3EF]">
                    {item.name}
                  </h3>
                  <div className="flex items-center justify-between text-xs text-[#858585] dark:text-[#A1A1AA]">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      {item.colorName}
                    </span>
                    <span>{item.wearCount} wears</span>
                  </div>
                </div>

                {/* Bottom Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleSendToRack(item)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    To Rack
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleTryOnGarment(item)}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#8570B5]" />
                    Try On
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal 1: Add / Edit Garment */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingItem ? 'Edit Garment' : 'Add New Garment'}
        subtitle="Digitize a piece into your Virtual Closet with its dominant color tone."
      >
        <form onSubmit={handleSaveGarment} className="space-y-4">
          <ImageUploadBox
            label="Garment Photo"
            imageUrl={imageUrl}
            onImageChange={(url) => setImageUrl(url)}
            buttonLabel="Upload garment photo"
            aspectClassName="h-44"
          />

          <Input
            label="Garment Name"
            placeholder="e.g., Toasted Camel Trench Coat"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ClothingCategory)
                }
                className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Dominant Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value.toUpperCase())}
                  aria-label="Pick dominant garment color"
                  className="h-10 w-11 cursor-pointer rounded-lg border border-[#DDD5C8] bg-white p-1 dark:border-[#383840] dark:bg-[#1E1E22]"
                />
                <input
                  type="text"
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  placeholder="Color name"
                  className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3 py-2 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Seasonal Harmony
              </label>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as Season)}
                className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              >
                {SEASONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                Primary Occasion
              </label>
              <select
                value={occasion}
                onChange={(e) =>
                  setOccasion(e.target.value as Exclude<OutfitOccasion, 'All'>)
                }
                className="w-full rounded-xl border border-[#DDD5C8] bg-white px-3.5 py-2.5 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#F5F3EF]"
              >
                {OCCASIONS.map((occ) => (
                  <option key={occ} value={occ}>
                    {occ}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Styling Notes (Optional)"
            placeholder="Fabric texture, fit, or pairing ideas"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          {formError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFormModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingItem ? 'Save Changes' : 'Add to Closet'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Inspect Garment Details */}
      <Modal
        open={Boolean(viewingItem)}
        onClose={() => setViewingItem(null)}
        title={viewingItem?.name || 'Garment Details'}
        subtitle={
          viewingItem
            ? `${viewingItem.category} · ${viewingItem.season} Palette`
            : undefined
        }
      >
        {viewingItem && (
          <div className="space-y-4">
            <img
              src={viewingItem.imageUrl}
              alt={viewingItem.name}
              className="h-64 w-full rounded-2xl object-cover"
            />

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">{viewingItem.season}</Badge>
              <Badge variant="beige">{viewingItem.occasion}</Badge>
              <Badge variant="outline">{viewingItem.wearCount} Wears</Badge>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#E5DFD5] bg-white p-3 dark:border-[#323238] dark:bg-[#252529]">
              <span
                className="h-8 w-8 rounded-full border border-black/15"
                style={{ backgroundColor: viewingItem.colorHex }}
              />
              <div>
                <p className="text-sm font-semibold">{viewingItem.colorName}</p>
                <p className="font-mono text-xs text-[#858585]">
                  {viewingItem.colorHex}
                </p>
              </div>
            </div>

            {viewingItem.notes && (
              <p className="text-sm leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
                {viewingItem.notes}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  handleSendToRack(viewingItem);
                  setViewingItem(null);
                }}
              >
                <Plus className="h-4 w-4" />
                Add to Rack
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  const target = viewingItem;
                  setViewingItem(null);
                  handleTryOnGarment(target);
                }}
              >
                <Sparkles className="h-4 w-4" />
                Open in Virtual Try-On
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal 3: Delete Confirmation */}
      <Modal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Remove Garment?"
        subtitle="This removes the item from your current demo Virtual Closet."
        size="sm"
      >
        {deletingItem && (
          <div className="space-y-4">
            <p className="text-sm text-[#555555] dark:text-[#A1A1AA]">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-[#252525] dark:text-[#F5F3EF]">
                {deletingItem.name}
              </span>
              ?
            </p>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeletingItem(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={handleConfirmDelete}
              >
                Delete Garment
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};