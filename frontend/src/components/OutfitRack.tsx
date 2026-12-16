import React, { useMemo, useState } from 'react';
import {
  Check,
  Filter,
  FolderPlus,
  Plus,
  Shirt,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToneCraft } from '../context/ToneCraftContext';
import { ClosetItem, ClothingCategory } from '../types';
import { ImageUploadBox } from './ImageUploadBox';
import { Badge, Button, Card, Input, Modal } from './ui';

export interface OutfitRackProps {
  compact?: boolean;
}

const ALL_CATEGORIES: ClothingCategory[] = [
  'Tops',
  'Bottoms',
  'Outerwear',
  'Dresses',
  'Shoes',
  'Accessories',
];

export const OutfitRack: React.FC<OutfitRackProps> = ({ compact = false }) => {
  const navigate = useNavigate();
  const {
    user,
    activeRack,
    addRackItem,
    togglePickRackItem,
    removeRackItem,
    closetItems,
    setActiveTryOnGarment,
    showToast,
  } = useToneCraft();

  const isMen = user.gender === 'men';
  const rackTitle = isMen ? 'My Menswear Rack' : 'My Outfit Rack';

  // Filter toggle: show all items or only "Picked" items
  const [onlyPicked, setOnlyPicked] = useState(false);

  // Add-to-Rack modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [addMode, setAddMode] = useState<'upload' | 'closet'>('upload');

  // Upload existing outfit form state
  const [outfitName, setOutfitName] = useState('');
  const [category, setCategory] = useState<ClothingCategory>('Outerwear');
  const [colorName, setColorName] = useState('Warm Taupe');
  const [colorHex, setColorHex] = useState('#B98E62');
  const [uploadedImageUrl, setUploadedImageUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Available categories (strictly excluding Dresses when gender === 'men')
  const availableCategories = useMemo(
    () =>
      isMen
        ? ALL_CATEGORIES.filter((cat) => cat !== 'Dresses')
        : ALL_CATEGORIES,
    [isMen]
  );

  // Enforce menswear-only rule on visible rack items
  const genderFilteredRack = useMemo(() => {
    if (!isMen) return activeRack;
    return activeRack.filter(
      (item) =>
        item.category !== 'Dresses' &&
        !/dress|blouse|skirt/i.test(item.name)
    );
  }, [activeRack, isMen]);

  const displayedItems = useMemo(() => {
    const filtered = onlyPicked
      ? genderFilteredRack.filter((item) => item.picked)
      : genderFilteredRack;
    return compact ? filtered.slice(0, 4) : filtered;
  }, [genderFilteredRack, onlyPicked, compact]);

  const pickedCount = genderFilteredRack.filter((item) => item.picked).length;

  // Eligible closet items when importing into the active gender's rack
  const eligibleClosetItems = useMemo(() => {
    if (!isMen) return closetItems;
    return closetItems.filter(
      (item) =>
        item.gender !== 'women' &&
        item.category !== 'Dresses' &&
        !/dress|blouse|skirt/i.test(item.name)
    );
  }, [closetItems, isMen]);

  // Send selected rack garment straight to Virtual Try-On
  const handleWearInTryOn = (item: {
    name: string;
    imageUrl: string;
    colorHex: string;
  }) => {
    setActiveTryOnGarment({
      name: item.name,
      imageUrl: item.imageUrl,
      colorHex: item.colorHex,
    });
    showToast(`Loaded "${item.name}" into Virtual Try-On`);
    navigate('/dashboard/virtual-try-on');
  };

  const resetUploadForm = () => {
    setOutfitName('');
    setCategory('Outerwear');
    setColorName('Warm Taupe');
    setColorHex('#B98E62');
    setUploadedImageUrl('');
    setNotes('');
    setFormError('');
  };

  const handleSaveUploadedOutfit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!outfitName.trim()) {
      setFormError('Please enter a name for this outfit or garment.');
      return;
    }
    if (!uploadedImageUrl) {
      setFormError('Please upload an existing outfit photo first.');
      return;
    }

    addRackItem({
      name: outfitName.trim(),
      category: isMen && category === 'Dresses' ? 'Outerwear' : category,
      colorName: colorName.trim() || 'Custom Shade',
      colorHex,
      imageUrl: uploadedImageUrl,
      gender: user.gender,
      picked: true,
      source: 'uploaded',
      notes: notes.trim() || undefined,
    });

    resetUploadForm();
    setModalOpen(false);
  };

  const handleAddFromCloset = (closetItem: ClosetItem) => {
    addRackItem({
      name: closetItem.name,
      category: closetItem.category,
      colorName: closetItem.colorName,
      colorHex: closetItem.colorHex,
      imageUrl: closetItem.imageUrl,
      gender: user.gender,
      picked: true,
      source: 'closet',
      notes: closetItem.notes,
    });
    setModalOpen(false);
  };

  return (
    <Card className="space-y-4">
      {/* Rack Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-serif text-xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
              {rackTitle}
            </h2>
            <Badge variant="violet">
              {pickedCount} Picked / {genderFilteredRack.length} Total
            </Badge>
          </div>
          <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
            {isMen
              ? 'Stage your menswear pieces, toggle Picked for today, or launch directly in Virtual Try-On.'
              : 'Stage your owned outfits, toggle Picked for today, or launch directly in Virtual Try-On.'}
          </p>
        </div>

        {/* Filter & Add Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={onlyPicked ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setOnlyPicked((prev) => !prev)}
          >
            <Filter className="h-3.5 w-3.5" />
            {onlyPicked ? 'Showing Picked' : 'Filter Picked'}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              resetUploadForm();
              setModalOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Existing Outfit
          </Button>
        </div>
      </div>

      {/* Rack Garment Cards */}
      {displayedItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D6CEC0] bg-[#F8F6F2] px-6 py-8 text-center dark:border-[#383840] dark:bg-[#1E1E22]">
          <Shirt className="mx-auto h-7 w-7 text-[#8570B5]" />
          <p className="mt-2 text-sm font-medium text-[#252525] dark:text-[#F5F3EF]">
            {onlyPicked
              ? 'No picked items on your rack yet.'
              : `Your ${rackTitle} is empty.`}
          </p>
          <p className="mt-1 text-xs text-[#858585] dark:text-[#A1A1AA]">
            {onlyPicked
              ? 'Switch back to all rack items or mark pieces as Picked.'
              : 'Upload an existing outfit photo or pull a piece from your Virtual Closet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {displayedItems.map((item) => (
            <div
              key={item.id}
              className={`group flex flex-col overflow-hidden rounded-2xl border transition-all ${
                item.picked
                  ? 'border-[#8570B5] bg-[#EEE9F6]/25 dark:border-[#9D88CE] dark:bg-[#2E293D]/25'
                  : 'border-[#E5DFD5] bg-[#F8F6F2]/70 dark:border-[#323238] dark:bg-[#1E1E22]'
              }`}
            >
              {/* Thumbnail */}
              <div className="relative h-44 w-full overflow-hidden bg-[#E9E1D5] dark:bg-[#18181B]">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                  <Badge variant="default">{item.category}</Badge>
                </div>
                <button
                  type="button"
                  onClick={() => removeRackItem(item.id)}
                  title="Remove from rack"
                  aria-label={`Remove ${item.name} from rack`}
                  className="absolute right-2.5 top-2.5 rounded-lg bg-white/85 p-1.5 text-[#555555] opacity-90 transition hover:bg-white hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Details & Pick / Wear Buttons */}
              <div className="flex flex-1 flex-col justify-between space-y-3 p-3.5">
                <div>
                  <h3 className="line-clamp-1 text-sm font-semibold text-[#252525] dark:text-[#F5F3EF]">
                    {item.name}
                  </h3>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-[#858585] dark:text-[#A1A1AA]">
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: item.colorHex }}
                    />
                    <span className="truncate">{item.colorName}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => togglePickRackItem(item.id)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      item.picked
                        ? 'bg-[#8570B5] text-white shadow-xs hover:bg-[#745FA4]'
                        : 'border border-[#DDD5C8] bg-white text-[#252525] hover:bg-[#EEE9F6]/60 dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]'
                    }`}
                  >
                    {item.picked && <Check className="h-3.5 w-3.5" />}
                    {item.picked ? 'Picked' : 'Pick'}
                  </button>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleWearInTryOn(item)}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#8570B5]" />
                    Wear
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Add Existing Outfit (Upload Photo or Pick from Closet) */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Add to ${rackTitle}`}
        subtitle="Upload a photo of an outfit you already own or import a piece from your Virtual Closet."
      >
        <div className="space-y-4">
          {/* Source Mode Switcher */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#E9E1D5]/60 p-1 dark:bg-[#18181B]">
            <button
              type="button"
              onClick={() => {
                setAddMode('upload');
                setFormError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                addMode === 'upload'
                  ? 'bg-white text-[#252525] shadow-xs dark:bg-[#252529] dark:text-[#F5F3EF]'
                  : 'text-[#666666] hover:text-[#252525] dark:text-[#A1A1AA]'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Own Photo
            </button>
            <button
              type="button"
              onClick={() => {
                setAddMode('closet');
                setFormError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                addMode === 'closet'
                  ? 'bg-white text-[#252525] shadow-xs dark:bg-[#252529] dark:text-[#F5F3EF]'
                  : 'text-[#666666] hover:text-[#252525] dark:text-[#A1A1AA]'
              }`}
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Add from Closet
            </button>
          </div>

          {addMode === 'upload' ? (
            <form onSubmit={handleSaveUploadedOutfit} className="space-y-4">
              <ImageUploadBox
                label="Existing Outfit / Garment Photo"
                imageUrl={uploadedImageUrl}
                onImageChange={(url) => setUploadedImageUrl(url)}
                buttonLabel="Upload outfit photo"
                aspectClassName="h-44"
              />

              <Input
                label="Outfit or Garment Name"
                placeholder={
                  isMen
                    ? 'e.g., Sand Linen Overshirt'
                    : 'e.g., Espresso Tailored Blazer'
                }
                value={outfitName}
                onChange={(e) => setOutfitName(e.target.value)}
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
                    Primary Tone
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value.toUpperCase())}
                      aria-label="Pick garment color"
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

              <Input
                label="Styling Note (Optional)"
                placeholder="e.g., Great with cream trousers or loafers"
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
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save to {rackTitle}
                </Button>
              </div>
            </form>
          ) : (
            /* Pick from Virtual Closet list */
            <div className="space-y-2.5">
              {eligibleClosetItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E5DFD5] bg-white p-2.5 dark:border-[#323238] dark:bg-[#252529]"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-12 w-12 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#252525] dark:text-[#F5F3EF]">
                        {item.name}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-[#858585] dark:text-[#A1A1AA]">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        <span>
                          {item.category} · {item.colorName}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleAddFromCloset(item)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </Card>
  );
};