import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { useToneCraft } from '../context/ToneCraftContext';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export const DashboardLayout: React.FC = () => {
  const { toast, dismissToast } = useToneCraft();

  // Local layout controls for desktop sidebar collapse and mobile drawer
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F8F6F2] text-[#252525] dark:bg-[#18181B] dark:text-[#F5F3EF]">
      {/* Left Navigation Rail (Desktop) & Slide-Over Drawer (Mobile) */}
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Right Content Column: Sticky Topbar + Active Nested Route */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobile={() => setMobileOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      {/* Floating Toast Notification Banner from ToneCraftContext */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-[#DDD5C8] bg-white px-4 py-3 text-sm shadow-lg dark:border-[#383840] dark:bg-[#252529]"
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          ) : toast.type === 'info' ? (
            <Info className="h-4 w-4 shrink-0 text-[#8570B5]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          )}

          <span className="flex-1 text-xs font-medium text-[#252525] dark:text-[#F5F3EF]">
            {toast.message}
          </span>

          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 text-[#858585] hover:bg-[#F3EFE8] hover:text-[#252525] dark:hover:bg-[#323238] dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};