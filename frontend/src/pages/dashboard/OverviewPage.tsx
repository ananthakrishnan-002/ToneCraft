import React from 'react';
import {
  ArrowRight,
  Briefcase,
  Camera,
  Clock,
  Layers,
  Palette,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ColorSwatch } from '../../components/ColorSwatch';
import { Badge, Button, Card } from '../../components/ui';
import { useToneCraft } from '../../context/ToneCraftContext';
import { SEASON_PROFILES } from '../../data/demoData';

export const OverviewPage: React.FC = () => {
  const { user, closetItems, activeRack, outfits, trips, timeline } =
    useToneCraft();

  const isMen = user.gender === 'men';
  const seasonProfile = SEASON_PROFILES[user.season];
  const pickedRackCount = activeRack.filter((item) => item.picked).length;
  const savedOutfitsCount = outfits.filter((outfit) => outfit.saved).length;

  const dailyEditPath = isMen
    ? '/dashboard/men-daily-edit'
    : '/dashboard/women-daily-edit';

  const secondEditPath = isMen
    ? '/dashboard/men-formal-edit'
    : '/dashboard/women-occasion-edit';

  // Filter recommended looks so men only see menswear or unisex combinations
  const visibleOutfits = outfits
    .filter((outfit) => (isMen ? outfit.gender !== 'women' : true))
    .slice(0, 3);

  const kpiCards = [
    {
      label: 'Virtual Closet',
      value: `${closetItems.length} Pieces`,
      subtext: `${user.season}-aligned wardrobe`,
      icon: Shirt,
      to: '/dashboard/virtual-closet',
    },
    {
      label: isMen ? 'My Menswear Rack' : 'My Outfit Rack',
      value: `${pickedRackCount} Picked`,
      subtext: `${activeRack.length} staged on rack`,
      icon: Sparkles,
      to: '/dashboard/virtual-closet',
    },
    {
      label: 'Saved Outfits',
      value: `${savedOutfitsCount} Looks`,
      subtext: '95% avg harmony score',
      icon: Layers,
      to: '/dashboard/outfit-generator',
    },
    {
      label: 'Capsule Trips',
      value: `${trips.length} Planned`,
      subtext: 'Mix-and-match packing lists',
      icon: Briefcase,
      to: '/dashboard/trip-planner',
    },
  ];

  const quickActions = [
    {
      title: isMen ? "Men's Daily Edit" : "Women's Daily Edit",
      description: 'Curated looks matched to your seasonal undertone',
      icon: Sparkles,
      to: dailyEditPath,
    },
    {
      title: isMen ? "Men's Formal & Travel" : "Women's Dresses & Evening",
      description: 'Occasion silhouettes & capsule essentials',
      icon: Briefcase,
      to: secondEditPath,
    },
    {
      title: 'Virtual Try-On',
      description: 'Overlay garments onto your personal photo',
      icon: Layers,
      to: '/dashboard/virtual-try-on',
    },
    {
      title: 'Live Color Matcher',
      description: 'Check any fabric swatch against your palette',
      icon: Camera,
      to: '/dashboard/live-color-matcher',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Editorial Welcome Card */}
      <Card className="overflow-hidden bg-gradient-to-br from-white via-[#F8F6F2] to-[#EEE9F6]/60 dark:from-[#252529] dark:via-[#222226] dark:to-[#2E293D]/40">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="h-16 w-16 shrink-0 rounded-2xl border-2 border-[#8570B5]/40 object-cover sm:h-20 sm:w-20"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="violet">{user.subSeason}</Badge>
                <Badge variant="beige">{user.undertone} Undertone</Badge>
                <Badge variant="outline">
                  {seasonProfile.contrast} Contrast
                </Badge>
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[#252525] dark:text-[#F5F3EF] sm:text-3xl">
                Welcome back, {user.name}
              </h2>
              <p className="max-w-2xl text-sm text-[#666666] dark:text-[#A1A1AA]">
                {seasonProfile.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link to="/dashboard/color-analysis">
              <Button variant="outline" size="md">
                <Palette className="h-4 w-4 text-[#8570B5]" />
                Re-Scan Palette
              </Button>
            </Link>
            <Link to={dailyEditPath}>
              <Button variant="primary" size="md">
                Explore {isMen ? "Men's" : "Women's"} Edit
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* 2. 4 Live KPI Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} to={kpi.to} className="block">
              <Card hover className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#858585] dark:text-[#A1A1AA]">
                    {kpi.label}
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#252525] dark:text-[#F5F3EF]">
                    {kpi.value}
                  </p>
                  <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                    {kpi.subtext}
                  </p>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEE9F6] text-[#8570B5] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
                  <Icon className="h-5 w-5" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* 3. Active Seasonal Swatches */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl font-semibold">
              Your {user.subSeason} Signature Swatches
            </h3>
            <p className="text-xs text-[#858585] dark:text-[#A1A1AA]">
              Click any copy icon to grab a HEX code for shopping or outfit
              planning.
            </p>
          </div>
          <Link
            to="/dashboard/self-analysis"
            className="text-xs font-semibold text-[#8570B5] hover:underline"
          >
            Test fabric draping →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {seasonProfile.recommendedColors.map((swatch) => (
            <ColorSwatch key={swatch.hex} swatch={swatch} compact />
          ))}
        </div>
      </Card>

      {/* 4. Quick Links & Recent Style Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quick Links */}
        <div className="space-y-4 lg:col-span-7">
          <h3 className="font-serif text-xl font-semibold">
            Quick Studio Shortcuts
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link key={action.title} to={action.to} className="block">
                  <Card hover className="h-full space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEE9F6] text-[#8570B5] dark:bg-[#2E293D] dark:text-[#C5B6E8]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <ArrowRight className="h-4 w-4 text-[#858585]" />
                    </div>
                    <h4 className="text-sm font-semibold text-[#252525] dark:text-[#F5F3EF]">
                      {action.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-[#666666] dark:text-[#A1A1AA]">
                      {action.description}
                    </p>
                  </Card>
                </Link>
              );
            })}
          </div>

          {/* Curated Outfit Preview Row */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-serif text-lg font-semibold">
                High-Harmony Outfits
              </h4>
              <Link
                to="/dashboard/outfit-generator"
                className="text-xs font-semibold text-[#8570B5] hover:underline"
              >
                Open Outfit Generator →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {visibleOutfits.map((outfit) => (
                <div
                  key={outfit.id}
                  className="overflow-hidden rounded-xl border border-[#E5DFD5] bg-[#F8F6F2] dark:border-[#323238] dark:bg-[#1E1E22]"
                >
                  <img
                    src={outfit.previewImageUrl}
                    alt={outfit.name}
                    className="h-28 w-full object-cover"
                  />
                  <div className="space-y-1.5 p-2.5">
                    <p className="truncate text-xs font-semibold">
                      {outfit.name}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#858585]">
                        {outfit.occasion}
                      </span>
                      <span className="text-[11px] font-semibold text-[#8570B5]">
                        {outfit.harmonyScore}%
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Recent Activity List */}
        <Card className="flex flex-col justify-between space-y-4 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#8570B5]" />
                <h3 className="font-serif text-xl font-semibold">
                  Recent Activity
                </h3>
              </div>
              <Link
                to="/dashboard/style-timeline"
                className="text-xs font-semibold text-[#8570B5] hover:underline"
              >
                View all →
              </Link>
            </div>

            <div className="space-y-3">
              {timeline.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start gap-3 rounded-xl border border-[#E5DFD5] bg-[#F8F6F2]/70 p-3 dark:border-[#323238] dark:bg-[#1E1E22]"
                >
                  <span
                    className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: entry.accentHex || '#8570B5' }}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-[#252525] dark:text-[#F5F3EF]">
                        {entry.title}
                      </p>
                      {entry.badge && (
                        <Badge variant="violet">{entry.badge}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-[#666666] dark:text-[#A1A1AA]">
                      {entry.description}
                    </p>
                    <p className="text-[10px] text-[#858585]">{entry.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};