import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import {
  MENS_LOOKBOOK_GALLERY,
  WOMENS_LOOKBOOK_GALLERY,
} from '../../data/demoData';
import { Gender } from '../../types';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginUser, enterDemoSession } = useToneCraft();

  const [selectedGender, setSelectedGender] = useState<Gender | ''>('');
  const [email, setEmail] = useState('aarav@tonecraft.app');
  const [password, setPassword] = useState('Password123');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const [activeLookIndex, setActiveLookIndex] = useState(0);

  const [errors, setErrors] = useState<{
    gender?: string;
    email?: string;
    password?: string;
  }>({});

  const activeGallery =
    selectedGender === 'men' ? MENS_LOOKBOOK_GALLERY : WOMENS_LOOKBOOK_GALLERY;

  useEffect(() => {
    setActiveLookIndex(0);
  }, [selectedGender]);

  const currentLook = activeGallery[activeLookIndex] || activeGallery[0];

  const handleSelectGender = (gender: Gender) => {
    setSelectedGender(gender);
    setErrors((prev) => ({ ...prev, gender: undefined }));
    setServerError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);

    const nextErrors: {
      gender?: string;
      email?: string;
      password?: string;
    } = {};

    if (!selectedGender) {
      nextErrors.gender =
        'Please select Women or Men before signing in to load your tailored studio.';
    }
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password.trim() || password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !selectedGender) {
      return;
    }

    setIsSubmitting(true);
    try {
      await loginUser(email, password, selectedGender);
      navigate(
        selectedGender === 'men'
          ? '/dashboard/men-daily-edit'
          : '/dashboard/women-daily-edit'
      );
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to sign in right now.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOfflineDemo = () => {
    const track: Gender = selectedGender || 'women';
    enterDemoSession(email, track);
    navigate(
      track === 'men'
        ? '/dashboard/men-daily-edit'
        : '/dashboard/women-daily-edit'
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#252525] dark:bg-[#18181B] dark:text-[#F5F3EF]">
      <div className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 lg:grid-cols-12">
        <div className="flex flex-col justify-between px-4 py-8 sm:px-8 lg:col-span-6 lg:px-12">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8570B5] font-serif text-lg font-bold text-white">
                T
              </span>
              <span className="font-serif text-xl font-semibold">
                ToneCraft
              </span>
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666666] transition hover:text-[#252525] dark:text-[#A1A1AA] dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>

          <div className="mx-auto my-8 w-full max-w-md space-y-6">
            <div className="space-y-2">
              <Badge variant="violet">
                <Sparkles className="h-3.5 w-3.5" />
                Studio Sign In
              </Badge>
              <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
                Welcome Back
              </h1>
              <p className="text-sm text-[#666666] dark:text-[#A1A1AA]">
                Choose your styling track below to unlock your seasonal palette,
                curated edits, and Virtual Try-On studio.
              </p>
            </div>

            {serverError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                    1. Select Wardrobe Track <span className="text-rose-500">*</span>
                  </label>
                  {selectedGender && (
                    <span className="text-xs font-medium text-[#8570B5]">
                      {selectedGender === 'men'
                        ? 'Menswear Studio Selected'
                        : 'Womenswear Studio Selected'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleSelectGender('women')}
                    className={`group flex items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                      selectedGender === 'women'
                        ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/60 shadow-xs dark:border-[#9D88CE] dark:bg-[#2E293D]/60'
                        : 'border-[#DDD5C8] bg-white hover:border-[#8570B5]/60 dark:border-[#383840] dark:bg-[#252529]'
                    }`}
                  >
                    <img
                      src={WOMENS_LOOKBOOK_GALLERY[0].imageUrl}
                      alt="Women's Edit"
                      className="h-14 w-12 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold">Women</span>
                        {selectedGender === 'women' && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#8570B5]" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#858585] dark:text-[#A1A1AA]">
                        Daily & Evening
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectGender('men')}
                    className={`group flex items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                      selectedGender === 'men'
                        ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/60 shadow-xs dark:border-[#9D88CE] dark:bg-[#2E293D]/60'
                        : 'border-[#DDD5C8] bg-white hover:border-[#8570B5]/60 dark:border-[#383840] dark:bg-[#252529]'
                    }`}
                  >
                    <img
                      src={MENS_LOOKBOOK_GALLERY[0].imageUrl}
                      alt="Men's Edit"
                      className="h-14 w-12 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold">Men</span>
                        {selectedGender === 'men' && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#8570B5]" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#858585] dark:text-[#A1A1AA]">
                        Daily & Formal
                      </p>
                    </div>
                  </button>
                </div>

                {errors.gender && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.gender}
                  </p>
                )}
              </div>

              <Input
                label="Email Address"
                type="email"
                placeholder="you@tonecraft.studio"
                value={email}
                error={errors.email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }}
              />

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-[#8570B5] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    placeholder="Enter your password"
                    className={`w-full rounded-xl border bg-white px-3.5 py-2.5 pr-10 text-sm text-[#252525] transition-colors focus:border-[#8570B5] focus:outline-none focus:ring-2 focus:ring-[#8570B5]/20 dark:bg-[#1E1E22] dark:text-[#F5F3EF] ${
                      errors.password
                        ? 'border-rose-500'
                        : 'border-[#DDD5C8] dark:border-[#383840]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#858585] hover:text-[#252525] dark:hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {errors.password && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errors.password}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? 'Signing In...'
                  : `Sign In to ${
                      selectedGender === 'men'
                        ? "Men's Studio"
                        : selectedGender === 'women'
                        ? "Women's Studio"
                        : 'ToneCraft'
                    }`}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="flex flex-col items-center gap-2 text-center text-xs text-[#666666] dark:text-[#A1A1AA]">
              <p>
                New to ToneCraft?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-[#8570B5] hover:underline"
                >
                  Create a free studio profile
                </Link>
              </p>
              <button
                type="button"
                onClick={handleOfflineDemo}
                className="text-[11px] font-medium text-[#858585] underline-offset-2 hover:text-[#252525] hover:underline dark:hover:text-white"
              >
                Or continue in offline demo mode
              </button>
            </div>
          </div>

          <p className="text-center text-[11px] text-[#858585] lg:text-left">
            Connected to ToneCraft Local API · User photos stay strictly on your device.
          </p>
        </div>

        <div className="hidden border-l border-[#E5DFD5] bg-[#E9E1D5]/55 p-8 dark:border-[#323238] dark:bg-[#222226] lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
          <div className="flex items-center justify-between">
            <Badge variant="beige">
              {selectedGender === 'men'
                ? 'Menswear Capsule Lookbook · 5 Looks'
                : "Womenswear Editorial Lookbook · 4 Looks"}
            </Badge>
            <span className="text-xs font-medium text-[#666666] dark:text-[#A1A1AA]">
              {activeLookIndex + 1} / {activeGallery.length}
            </span>
          </div>

          <Card padding="none" className="my-6 overflow-hidden shadow-md">
            <div className="relative h-[430px] w-full bg-[#DDD5C8]">
              <img
                src={currentLook.imageUrl}
                alt={currentLook.title}
                className="h-full w-full object-cover transition-all duration-300"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-6 text-white">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#E9E1D5]">
                  {selectedGender === 'men'
                    ? 'Soft Autumn Menswear Edit'
                    : 'Soft Autumn Womenswear Edit'}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold">
                  {currentLook.title}
                </h2>
                <p className="mt-1 text-sm text-white/85">
                  {currentLook.caption}
                </p>
              </div>
            </div>
          </Card>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#666666] dark:text-[#A1A1AA]">
              Click any look to preview
            </p>
            <div
              className={`grid gap-3 ${
                activeGallery.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
              }`}
            >
              {activeGallery.map((look, index) => {
                const isSelected = index === activeLookIndex;
                return (
                  <button
                    key={look.id}
                    type="button"
                    onClick={() => setActiveLookIndex(index)}
                    className={`group overflow-hidden rounded-xl border-2 text-left transition ${
                      isSelected
                        ? 'border-[#8570B5] ring-2 ring-[#8570B5]/30'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={look.imageUrl}
                      alt={look.title}
                      className="h-20 w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
