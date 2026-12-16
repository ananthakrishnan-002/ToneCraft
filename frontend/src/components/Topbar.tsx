import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useToneCraft } from '../context/ToneCraftContext';
import { Gender } from '../types';
import { Badge } from './ui';

export interface TopbarProps {
  onOpenMobile: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard/women-daily-edit': "Women's Daily Edit",
  '/dashboard/women-occasion-edit': "Women's Dresses & Evening",
  '/dashboard/men-daily-edit': "Men's Daily Edit",
  '/dashboard/men-formal-edit': "Men's Formal & Travel",
  '/dashboard/overview': 'Studio Overview',
  '/dashboard/color-analysis': 'Color Analysis',
  '/dashboard/stylist-scanner': 'Stylist Scanner',
  '/dashboard/self-analysis': 'Self-Analysis Draping',
  '/dashboard/virtual-closet': 'Virtual Closet',
  '/dashboard/outfit-generator': 'Outfit Generator',
  '/dashboard/virtual-try-on': 'Virtual Try-On',
  '/dashboard/live-color-matcher': 'Live Color Matcher',
  '/dashboard/closet-synergy': 'Closet Synergy',
  '/dashboard/smart-shop-scanner': 'Smart Shop Scanner',
  '/dashboard/trip-planner': 'Trip Planner',
  '/dashboard/style-timeline': 'Style Timeline',
  '/dashboard/analytics': 'Wardrobe Analytics',
  '/dashboard/settings': 'Studio Settings',
};

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobile }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, switchGender, darkMode, toggleDarkMode, logoutUser } =
    useToneCraft();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'ToneCraft Studio';

  // Quick-jump search index built dynamically for the active gender
  const searchableTools = useMemo(() => {
    const genderTools =
      user.gender === 'men'
        ? [
            { label: "Men's Daily Edit", path: '/dashboard/men-daily-edit' },
            {
              label: "Men's Formal & Travel",
              path: '/dashboard/men-formal-edit',
            },
          ]
        : [
            {
              label: "Women's Daily Edit",
              path: '/dashboard/women-daily-edit',
            },
            {
              label: "Women's Dresses & Evening",
              path: '/dashboard/women-occasion-edit',
            },
          ];

    return [
      ...genderTools,
      { label: 'Studio Overview', path: '/dashboard/overview' },
      { label: 'Color Analysis', path: '/dashboard/color-analysis' },
      { label: 'Stylist Scanner', path: '/dashboard/stylist-scanner' },
      { label: 'Self-Analysis Draping', path: '/dashboard/self-analysis' },
      { label: 'Virtual Closet', path: '/dashboard/virtual-closet' },
      { label: 'Outfit Generator', path: '/dashboard/outfit-generator' },
      { label: 'Virtual Try-On', path: '/dashboard/virtual-try-on' },
      { label: 'Live Color Matcher', path: '/dashboard/live-color-matcher' },
      { label: 'Closet Synergy', path: '/dashboard/closet-synergy' },
      { label: 'Smart Shop Scanner', path: '/dashboard/smart-shop-scanner' },
      { label: 'Trip Planner', path: '/dashboard/trip-planner' },
      { label: 'Style Timeline', path: '/dashboard/style-timeline' },
      { label: 'Wardrobe Analytics', path: '/dashboard/analytics' },
      { label: 'Studio Settings', path: '/dashboard/settings' },
    ];
  }, [user.gender]);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return searchableTools.slice(0, 6);
    return searchableTools.filter((tool) =>
      tool.label.toLowerCase().includes(q)
    );
  }, [searchQuery, searchableTools]);

  // Switch gender and keep gender-specific edit routes aligned
  const handleGenderChange = (nextGender: Gender) => {
    if (nextGender === user.gender) return;
    switchGender(nextGender);

    if (location.pathname === '/dashboard/women-daily-edit') {
      navigate('/dashboard/men-daily-edit');
    } else if (location.pathname === '/dashboard/women-occasion-edit') {
      navigate('/dashboard/men-formal-edit');
    } else if (location.pathname === '/dashboard/men-daily-edit') {
      navigate('/dashboard/women-daily-edit');
    } else if (location.pathname === '/dashboard/men-formal-edit') {
      navigate('/dashboard/women-occasion-edit');
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5DFD5] bg-[#F8F6F2]/90 backdrop-blur-md dark:border-[#323238] dark:bg-[#18181B]/90">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Mobile Menu Button + Page Title + Season Pill */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            className="rounded-xl border border-[#DDD5C8] bg-white p-2 text-[#252525] hover:bg-[#EEE9F6] dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate font-serif text-lg font-semibold text-[#252525] dark:text-[#F5F3EF] sm:text-xl">
              {pageTitle}
            </h1>
          </div>

          <Badge variant="violet" className="hidden shrink-0 sm:inline-flex">
            <Sparkles className="h-3 w-3" />
            {user.subSeason}
          </Badge>
        </div>

        {/* Right: Quick Search + Gender Switcher + Theme Toggle + User Menu */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Tool Search (Desktop) */}
          <div className="relative hidden md:block">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#858585]" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 150)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to tool..."
                aria-label="Jump to studio tool"
                className="w-44 rounded-xl border border-[#DDD5C8] bg-white py-1.5 pl-8 pr-3 text-xs text-[#252525] placeholder:text-[#999999] focus:w-56 focus:border-[#8570B5] focus:outline-none dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF] lg:w-52"
              />
            </div>

            {searchFocused && (
              <div className="absolute right-0 mt-1.5 w-60 overflow-hidden rounded-2xl border border-[#E5DFD5] bg-white py-1.5 shadow-lg dark:border-[#323238] dark:bg-[#252529]">
                {filteredTools.length === 0 ? (
                  <p className="px-3.5 py-2 text-xs text-[#858585]">
                    No matching tools found.
                  </p>
                ) : (
                  filteredTools.map((tool) => (
                    <button
                      key={tool.path}
                      type="button"
                      onMouseDown={() => {
                        navigate(tool.path);
                        setSearchQuery('');
                        setSearchFocused(false);
                      }}
                      className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-medium text-[#252525] hover:bg-[#EEE9F6]/70 dark:text-[#F5F3EF] dark:hover:bg-[#2E293D]"
                    >
                      <span>{tool.label}</span>
                      <span className="text-[10px] text-[#858585]">Open â†’</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Clickable Women / Men Pill Switcher */}
          {(user.gender as string) !== 'men' && (
<div
            role="group"
            aria-label="Wardrobe track switcher"
            className="inline-flex items-center rounded-xl border border-[#DDD5C8] bg-white p-0.5 dark:border-[#383840] dark:bg-[#252529]"
          >
            <button
              type="button"
              onClick={() => handleGenderChange('women')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                user.gender === 'women'
                  ? 'bg-[#8570B5] text-white'
                  : 'text-[#666666] hover:text-[#252525] dark:text-[#A1A1AA] dark:hover:text-white'
              }`}
            >
              Women
            </button>
            <button
              type="button"
              onClick={() => handleGenderChange('men')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                user.gender === 'men'
                  ? 'bg-[#8570B5] text-white'
                  : 'text-[#666666] hover:text-[#252525] dark:text-[#A1A1AA] dark:hover:text-white'
              }`}
            >
              Men
            </button>
          </div>
)}

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Toggle dark mode"
            title={darkMode ? 'Switch to Warm Ivory Light' : 'Switch to Charcoal Dark'}
            className="rounded-xl border border-[#DDD5C8] bg-white p-2 text-[#252525] transition hover:bg-[#EEE9F6] dark:border-[#383840] dark:bg-[#252529] dark:text-[#F5F3EF]"
          >
            {darkMode ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* User Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-xl border border-[#DDD5C8] bg-white py-1 pl-1.5 pr-2.5 text-left transition hover:border-[#8570B5] dark:border-[#383840] dark:bg-[#252529]"
            >
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-7 w-7 rounded-lg object-cover"
              />
              <span className="hidden max-w-[110px] truncate text-xs font-semibold text-[#252525] dark:text-[#F5F3EF] sm:inline">
                {user.name}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#858585]" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 z-20 mt-1.5 w-52 overflow-hidden rounded-2xl border border-[#E5DFD5] bg-white py-1.5 shadow-lg dark:border-[#323238] dark:bg-[#252529]">
                  <div className="border-b border-[#E5DFD5] px-3.5 py-2.5 dark:border-[#323238]">
                    <p className="truncate text-xs font-semibold text-[#252525] dark:text-[#F5F3EF]">
                      {user.name}
                    </p>
                    <p className="truncate text-[11px] text-[#858585]">
                      {user.subSeason} Â· {user.undertone}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/dashboard/settings');
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#252525] hover:bg-[#F3EFE8] dark:text-[#F5F3EF] dark:hover:bg-[#323238]"
                  >
                    <Settings className="h-3.5 w-3.5 text-[#8570B5]" />
                    Studio Settings
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logoutUser();
                      navigate('/login');
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
