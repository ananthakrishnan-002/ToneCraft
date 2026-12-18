import React, { useEffect, useState } from 'react';
import {
  Check,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  Shield,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ImageUploadBox } from '../../components/ImageUploadBox';
import { Badge, Button, Card, Input, Modal } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES, STUDIO_IMAGES } from '../../data/demoData';
import { Gender, Season } from '../../types';

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

const SKIN_DEPTH_LABELS: Record<number, string> = {
  1: 'Step 1 · Porcelain Ivory',
  2: 'Step 2 · Light Beige',
  3: 'Step 3 · Warm Golden',
  4: 'Step 4 · Rich Amber',
  5: 'Step 5 · Deep Chestnut',
  6: 'Step 6 · Espresso Ebony',
};

async function compressAvatarToDataUrl(
  sourceUrl: string,
  file?: File | null
): Promise<string> {
  const blob: Blob = file
    ? file
    : await (async () => {
        const res = await fetch(sourceUrl);
        if (!res.ok) {
          throw new Error('Could not read the selected image. Please upload it again.');
        }
        return res.blob();
      })();

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the selected portrait image.'));
      el.src = objectUrl;
    });

    const maxDim = 512;
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDim / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas context unavailable for resizing portrait.');
    }

    // White backdrop so transparent PNGs don't turn black in JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    updateUserProfile,
    updateUserSeason,
    switchGender,
    darkMode,
    toggleDarkMode,
    logoutUser,
    showToast,
  } = useToneCraft();

  // Editable profile form state synced with ToneCraftContext
  const [name, setName] = useState<string>(user.name);
  const [email, setEmail] = useState<string>(user.email);
  const [avatarUrl, setAvatarUrl] = useState<string>(user.avatarUrl);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [profileError, setProfileError] = useState<string>('');

  // Studio behavior toggles (local demo preferences)
  const [autoSyncTryOn, setAutoSyncTryOn] = useState<boolean>(true);
  const [showRgbCodes, setShowRgbCodes] = useState<boolean>(true);
  const [strictSeasonFilter, setStrictSeasonFilter] = useState<boolean>(false);

  // Reset confirmation modal
  const [resetModalOpen, setResetModalOpen] = useState<boolean>(false);

  // Keep local form fields synced if user switches gender or updates profile elsewhere
  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setAvatarUrl(user.avatarUrl);
  }, [user.name, user.email, user.avatarUrl]);

  const handleAvatarChange = (url: string, file?: File) => {
    setAvatarUrl(url);
    setPendingAvatarFile(file ?? null);
    setProfileError('');
  };

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim() || name.trim().length < 2) {
      setProfileError('Please enter a display name with at least 2 characters.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setProfileError('Please enter a valid email address.');
      return;
    }

    setProfileError('');
    try {
      let finalAvatarUrl =
        avatarUrl ||
        (user.gender === 'men'
          ? STUDIO_IMAGES.menPortrait
          : STUDIO_IMAGES.womenPortrait);

      if (pendingAvatarFile || finalAvatarUrl.startsWith('blob:')) {
        finalAvatarUrl = await compressAvatarToDataUrl(
          finalAvatarUrl,
          pendingAvatarFile
        );
      }

      setPendingAvatarFile(null);
      setAvatarUrl(finalAvatarUrl);
      updateUserProfile({
        name: name.trim(),
        email: email.trim(),
        avatarUrl: finalAvatarUrl,
      });
      showToast('Saved profile and portrait settings');
    } catch (err) {
      setProfileError(
        err instanceof Error
          ? err.message
          : 'Could not process the selected portrait image.'
      );
    }
  };

  const handleGenderTrackSwitch = (nextGender: Gender) => {
    if (nextGender === user.gender) return;
    switchGender(nextGender);
  };

  const handleSeasonSelect = (season: Season) => {
    const profile = SEASON_PROFILES[season];
    updateUserSeason(season, profile.subSeason, profile.undertone);
  };

  const handleResetDefaults = () => {
    setPendingAvatarFile(null);
    const defaultGender: Gender = user.gender;
    const defaultPortrait =
      defaultGender === 'men'
        ? STUDIO_IMAGES.menPortrait
        : STUDIO_IMAGES.womenPortrait;

    updateUserProfile({
      name: defaultGender === 'men' ? 'Julian Mercer' : 'Elena Vance',
      email:
        defaultGender === 'men'
          ? 'julian.mercer@tonecraft.studio'
          : 'elena.vance@tonecraft.studio',
      avatarUrl: defaultPortrait,
      skinDepth: 3,
    });
    updateUserSeason('Autumn', 'Soft Autumn', 'Warm');
    setAutoSyncTryOn(true);
    setShowRgbCodes(true);
    setStrictSeasonFilter(false);
    setResetModalOpen(false);
    showToast('Restored default Soft Autumn studio settings', 'info');
  };

  const handleSignOut = () => {
    logoutUser();
    navigate('/login');
  };

  const activeSeasonProfile = SEASON_PROFILES[user.season];

  return (
    <div className="space-y-6">
      {/* 1. Header Summary Card */}
      <Card className="flex flex-col justify-between gap-4 bg-gradient-to-br from-white via-[#F8F6F2] to-[#EEE9F6]/55 dark:from-[#252529] dark:via-[#222226] dark:to-[#2E293D]/40 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <img
            src={user.avatarUrl}
            alt={user.name}
            className="h-16 w-16 shrink-0 rounded-2xl border-2 border-[#8570B5]/40 object-cover"
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">{user.subSeason}</Badge>
              <Badge variant="beige">
                {user.gender === 'men' ? 'Men Atelier' : 'Women Atelier'}
              </Badge>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#252525] dark:text-[#F5F3EF]">
              {user.name}
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
              {user.email} · {user.undertone} Undertone ·{' '}
              {SKIN_DEPTH_LABELS[user.skinDepth] || `Step ${user.skinDepth}`}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setResetModalOpen(true)}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reset Defaults
        </Button>
      </Card>

      {/* 2. Main Split: Profile & Portrait | Wardrobe Track & Color Calibration */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Profile & Portrait Form */}
        <Card className="space-y-4 lg:col-span-6">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-[#8570B5]" />
            <h3 className="font-serif text-xl font-semibold">
              Profile & Studio Portrait
            </h3>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <ImageUploadBox
              label="Studio Portrait (Used in Color Analysis & Try-On)"
              imageUrl={avatarUrl}
              onImageChange={handleAvatarChange}
              buttonLabel="Upload portrait photo"
              helperText="Upload a daylight portrait or choose a built-in sample below"
              aspectClassName="h-48"
            />

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#858585]">Restore sample portrait:</span>
              <button
                type="button"
                onClick={() => { setPendingAvatarFile(null); setAvatarUrl(STUDIO_IMAGES.womenPortrait); }}
                className="font-semibold text-[#8570B5] hover:underline"
              >
                Women Sample
              </button>
              <span className="text-[#CCCCCC]">·</span>
              <button
                type="button"
                onClick={() => { setPendingAvatarFile(null); setAvatarUrl(STUDIO_IMAGES.menPortrait); }}
                className="font-semibold text-[#8570B5] hover:underline"
              >
                Men Sample
              </button>
            </div>

            <Input
              label="Display Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
            />

            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@tonecraft.studio"
            />

            {profileError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {profileError}
              </p>
            )}

            <div className="pt-1">
              <Button type="submit" variant="primary" fullWidth>
                <Check className="h-4 w-4" />
                Save Profile Changes
              </Button>
            </div>
          </form>
        </Card>

        {/* Right Column: Wardrobe Track, Seasonal Profile & Appearance */}
        <div className="space-y-6 lg:col-span-6">
          {/* Wardrobe Track Switcher (Women / Men) */}
          {(user.gender as string) !== 'men' && (
<Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#8570B5]" />
                <h3 className="font-serif text-lg font-semibold">
                  Wardrobe Track & Rack Separation
                </h3>
              </div>
              <Badge variant="violet">
                {user.gender === 'men' ? 'Men Active' : 'Women Active'}
              </Badge>
            </div>

            <p className="text-xs leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
              Switching tracks updates your curated daily edits, lookbook
              suggestions, and switches between{' '}
              <strong>My Outfit Rack</strong> and{' '}
              <strong>My Menswear Rack</strong>.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleGenderTrackSwitch('women')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  user.gender === 'women'
                    ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/55 dark:border-[#9D88CE] dark:bg-[#2E293D]/55'
                    : 'border-[#E5DFD5] bg-[#F8F6F2] hover:border-[#8570B5]/60 dark:border-[#323238] dark:bg-[#1E1E22]'
                }`}
              >
                <p className="text-sm font-semibold">Women’s Atelier</p>
                <p className="mt-0.5 text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                  Daily Edit, Dresses & Evening, My Outfit Rack
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleGenderTrackSwitch('men')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  user.gender === 'men'
                    ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/55 dark:border-[#9D88CE] dark:bg-[#2E293D]/55'
                    : 'border-[#E5DFD5] bg-[#F8F6F2] hover:border-[#8570B5]/60 dark:border-[#323238] dark:bg-[#1E1E22]'
                }`}
              >
                <p className="text-sm font-semibold">Men’s Atelier</p>
                <p className="mt-0.5 text-[11px] text-[#666666] dark:text-[#A1A1AA]">
                  Daily Edit, Formal & Travel, My Menswear Rack
                </p>
              </button>
            </div>
          </Card>
)}

          {/* Active Seasonal Palette & Skin Depth */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[#8570B5]" />
                <h3 className="font-serif text-lg font-semibold">
                  Active Color Season & Skin Depth
                </h3>
              </div>
              <Badge variant="beige">{activeSeasonProfile.subSeason}</Badge>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SEASONS.map((season) => {
                const profile = SEASON_PROFILES[season];
                const isSelected = user.season === season;
                return (
                  <button
                    key={season}
                    type="button"
                    onClick={() => handleSeasonSelect(season)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      isSelected
                        ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/55 dark:border-[#9D88CE] dark:bg-[#2E293D]/55'
                        : 'border-[#E5DFD5] bg-[#F8F6F2] hover:border-[#8570B5]/60 dark:border-[#323238] dark:bg-[#1E1E22]'
                    }`}
                  >
                    <p className="text-xs font-semibold">{season}</p>
                    <p className="text-[10px] text-[#858585]">
                      {profile.undertone}
                    </p>
                    <div className="mt-2 flex gap-1">
                      {profile.recommendedColors.slice(0, 4).map((swatch) => (
                        <span
                          key={swatch.hex}
                          className="h-3 flex-1 rounded-full border border-black/10"
                          style={{ backgroundColor: swatch.hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Skin Depth Selector (1–6) */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs font-medium">
                <span>Skin Depth Level</span>
                <span className="text-[#8570B5]">
                  {SKIN_DEPTH_LABELS[user.skinDepth]}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {[1, 2, 3, 4, 5, 6].map((level) => {
                  const active = user.skinDepth === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => updateUserProfile({ skinDepth: level })}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        active
                          ? 'border-[#8570B5] bg-[#8570B5] text-white'
                          : 'border-[#DDD5C8] bg-[#F8F6F2] text-[#555555] hover:border-[#8570B5] dark:border-[#383840] dark:bg-[#1E1E22] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Theme & Studio Preferences */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {darkMode ? (
                  <Moon className="h-4 w-4 text-[#8570B5]" />
                ) : (
                  <Sun className="h-4 w-4 text-[#8570B5]" />
                )}
                <h3 className="font-serif text-lg font-semibold">
                  Appearance & Preferences
                </h3>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleDarkMode}
              >
                {darkMode ? (
                  <>
                    <Sun className="h-3.5 w-3.5" />
                    Warm Ivory Light
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    Charcoal Dark
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] px-3.5 py-2.5 dark:border-[#323238] dark:bg-[#1E1E22]">
                <span className="font-medium">
                  Auto-load picked rack items into Virtual Try-On
                </span>
                <input
                  type="checkbox"
                  checked={autoSyncTryOn}
                  onChange={(e) => {
                    setAutoSyncTryOn(e.target.checked);
                    showToast('Updated Virtual Try-On sync preference', 'info');
                  }}
                  className="h-4 w-4 accent-[#8570B5]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] px-3.5 py-2.5 dark:border-[#323238] dark:bg-[#1E1E22]">
                <span className="font-medium">
                  Display RGB values alongside HEX swatch codes
                </span>
                <input
                  type="checkbox"
                  checked={showRgbCodes}
                  onChange={(e) => {
                    setShowRgbCodes(e.target.checked);
                    showToast('Updated swatch code display preference', 'info');
                  }}
                  className="h-4 w-4 accent-[#8570B5]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] px-3.5 py-2.5 dark:border-[#323238] dark:bg-[#1E1E22]">
                <span className="font-medium">
                  Prioritize {user.season}-matched pieces in Outfit Generator
                </span>
                <input
                  type="checkbox"
                  checked={strictSeasonFilter}
                  onChange={(e) => {
                    setStrictSeasonFilter(e.target.checked);
                    showToast('Updated Outfit Generator priority rule', 'info');
                  }}
                  className="h-4 w-4 accent-[#8570B5]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD5] pt-3 dark:border-[#323238]">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#858585]">
                <Shield className="h-3.5 w-3.5 text-[#8570B5]" />
                Synced with your ToneCraft account · Weather via Open-Meteo
              </span>

              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={handleSignOut}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Confirmation Modal for Restoring Defaults */}
      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Restore Default Studio Profile?"
        subtitle="Resets your name, portrait, and seasonal calibration back to the Soft Autumn demo preset."
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
            Your Virtual Closet garments and Outfit Rack items will remain
            available in your current session.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleResetDefaults}
            >
              Restore Defaults
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
