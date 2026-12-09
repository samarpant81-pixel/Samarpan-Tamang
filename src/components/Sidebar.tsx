import React, { useState } from 'react';
import {
  BookOpen,
  Calculator,
  CheckSquare,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import type { ActiveView } from '../types';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  totalCompleted: number;
}

const NAV_ITEMS: Array<{
  id: ActiveView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'homework', label: 'Homework Solver', icon: Calculator },
  { id: 'notes', label: 'Notes Generator', icon: BookOpen },
  { id: 'quiz', label: 'Quiz Generator', icon: CheckSquare },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  theme,
  onToggleTheme,
  totalCompleted,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const handleNavClick = (view: ActiveView) => {
    onSelectView(view);
    setMobileOpen(false);
  };

  const renderSidebarInner = () => (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-6 text-slate-900 dark:bg-[#0B1224] dark:text-slate-100">
      <div className="space-y-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex w-full items-center gap-3 rounded-xl px-2 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F1E46] text-white dark:bg-violet-600">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-[#0F1E46] whitespace-nowrap dark:text-white">
            STUDYBUDDY AI
          </span>
        </button>

        {/* Navigation Links */}
        <nav aria-label="Primary Navigation" className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                  isActive
                    ? 'bg-[#0F1E46] text-white dark:bg-violet-600 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F1E46] dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls & Student Profile */}
      <div className="space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span className="flex items-center gap-2.5 whitespace-nowrap">
            {theme === 'light' ? (
              <Moon className="h-4 w-4 text-violet-600" />
            ) : (
              <Sun className="h-4 w-4 text-amber-400" />
            )}
            <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {theme === 'light' ? 'Off' : 'On'}
          </span>
        </button>

        <div className="flex items-center gap-3 rounded-xl px-2 py-1.5">
          {!avatarError ? (
            <img
              src="/src/assets/images/student_profile_avatar_1796803868325.jpg"
              alt="Student profile portrait"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-10 w-10 shrink-0 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 font-display text-sm font-semibold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              SB
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              Student Workspace
            </p>
            <p className="truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {totalCompleted} {totalCompleted === 1 ? 'session' : 'sessions'} logged
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Compact Header (<= 56px, well within 15% mobile sticky cap) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm lg:hidden dark:border-slate-800 dark:bg-[#0B1224]/95">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 rounded-lg"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F1E46] text-white dark:bg-violet-600">
            <GraduationCap className="h-4 w-4" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-[#0F1E46] whitespace-nowrap dark:text-white">
            STUDYBUDDY AI
          </span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F1E46] text-white transition-colors hover:bg-[#172C66] dark:bg-violet-600 dark:hover:bg-violet-500"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1224]">
            <div className="flex items-center justify-end px-4 pt-3">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderSidebarInner()}</div>
          </aside>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 dark:lg:border-slate-800">
        {renderSidebarInner()}
      </aside>
    </>
  );
};
