import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Layers,
  Moon,
  Palette,
  Shirt,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ColorSwatch } from '../../components/ColorSwatch';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import {
  INITIAL_OUTFITS,
  SEASON_PROFILES,
  STUDIO_IMAGES,
} from '../../data/demoData';
import { Season } from '../../types';

const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Discover Your Seasonal Palette',
    description:
      'Upload a portrait or drape digital fabrics to pinpoint whether Warm Spring, Soft Summer, Soft Autumn, or Cool Winter brings clarity to your skin tone.',
    icon: Palette,
  },
  {
    step: '02',
    title: 'Organize Your Closet & Outfit Rack',
    description:
      'Digitize garments you already own, keep separate Women’s and Men’s racks, and filter high-harmony pieces for work, travel, or evening events.',
    icon: Shirt,
  },
  {
    step: '03',
    title: 'Preview Looks & Shop with Confidence',
    description:
      'Layer outfits onto your photo in Virtual Try-On and check store pieces against your palette before buying.',
    icon: Layers,
  },
];

const FAQ_ITEMS = [
  {
    question: 'How does ToneCraft determine my seasonal color profile?',
    answer:
      'ToneCraft evaluates three visual dimensions—undertone warmth, light-to-deep value, and muted-to-clear chroma—matching your features to Spring, Summer, Autumn, or Winter palettes.',
  },
  {
    question: 'Are Women’s and Men’s wardrobe suggestions separated?',
    answer:
      'Yes. Selecting Women or Men at sign-in tailors your daily edits, lookbook galleries, Virtual Try-On tabs, and keeps My Menswear Rack strictly focused on menswear.',
  },
  {
    question: 'Can I test outfits I already own?',
    answer:
      'Yes. You can upload photos of your own garments into My Outfit Rack or Virtual Closet and overlay them onto your portrait in Virtual Try-On.',
  },
  {
    question: 'Does this demo connect to an external server?',
    answer:
      'No. All scans, uploads, racks, and trip checklists run interactively in your browser session using sample data and local object URLs.',
  },
];

