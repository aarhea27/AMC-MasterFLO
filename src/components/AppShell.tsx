import type { ReactNode } from 'react';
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
  { id: 'practice', label: 'Practice & Mocks', mobileLabel: 'Practice', icon: 'dashboard' },
  { id: 'qbank', label: 'QBank', mobileLabel: 'QBank', icon: 'quiz' },
  { id: 'flashcards', label: 'Flashcards', mobileLabel: 'Cards', icon: 'style' },
  { id: 'books', label: 'Books & Library', mobileLabel: 'Library', icon: 'library_books' },
  { id: 'amc2', label: 'AMC 2', mobileLabel: 'AMC 2', icon: 'medical_services' },
  { id: 'tutor', label: 'AI Tutor', mobileLabel: 'Tutor', icon: 'psychology' },
  { id: 'profile', label: 'Profile', mobileLabel: 'Profile', icon: 'verified_user' },
];

const MOBILE_NAV_ITEMS = NAV_ITEMS.filter((item) => item.id !== 'books');

export function AppShell({
  activeRoute,
  onNavigate,
  xp,
  streak,
  email,
  children,
}: AppShellProps) {
  const effectiveStreak = streak;
  const isOnline = useOnlineStatus();

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-surface font-body">
      {!isOnline && (
        <div
          role="status"
          className="bg-streak-container text-on-streak-container px-gutter-lg py-1.5 text-center font-label text-label-sm border-b border-light-outline-variant"
        >
          Offline mode active — cached QBank, Reference Library &amp; transcripts remain available. Changes will sync when reconnected.
        </div>
      )}
      {/* Top Application Bar */}
      <header className="sticky top-0 z-20 h-14 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg flex items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-gutter-sm text-left whitespace-nowrap shrink-0"
        >
          <span
            className="material-symbols-outlined text-headline-md text-light-primary"
            aria-hidden="true"
          >
            clinical_notes
          </span>
          <span className="font-title text-title-lg text-light-primary">
            AMC MasterFLO
          </span>
        </button>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <span
            id="header-xp-pill"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-mono text-mono-sm tabular-nums shrink-0"
            role="status"
          >
            <span>{xp} XP</span>
          </span>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            id="header-streak-pill"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-streak-container text-on-streak-container font-label text-label-sm shrink-0 hover:opacity-90 transition-opacity duration-state-change whitespace-nowrap"
            title="Daily study streak"
          >
            <span
              className="material-symbols-outlined material-symbols-filled text-title-md text-streak"
              aria-hidden="true"
            >
              local_fire_department
            </span>
            <span className="tabular-nums">{effectiveStreak}d Streak</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="hidden md:inline font-body text-body-sm text-light-on-surface-variant hover:text-light-primary hover:underline whitespace-nowrap shrink-0"
          >
            {email}
          </button>
        </div>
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
                onClick={() => onNavigate(item.id)}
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

        {/* Main Workspace */}
        <main className="flex-1 px-gutter-lg md:px-gutter-xl py-gutter-xl pb-24 md:pb-gutter-xl">
          <div className="max-w-5xl mx-auto flex flex-col gap-gutter-xl">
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

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-light-surface-container-lowest border-t border-light-outline-variant grid grid-cols-7"
        aria-label="Mobile navigation"
      >
        {MOBILE_NAV_ITEMS.map((item) => {
          const isActive =
            activeRoute === item.id ||
            (activeRoute === 'details' && item.id === 'home') ||
            (activeRoute === 'books' && item.id === 'practice');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center py-2 gap-0.5 font-label text-label-sm transition-colors duration-state-change ${
                isActive ? 'text-light-secondary' : 'text-light-on-surface-variant'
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
              <span className="truncate max-w-full px-0.5">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
