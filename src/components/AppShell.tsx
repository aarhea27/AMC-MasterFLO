import { type ReactNode, useState } from 'react';
import { FLASHCARDS } from '../data/flashcards';
import { OSCE_STATIONS } from '../data/osceStations';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import type { RouteId } from '../types';

interface AppShellProps {
  activeRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  xp: number;
  streak: number;
  email: string;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: RouteId; label: string; mobileLabel: string; icon: string }> = [
  { id: 'home', label: 'Home', mobileLabel: 'Home', icon: 'home' },
  { id: 'practice', label: 'Practice & Mocks', mobileLabel: 'Practice', icon: 'grid_view' },
  { id: 'qbank', label: 'QBank', mobileLabel: 'QBank', icon: 'quiz' },
  { id: 'flashcards', label: `Flashcards (${FLASHCARDS.length})`, mobileLabel: 'Cards', icon: 'style' },
  { id: 'books', label: 'Books & Library', mobileLabel: 'Library', icon: 'library_books' },
  { id: 'amc2', label: `AMC 2 (${OSCE_STATIONS.length})`, mobileLabel: 'AMC 2', icon: 'medical_services' },
  { id: 'tutor', label: 'AI Tutor', mobileLabel: 'Tutor', icon: 'psychology' },
  { id: 'profile', label: 'Profile', mobileLabel: 'Profile', icon: 'verified_user' },
];

export function AppShell({
  activeRoute,
  onNavigate,
  xp,
  streak,
  email,
  children,
}: AppShellProps) {
  const isOnline = useOnlineStatus();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (id: RouteId) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-surface font-body">
      {!isOnline && (
        <div
          role="status"
          className="bg-streak-container text-on-streak-container px-gutter-md py-1.5 text-center font-label text-label-sm border-b border-light-outline-variant"
        >
          Offline mode active — cached QBank, Library &amp; transcripts remain available.
        </div>
      )}

      {/* Sticky Top Bar + Mobile Top Navigation Strip (keeps bottom edge clear of Netlify badge) */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="h-14 px-gutter-md md:px-gutter-lg flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant text-light-on-surface shrink-0"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="flex items-center gap-2 text-left whitespace-nowrap shrink-0"
            >
              <span
                className="material-symbols-outlined text-headline-sm text-light-primary"
                aria-hidden="true"
              >
                clinical_notes
              </span>
              <span className="font-title text-title-md sm:text-title-lg text-light-primary font-semibold">
                AMC MasterFLO
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              id="header-xp-pill"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-mono text-mono-sm tabular-nums shrink-0"
              role="status"
            >
              <span>{xp} XP</span>
            </span>

            <button
              type="button"
              onClick={() => handleNav('home')}
              id="header-streak-pill"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-streak-container text-on-streak-container font-label text-label-sm shrink-0 whitespace-nowrap"
              title="Daily study streak"
            >
              <span
                className="material-symbols-outlined material-symbols-filled text-title-sm text-streak"
                aria-hidden="true"
              >
                local_fire_department
              </span>
              <span className="tabular-nums">{streak}d Streak</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('profile')}
              className="hidden md:inline font-body text-body-sm text-light-on-surface-variant hover:text-light-primary hover:underline whitespace-nowrap shrink-0"
            >
              {email}
            </button>
          </div>
        </div>

        {/* Mobile Scrollable Top Navigation Strip — zero bottom-bar collision with Netlify badge */}
        <nav
          className="md:hidden flex items-center gap-1 px-gutter-md pb-2 overflow-x-auto"
          aria-label="Mobile navigation"
          style={{ scrollbarWidth: 'none' }}
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeRoute === item.id ||
              (activeRoute === 'details' && item.id === 'home');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[16px] ${
                    isActive ? 'material-symbols-filled' : ''
                  }`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span>{item.mobileLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Mobile Slide-Down Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm flex flex-col gap-1 shadow-md">
            <p className="px-2 pb-1 font-body text-body-sm text-light-on-surface-variant truncate">
              {email} · {xp} XP
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map((item) => {
                const isActive = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded font-label text-label-sm text-left ${
                      isActive
                        ? 'bg-light-secondary-container text-light-on-secondary-container'
                        : 'bg-light-surface-container-low text-light-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Shell Body: Left Rail + Main Content */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Desktop Navigation Rail */}
        <aside
          className="hidden md:flex md:flex-col w-60 shrink-0 bg-light-surface-container-lowest border-r border-light-outline-variant p-gutter-md gap-gutter-xs"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeRoute === item.id ||
              (activeRoute === 'details' && item.id === 'home');
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNav(item.id)}
                className={`flex items-center gap-gutter-md px-gutter-md py-3 rounded font-label text-label-lg text-left transition-colors duration-state-change whitespace-nowrap ${
                  isActive
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-lg ${
                    isActive ? 'material-symbols-filled' : ''
                  }`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace — generous bottom padding clears Netlify floating badge cleanly */}
        <main className="flex-1 px-gutter-md sm:px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl pb-28 md:pb-gutter-xl min-w-0">
          <div className="max-w-5xl mx-auto flex flex-col gap-gutter-lg min-w-0">
            {children}

            {/* Mandatory Clinical Disclaimer */}
            <footer className="pt-gutter-md border-t border-light-outline-variant">
              <p className="font-body text-body-sm italic text-light-on-surface-variant text-center text-pretty">
                For exam preparation only. Not medical advice. Always follow current
                Australian guidelines and your supervising clinicians.
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