export const LandingPage: React.FC = () => {
  const { user, darkMode, toggleDarkMode } = useToneCraft();

  // Interactive page states
  const [selectedSeason, setSelectedSeason] = useState<Season>('Autumn');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>(
    'monthly'
  );
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activeProfile = SEASON_PROFILES[selectedSeason];
  const dashboardEntryPath =
    user.gender === 'men'
      ? '/dashboard/men-daily-edit'
      : '/dashboard/women-daily-edit';

  const pricingPlans = [
    {
      name: 'Starter',
      price: '$0',
      period: 'forever',
      description: 'Essential seasonal palette discovery and starter rack.',
      featured: false,
      ctaLabel: 'Start Free',
      features: [
        '4-Season palette explorer & HEX/RGB codes',
        'Up to 15 Virtual Closet garments',
        'Women’s or Men’s Outfit Rack',
        'Basic Self-Analysis draping',
      ],
    },
    {
      name: 'Atelier Pro',
      price: billingCycle === 'monthly' ? '$12' : '$9',
      period: billingCycle === 'monthly' ? '/ month' : '/ mo, billed annually',
      description: 'Full color studio, Virtual Try-On, and capsule planning.',
      featured: true,
      ctaLabel: 'Launch Atelier Pro',
      features: [
        'Unlimited Virtual Closet & Outfit Rack items',
        'Custom garment & photo Virtual Try-On',
        'Live Color Matcher & Smart Shop Scanner',
        'Trip Capsule Planner & Style Analytics',
      ],
    },
    {
      name: 'Stylist Studio',
      price: billingCycle === 'monthly' ? '$29' : '$22',
      period: billingCycle === 'monthly' ? '/ month' : '/ mo, billed annually',
      description: 'Built for personal stylists managing multiple lookbooks.',
      featured: false,
      ctaLabel: 'Explore Studio',
      features: [
        'Everything in Atelier Pro',
        'Side-by-side 12-season comparison boards',
        'Exportable client capsule lookbooks',
        'Priority style guide templates',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#252525] dark:bg-[#18181B] dark:text-[#F5F3EF]">
      {/* 1. Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E5DFD5]/80 bg-[#F8F6F2]/90 backdrop-blur-md dark:border-[#323238] dark:bg-[#18181B]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8570B5] font-serif text-lg font-bold text-white shadow-xs">
              T
            </span>
            <div>
              <span className="font-serif text-xl font-semibold tracking-tight">
                ToneCraft
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#555555] dark:text-[#A1A1AA] md:flex">
            <a
              href="#seasons"
              className="transition hover:text-[#252525] dark:hover:text-white"
            >
              4 Seasons
            </a>
            <a
              href="#how-it-works"
              className="transition hover:text-[#252525] dark:hover:text-white"
            >
              How It Works
            </a>
            <a
              href="#studio"
              className="transition hover:text-[#252525] dark:hover:text-white"
            >
              Virtual Studio
            </a>
            <a
              href="#pricing"
              className="transition hover:text-[#252525] dark:hover:text-white"
            >
              Pricing
            </a>
            <a
              href="#faq"
              className="transition hover:text-[#252525] dark:hover:text-white"
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle color theme"
              className="rounded-xl border border-[#DDD5C8] bg-white p-2 text-[#252525] transition hover:bg-[#EEE9F6] dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
            >
              {darkMode ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link to="/login">
              <Button variant="outline" size="sm">
                Sign In
              </Button>
            </Link>

            <Link to={dashboardEntryPath} className="hidden sm:inline-block">
              <Button variant="primary" size="sm">
                Open Studio
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Editorial Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <Badge variant="violet">
              <Sparkles className="h-3.5 w-3.5" />
              Personal Color & Wardrobe Atelier
            </Badge>

            <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-[54px]">
              Discover Your Colors.{' '}
              <span className="italic text-[#8570B5]">Define Your Style.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#555555] dark:text-[#A1A1AA] sm:text-lg">
              Build a wardrobe that flatters your natural undertone. Analyze
              your seasonal palette, organize Women’s or Men’s outfit racks,
              and preview garments in Virtual Try-On before you dress or shop.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/login">
                <Button variant="primary" size="lg">
                  Start Color Analysis
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to={dashboardEntryPath}>
                <Button variant="outline" size="lg">
                  Preview Demo Studio
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[#E5DFD5] pt-5 dark:border-[#323238]">
              <div>
                <p className="font-serif text-2xl font-semibold">4 Seasons</p>
                <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                  Curated HEX & RGB swatches
                </p>
              </div>
              <div>
                <p className="font-serif text-2xl font-semibold">2 Edits</p>
                <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                  Dedicated Women & Men tracks
                </p>
              </div>
              <div>
                <p className="font-serif text-2xl font-semibold">10+ Tools</p>
                <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
                  Closet, Rack, Try-On & Trips
                </p>
              </div>
            </div>
          </div>

          {/* Right Editorial Showcase */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-[#E5DFD5] bg-[#E9E1D5] shadow-lg dark:border-[#323238] dark:bg-[#252529]">
              <img
                src={STUDIO_IMAGES.heroEditorial}
                alt="ToneCraft seasonal editorial wardrobe"
                className="h-[430px] w-full object-cover sm:h-[490px]"
              />
              {/* Floating Palette Summary Card */}
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-[#E5DFD5] bg-white/95 p-4 shadow-md backdrop-blur-xs dark:border-[#323238] dark:bg-[#252529]/95 sm:left-6 sm:right-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8570B5]">
                      Active Demo Profile · Soft Autumn
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#252525] dark:text-[#F5F3EF]">
                      Warm Undertone · Medium Contrast · 96% Harmony
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {['#F3ECE0', '#B98E62', '#B55B3A', '#6D7A47', '#8570B5'].map(
                      (hex) => (
                        <span
                          key={hex}
                          className="h-6 w-6 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Interactive 4-Season Palette Explorer */}
      <section
        id="seasons"
        className="border-y border-[#E5DFD5] bg-white py-16 dark:border-[#323238] dark:bg-[#222226]"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <Badge variant="beige">Interactive Palette Guide</Badge>
              <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
                Explore the Four Seasonal Harmonies
              </h2>
            </div>

            {/* Season Tabs */}
            <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] p-1.5 dark:border-[#323238] dark:bg-[#18181B]">
              {SEASONS.map((season) => {
                const active = selectedSeason === season;
                return (
                  <button
                    key={season}
                    type="button"
                    onClick={() => setSelectedSeason(season)}
                    className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-[#8570B5] text-white shadow-xs'
                        : 'text-[#555555] hover:text-[#252525] dark:text-[#A1A1AA] dark:hover:text-white'
                    }`}
                  >
                    {season}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Season Details & Swatch Grid */}
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="space-y-4 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl font-semibold">
                  {activeProfile.subSeason}
                </h3>
                <Badge variant="violet">{activeProfile.undertone} Undertone</Badge>
              </div>

              <p className="text-sm leading-relaxed text-[#555555] dark:text-[#A1A1AA]">
                {activeProfile.description}
              </p>

              <div className="space-y-2 border-t border-[#E5DFD5] pt-3 text-xs dark:border-[#323238]">
                <div className="flex justify-between">
                  <span className="text-[#858585]">Contrast Level</span>
                  <span className="font-semibold">{activeProfile.contrast}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#858585]">Best Metals</span>
                  <span className="font-semibold">
                    {activeProfile.metals.slice(0, 2).join(', ')}
                  </span>
                </div>
              </div>

              <ul className="space-y-2 border-t border-[#E5DFD5] pt-3 text-xs text-[#555555] dark:border-[#323238] dark:text-[#A1A1AA]">
                {activeProfile.stylingTips.map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8570B5]" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <div className="space-y-4 lg:col-span-8">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {activeProfile.recommendedColors.map((swatch) => (
                  <ColorSwatch key={swatch.hex} swatch={swatch} compact />
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] px-4 py-3 dark:border-[#323238] dark:bg-[#1E1E22]">
                <span className="text-xs font-medium text-[#666666] dark:text-[#A1A1AA]">
                  Shades to limit near your face in {selectedSeason}:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {activeProfile.avoidColors.map((avoid) => (
                    <span
                      key={avoid.hex}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD5C8] bg-white px-2.5 py-1 text-xs dark:border-[#383840] dark:bg-[#252529]"
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: avoid.hex }}
                      />
                      {avoid.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 3-Step How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="violet">Workflow</Badge>
          <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
            From Undertone Analysis to Daily Outfits
          </h2>
          <p className="mt-2 text-sm text-[#666666] dark:text-[#A1A1AA]">
            Three connected tools turn your color palette into effortless daily
            wardrobe decisions.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} hover className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EEE9F6] text-[#8570B5] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-serif text-2xl font-semibold text-[#C5BCB0] dark:text-[#52525B]">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-serif text-xl font-semibold">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
                  {item.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 5. Virtual Closet & Outfit Previews */}
      <section
        id="studio"
        className="border-y border-[#E5DFD5] bg-white py-16 dark:border-[#323238] dark:bg-[#222226]"
      >
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Virtual Closet Showcase */}
            <Card padding="none" className="overflow-hidden">
              <img
                src={STUDIO_IMAGES.closetShowcase}
                alt="ToneCraft Virtual Closet and Outfit Rack"
                className="h-60 w-full object-cover"
              />
              <div className="space-y-3 p-6">
                <Badge variant="beige">Virtual Closet & Outfit Rack</Badge>
                <h3 className="font-serif text-2xl font-semibold">
                  Every Garment Indexed by Tone & Season
                </h3>
                <p className="text-sm text-[#666666] dark:text-[#A1A1AA]">
                  Upload existing wardrobe photos into My Outfit Rack or My
                  Menswear Rack, mark pieces as Picked for the week, and launch
                  them into Try-On with one click.
                </p>
              </div>
            </Card>

            {/* Virtual Try-On Showcase */}
            <Card padding="none" className="overflow-hidden">
              <img
                src={STUDIO_IMAGES.tryOnWomenModel}
                alt="ToneCraft Virtual Try-On Studio"
                className="h-60 w-full object-cover"
              />
              <div className="space-y-3 p-6">
                <Badge variant="violet">Virtual Try-On Studio</Badge>
                <h3 className="font-serif text-2xl font-semibold">
                  Layer Dresses & Menswear on Your Photo
                </h3>
                <p className="text-sm text-[#666666] dark:text-[#A1A1AA]">
                  Insert your portrait alongside any garment image and fine-tune
                  scale, rotation, opacity, and position with live sliders.
                </p>
              </div>
            </Card>
          </div>

          {/* Curated Outfit Cards Preview */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold">
                Curated High-Harmony Combinations
              </h3>
              <Link
                to="/login"
                className="text-sm font-medium text-[#8570B5] hover:underline"
              >
                Explore all looks →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {INITIAL_OUTFITS.map((outfit) => (
                <Card key={outfit.id} padding="none" hover className="overflow-hidden">
                  <img
                    src={outfit.previewImageUrl}
                    alt={outfit.name}
                    className="h-44 w-full object-cover"
                  />
                  <div className="space-y-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="default">{outfit.occasion}</Badge>
                      <span className="text-xs font-semibold text-[#8570B5]">
                        {outfit.harmonyScore}% Match
                      </span>
                    </div>
                    <h4 className="font-semibold text-[#252525] dark:text-[#F5F3EF]">
                      {outfit.name}
                    </h4>
                    <div className="flex items-center gap-1.5 pt-1">
                      {outfit.paletteHexes.map((hex) => (
                        <span
                          key={hex}
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Pricing Cards */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <Badge variant="violet">Plans</Badge>
          <h2 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
            Simple, Transparent Studio Access
          </h2>

          {/* Monthly / Annual Switch */}
          <div className="mt-5 inline-flex items-center gap-1 rounded-2xl border border-[#DDD5C8] bg-white p-1 dark:border-[#383840] dark:bg-[#252529]">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
                billingCycle === 'monthly'
                  ? 'bg-[#8570B5] text-white'
                  : 'text-[#666666] dark:text-[#A1A1AA]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
                billingCycle === 'annual'
                  ? 'bg-[#8570B5] text-white'
                  : 'text-[#666666] dark:text-[#A1A1AA]'
              }`}
            >
              Annual (Save 25%)
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {pricingPlans.map((plan) => (
            <Card
              key={plan.name}
              className={`flex flex-col justify-between space-y-6 ${
                plan.featured
                  ? 'border-2 border-[#8570B5] ring-4 ring-[#8570B5]/10'
                  : ''
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-2xl font-semibold">
                    {plan.name}
                  </h3>
                  {plan.featured && <Badge variant="violet">Most Popular</Badge>}
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-serif text-4xl font-bold">
                    {plan.price}
                  </span>
                  <span className="text-xs text-[#858585]">{plan.period}</span>
                </div>
                <p className="text-sm text-[#666666] dark:text-[#A1A1AA]">
                  {plan.description}
                </p>

                <ul className="space-y-2.5 border-t border-[#E5DFD5] pt-4 text-sm dark:border-[#323238]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#8570B5]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link to="/register" className="block">
                <Button
                  variant={plan.featured ? 'primary' : 'outline'}
                  fullWidth
                >
                  {plan.ctaLabel}
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </section>

      {/* 7. FAQ Accordion */}
      <section
        id="faq"
        className="border-t border-[#E5DFD5] bg-white py-16 dark:border-[#323238] dark:bg-[#222226]"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="text-center">
            <Badge variant="beige">Questions</Badge>
            <h2 className="mt-2 font-serif text-3xl font-semibold">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.question}
                  className="overflow-hidden rounded-2xl border border-[#E5DFD5] bg-[#F8F6F2] dark:border-[#323238] dark:bg-[#1E1E22]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#8570B5] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#E5DFD5] px-5 py-3.5 text-sm leading-relaxed text-[#666666] dark:border-[#323238] dark:text-[#A1A1AA]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Footer */}
      <footer className="border-t border-[#E5DFD5] bg-[#F8F6F2] py-10 dark:border-[#323238] dark:bg-[#18181B]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
          <div>
            <p className="font-serif text-lg font-semibold">ToneCraft</p>
            <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
              Discover Your Colors. Define Your Style. · Interactive Frontend Demo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#666666] dark:text-[#A1A1AA]">
            <Link to="/login" className="hover:text-[#8570B5]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#8570B5]">
              Create Account
            </Link>
            <Link to="/dashboard/women-daily-edit" className="hover:text-[#8570B5]">
              Women’s Studio
            </Link>
            <Link to="/dashboard/men-daily-edit" className="hover:text-[#8570B5]">
              Men’s Studio
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};