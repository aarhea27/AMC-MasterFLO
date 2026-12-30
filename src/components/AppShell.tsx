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
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  unverifiedEmail?: string | null;
  onResendVerification?: () => Promise<void>;
  onCheckVerification?: () => Promise<boolean>;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: RouteId; label: string; mobileLabel: string; icon: string }> = [
  { id: 'home', label: 'Dashboard', mobileLabel: 'Home', icon: 'home' },
  { id: 'books', label: 'Core Handbooks', mobileLabel: 'Books', icon: 'library_books' },
  { id: 'practice', label: 'Practice & Recalls', mobileLabel: 'Practice', icon: 'grid_view' },
  { id: 'qbank', label: 'QBank', mobileLabel: 'QBank', icon: 'quiz' },
  { id: 'flashcards', label: `Flashcards (${FLASHCARDS.length})`, mobileLabel: 'Cards', icon: 'style' },
  { id: 'amc2', label: `AMC 2 (${OSCE_STATIONS.length})`, mobileLabel: 'AMC 2', icon: 'medical_services' },
  { id: 'vault', label: 'Revision Vault', mobileLabel: 'Vault', icon: 'inventory_2' },
  { id: 'timetable', label: 'Smart Timetable', mobileLabel: 'Plan', icon: 'calendar_month' },
  { id: 'tutor', label: 'AI Tutor', mobileLabel: 'Tutor', icon: 'psychology' },
  { id: 'profile', label: 'Profile', mobileLabel: 'Profile', icon: 'verified_user' },
];

export function AppShell({
  activeRoute,
  onNavigate,
  xp,
  streak,
  email,
  theme,
  onToggleTheme,
  unverifiedEmail = null,
  onResendVerification,
  onCheckVerification,
  children,
}: AppShellProps) {
  const isOnline = useOnlineStatus();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);

  const handleNav = (id: RouteId) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  const handleBannerResend = async () => {
    if (!onResendVerification || verifyBusy) return;
    setVerifyBusy(true);
    setVerifyMsg(null);
    try {
      await onResendVerification();
      setVerifyMsg('Confirmation link resent — check Inbox & Spam/Junk.');
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : 'Unable to resend right now.');
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleBannerCheck = async () => {
    if (!onCheckVerification || verifyBusy) return;
    setVerifyBusy(true);
    setVerifyMsg(null);
    try {
      const ok = await onCheckVerification();
      if (!ok) {
        setVerifyMsg('Not verified yet — click the link in your email (check Spam/Junk).');
      }
    } catch {
      setVerifyMsg('Could not check status right now.');
    } finally {
      setVerifyBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-surface font-body">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded focus:bg-light-primary focus:text-light-on-primary focus:font-label focus:text-label-sm focus:shadow-md"
      >
        Skip to main content
      </a>
      {!isOnline && (
        <div
          role="status"
          className="bg-streak-container text-on-streak-container px-gutter-md py-1.5 text-center font-label text-label-sm border-b border-light-outline-variant"
        >
          Offline mode active — cached QBank, Library &amp; transcripts remain available.
        </div>
      )}

      {unverifiedEmail && (
        <div
          role="status"
          className="bg-light-secondary-container text-light-on-secondary-container px-gutter-md py-2 border-b border-light-outline-variant flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center font-body text-body-sm"
        >
          <span>
            Studying locally (<strong>{unverifiedEmail}</strong> not verified yet). Check Spam/Junk to enable cloud sync.
          </span>
          <div className="inline-flex items-center gap-2">
            {onResendVerification && (
              <button
                type="button"
                disabled={verifyBusy}
                onClick={() => void handleBannerResend()}
                className="font-label text-label-sm text-light-primary underline underline-offset-2 disabled:opacity-60"
              >
                Resend Email
              </button>
            )}
            {onCheckVerification && (
              <button
                type="button"
                disabled={verifyBusy}
                onClick={() => void handleBannerCheck()}
                className="px-2.5 py-0.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-60"
              >
                I&apos;ve Verified
              </button>
            )}
          </div>
          {verifyMsg && <span className="w-full text-[0.75rem] font-medium">{verifyMsg}</span>}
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
              <svg
                viewBox="0 0 28 28"
                fill="none"
                className="w-6 h-6 text-light-primary shrink-0"
                aria-hidden="true"
              >
                <rect
                  x="1.25"
                  y="1.25"
                  width="25.5"
                  height="25.5"
                  rx="6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M9.5 7.2H8.6a.9.9 0 0 0-.9.9v2.2a3.8 3.8 0 0 0 7.6 0V8.1a.9.9 0 0 0-.9-.9h-.9"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M11.5 14.1v2.8a3.65 3.65 0 0 0 7.3 0v-2.1"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx="18.8"
                  cy="12.6"
                  r="2.2"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle cx="18.8" cy="12.6" r="0.65" fill="currentColor" />
              </svg>
              <span className="font-display text-title-md sm:text-title-lg text-light-primary font-semibold tracking-tight">
                AMC MasterFLO
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              id="header-xp-pill"
              className="hidden sm:inline font-body text-body-sm font-medium text-light-on-surface-variant tabular-nums shrink-0"
              role="status"
            >
              {xp} XP
            </span>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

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

        {/* Mobile Scrollable App Tab Strip — crisp touch targets, zero collision with bottom badge */}
        <nav
          className="md:hidden flex items-center gap-1.5 px-3 pb-2 overflow-x-auto no-scrollbar"
          aria-label="Mobile navigation"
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
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-label text-[0.72rem] whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-light-primary text-light-on-primary shadow-xs'
                    : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant/80'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[15px] ${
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
            <div className="flex items-center justify-between gap-2 px-2 pb-1">
              <p className="font-body text-body-sm text-light-on-surface-variant truncate tabular-nums">
                {email} · {xp} XP
              </p>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {theme === 'dark' ? 'light_mode' : 'dark_mode'}
                </span>
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>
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
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-gutter-md sm:px-gutter-lg md:px-gutter-xl py-gutter-lg md:py-gutter-xl pb-28 md:pb-gutter-xl min-w-0 focus:outline-none"
        >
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
