import React, { useState } from 'react';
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

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { registerUser } = useToneCraft();

  const [fullName, setFullName] = useState('');
  const [selectedGender, setSelectedGender] = useState<Gender | ''>('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const [errors, setErrors] = useState<{
    fullName?: string;
    gender?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const previewLook =
    selectedGender === 'men'
      ? MENS_LOOKBOOK_GALLERY[0]
      : WOMENS_LOOKBOOK_GALLERY[1];

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);

    const nextErrors: {
      fullName?: string;
      gender?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    if (!selectedGender) {
      nextErrors.gender =
        'Please choose Women or Men to configure your wardrobe edits and outfit rack.';
    }
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password.trim() || password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !selectedGender) {
      return;
    }

    setIsSubmitting(true);
    try {
      await registerUser(fullName.trim(), email, password, selectedGender);
      navigate(
        selectedGender === 'men'
          ? '/dashboard/men-daily-edit'
          : '/dashboard/women-daily-edit'
      );
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Unable to create account right now.'
      );
    } finally {
      setIsSubmitting(false);
    }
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

          <div className="mx-auto my-6 w-full max-w-md space-y-5">
            <div className="space-y-1.5">
              <Badge variant="violet">
                <Sparkles className="h-3.5 w-3.5" />
                Create Studio Profile
              </Badge>
              <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
                Define Your Palette
              </h1>
              <p className="text-sm text-[#666666] dark:text-[#A1A1AA]">
                Set up your personal color profile and separate Women's or Men's
                outfit rack in seconds.
              </p>
            </div>

            {serverError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Full Name"
                type="text"
                placeholder="e.g., Maya Lin or Liam Brooks"
                value={fullName}
                error={errors.fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
              />

              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]">
                  Wardrobe Track <span className="text-rose-500">*</span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGender('women');
                      setErrors((prev) => ({ ...prev, gender: undefined }));
                    }}
                    className={`flex items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                      selectedGender === 'women'
                        ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/60 dark:border-[#9D88CE] dark:bg-[#2E293D]/60'
                        : 'border-[#DDD5C8] bg-white hover:border-[#8570B5]/60 dark:border-[#383840] dark:bg-[#252529]'
                    }`}
                  >
                    <img
                      src={WOMENS_LOOKBOOK_GALLERY[1].imageUrl}
                      alt="Women's Wardrobe"
                      className="h-12 w-11 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">Women</span>
                        {selectedGender === 'women' && (
                          <CheckCircle2 className="h-4 w-4 text-[#8570B5]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#858585] dark:text-[#A1A1AA]">
                        Womenswear Rack
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGender('men');
                      setErrors((prev) => ({ ...prev, gender: undefined }));
                    }}
                    className={`flex items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                      selectedGender === 'men'
                        ? 'border-2 border-[#8570B5] bg-[#EEE9F6]/60 dark:border-[#9D88CE] dark:bg-[#2E293D]/60'
                        : 'border-[#DDD5C8] bg-white hover:border-[#8570B5]/60 dark:border-[#383840] dark:bg-[#252529]'
                    }`}
                  >
                    <img
                      src={MENS_LOOKBOOK_GALLERY[0].imageUrl}
                      alt="Men's Wardrobe"
                      className="h-12 w-11 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">Men</span>
                        {selectedGender === 'men' && (
                          <CheckCircle2 className="h-4 w-4 text-[#8570B5]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#858585] dark:text-[#A1A1AA]">
                        Menswear Rack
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
                placeholder="you@example.com"
                value={email}
                error={errors.email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#555555] dark:text-[#A1A1AA]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      }}
                      placeholder="Min 8 chars"
                      className={`w-full rounded-xl border bg-white px-3.5 py-2.5 pr-9 text-sm text-[#252525] focus:border-[#8570B5] focus:outline-none dark:bg-[#1E1E22] dark:text-[#F5F3EF] ${
                        errors.password
                          ? 'border-rose-500'
                          : 'border-[#DDD5C8] dark:border-[#383840]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#858585]"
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

                <Input
                  label="Confirm Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Repeat password"
                  value={confirmPassword}
                  error={errors.confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      confirmPassword: undefined,
                    }));
                  }}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? 'Creating Account...'
                  : 'Create Account & Enter Studio'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="text-center text-xs text-[#666666] dark:text-[#A1A1AA]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#8570B5] hover:underline"
              >
                Sign in here
              </Link>
            </p>
          </div>

          <p className="text-center text-[11px] text-[#858585] lg:text-left">
            Account metadata syncs to your local backend · Photos stay on your device.
          </p>
        </div>

        <div className="hidden border-l border-[#E5DFD5] bg-[#E9E1D5]/55 p-8 dark:border-[#323238] dark:bg-[#222226] lg:col-span-6 lg:flex lg:flex-col lg:justify-center">
          <div className="mx-auto w-full max-w-md space-y-5">
            <Badge variant="beige">
              {selectedGender === 'men'
                ? 'Menswear Capsule Preview'
                : 'Womenswear Atelier Preview'}
            </Badge>

            <Card padding="none" className="overflow-hidden shadow-md">
              <img
                src={previewLook.imageUrl}
                alt={previewLook.title}
                className="h-80 w-full object-cover"
              />
              <div className="space-y-2 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8570B5]">
                  {selectedGender === 'men'
                    ? "Included in Men's Daily & Formal Edits"
                    : "Included in Women's Daily & Evening Edits"}
                </p>
                <h2 className="font-serif text-2xl font-semibold">
                  {previewLook.title}
                </h2>
                <p className="text-sm text-[#666666] dark:text-[#A1A1AA]">
                  {previewLook.caption}
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
