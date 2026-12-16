import React from 'react';
import {
  BarChart3,
  Briefcase,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Layers,
  LayoutDashboard,
  LogOut,
  Palette,
  ScanLine,
  Settings,
  Shirt,
  ShoppingBag,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useToneCraft } from '../context/ToneCraftContext';

export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const navigate = useNavigate();
  const { user, logoutUser } = useToneCraft();
  const isMen = user.gender === 'men';

  // Dynamically swap the 2 gender-specific suggestion pages based on user.gender
  const genderEditItems: NavItem[] = isMen
    ? [
        {
          label: "Men's Daily Edit",
          to: '/dashboard/men-daily-edit',
          icon: Shirt,
        },
        {
          label: "Men's Formal & Travel",
          to: '/dashboard/men-formal-edit',
          icon: Briefcase,
        },
      ]
    : [
        {
          label: "Women's Daily Edit",
          to: '/dashboard/women-daily-edit',
          icon: Sparkles,
        },
        {
          label: "Women's Dresses & Evening",
          to: '/dashboard/women-occasion-edit',
          icon: Layers,
        },
      ];

  const navSections: NavSection[] = [
    {
      title: isMen ? 'Menswear Edits' : 'Womenswear Edits',
      items: genderEditItems,
    },
    {
      title: 'Color Studio',
      items: [
        {
          label: 'Overview',
          to: '/dashboard/overview',
          icon: LayoutDashboard,
        },
        {
          label: 'Color Analysis',
          to: '/dashboard/color-analysis',
          icon: Palette,
        },
        {
          label: 'Stylist Scanner',
          to: '/dashboard/stylist-scanner',
          icon: ScanLine,
        },
        {
          label: 'Self-Analysis',
          to: '/dashboard/self-analysis',
          icon: Sliders,
        },
      ],
    },
    {
      title: 'Wardrobe & Try-On',
      items: [
        {
          label: 'Virtual Closet',
          to: '/dashboard/virtual-closet',
          icon: Shirt,
        },
        {
          label: 'Outfit Generator',
          to: '/dashboard/outfit-generator',
          icon: Sparkles,
        },
        {
          label: 'Virtual Try-On',
          to: '/dashboard/virtual-try-on',
          icon: Layers,
        },
        {
          label: 'Live Color Matcher',
          to: '/dashboard/live-color-matcher',
          icon: Camera,
        },
        {
          label: 'Closet Synergy',
          to: '/dashboard/closet-synergy',
          icon: Compass,
        },
        {
          label: 'Smart Shop Scanner',
          to: '/dashboard/smart-shop-scanner',
          icon: ShoppingBag,
        },
      ],
    },
    {
      title: 'Plan & Insights',
      items: [
        {
          label: 'Trip Planner',
          to: '/dashboard/trip-planner',
          icon: Briefcase,
        },
        {
          label: 'Style Timeline',
          to: '/dashboard/style-timeline',
          icon: Clock,
        },
        {
          label: 'Analytics',
          to: '/dashboard/analytics',
          icon: BarChart3,
        },
        {
          label: 'Settings',
          to: '/dashboard/settings',
          icon: Settings,
        },
      ],
    },
  ];

  const handleSignOut = () => {
    logoutUser();
    onCloseMobile();
    navigate('/login');
  };

  // Shared navigation body used inside both desktop sidebar and mobile drawer
  const renderNavContent = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col justify-between">
        {/* Top Brand Header */}
        <div>
          <div className="flex h-16 items-center justify-between border-b border-[#E5DFD5] px-4 dark:border-[#323238]">
            <Link
              to="/"
              onClick={onCloseMobile}
              className="flex items-center gap-2.5 overflow-hidden"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#8570B5] font-serif text-lg font-bold text-white shadow-xs">
                T
              </span>
              {!isCompact && (
                <div className="truncate">
                  <p className="font-serif text-lg font-semibold leading-none text-[#252525] dark:text-[#F5F3EF]">
                    ToneCraft
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-widest text-[#858585]">
                    {isMen ? 'Men Atelier' : 'Women Atelier'}
                  </p>
                </div>
              )}
            </Link>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#858585] hover:bg-[#F3EFE8] hover:text-[#252525] dark:hover:bg-[#323238] dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden rounded-lg p-1.5 text-[#858585] hover:bg-[#F3EFE8] hover:text-[#252525] dark:hover:bg-[#323238] dark:hover:text-white lg:inline-flex"
              >
                {collapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Scrollable Route Sections */}
          <nav className="max-h-[calc(100vh-8.5rem)] space-y-5 overflow-y-auto px-3 py-4">
            {navSections.map((section) => (
              <div key={section.title} className="space-y-1">
                {!isCompact && (
                  <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#858585] dark:text-[#A1A1AA]">
                    {section.title}
                  </p>
                )}

                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onCloseMobile}
                      title={isCompact ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                          isCompact ? 'justify-center' : ''
                        } ${
                          isActive
                            ? 'bg-[#EEE9F6] text-[#5F4B8B] dark:bg-[#2E293D] dark:text-[#C5B6E8]'
                            : 'text-[#555555] hover:bg-[#F3EFE8] hover:text-[#252525] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A30] dark:hover:text-white'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!isCompact && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom User & Sign-Out Footer */}
        <div className="border-t border-[#E5DFD5] p-3 dark:border-[#323238]">
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out"
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[#666666] transition hover:bg-rose-50 hover:text-rose-600 dark:text-[#A1A1AA] dark:hover:bg-rose-950/40 dark:hover:text-rose-400 ${
              isCompact ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed/Sticky Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#E5DFD5] bg-white transition-all duration-200 dark:border-[#323238] dark:bg-[#222226] lg:block ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          {/* Drawer Panel */}
          <div className="relative z-10 w-72 max-w-[82vw] border-r border-[#E5DFD5] bg-white shadow-xl dark:border-[#323238] dark:bg-[#222226]">
            {renderNavContent(true)}
          </div>
        </div>
      )}
    </>
  );
};