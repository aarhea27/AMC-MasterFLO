import { type FormEvent, useEffect, useRef, useState } from 'react';
import amcOsceClinicalDeskImg from '../assets/images/amc_osce_clinical_desk_1798639656481.jpg';
import heroDoctorsTealImg from '../assets/images/hero_doctors_teal_1798639320961.jpg';
import studyHeroImg from '../assets/images/login_study_hero_1798540465939.jpg';
import { OSCE_STATIONS } from '../data/osceStations';
import {
  formatAuthError,
  sendResetPasswordEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase';
import {
  PublicCurriculumView,
  PublicHandbooksView,
  PublicOsceView,
} from './PublicPortalSections';

type AuthMode = 'login' | 'signup' | 'reset';
type PublicPage = 'home' | 'curriculum' | 'osce' | 'handbooks';

interface SignInViewProps {
  initialEmail?: string;
  unverifiedEmail?: string | null;
  verificationError?: string | null;
  onResendVerification?: () => Promise<boolean | void>;
  onCheckVerification?: () => Promise<boolean>;
  onContinueLocalStudy?: () => void;
  onSignOutUnverified?: () => Promise<void> | void;
  onVerificationMailError?: (message: string | null) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

const HIGHLIGHTS = [
  {
    stat: '6,000+',
    label: 'Practice MCQ Bank',
    detail: '11 subjects · 9 exam question formats',
  },
  {
    stat: '5,200',
    label: 'High-Yield Revision Questions',
    detail: 'Tagged by sitting month & repeat themes',
  },
  {
    stat: String(OSCE_STATIONS.length),
    label: 'AI-Simulated OSCE Stations',
    detail: 'Australian checklists & simulated patients',
  },
  {
    stat: '500',
    label: 'Revision Flashcards',
    detail: 'RACGP Red, White & Silver Book mapped',
  },
];

const REFERENCE_LIST = [
  'eTG Complete',
  'Australian Medicines Handbook',
  'RACGP Red Book 10th Edn',
  'RACGP White Book 5th Edn',
  'RACGP Silver Book 5th Edn',
  "John Murtagh's GP 9th Edn",
  'AMC Blue Book (2009)',
  'RCH Melbourne CPGs',
];

const PATHWAYS = [
  {
    kicker: 'Part 1 · Written Exam',
    title: 'AMC CAT MCQ – Part 1',
    summary: 'Build clinical knowledge and practise question-based reasoning.',
    bullets: [
      'Topic-wise MCQs',
      'Timed mock exams',
      'Detailed explanations',
      'Performance analysis',
    ],
    cta: 'Explore MCQ Preparation',
    target: 'curriculum' as const,
  },
  {
    kicker: 'Part 2 · Clinical Exam',
    title: 'AMC Clinical – Part 2',
    summary: 'Develop clinical reasoning, communication and examination skills.',
    bullets: [
      'OSCE practice rooms',
      'Clinical scenarios',
      'Simulated consultations',
      'Assessment checklists',
    ],
    cta: 'Explore Clinical Preparation',
    target: 'osce' as const,
  },
];

const OVERVIEW_METRICS = [
  { value: '120', label: 'Questions attempted' },
  { value: '78%', label: 'Accuracy' },
  { value: '8 days', label: 'Study streak' },
  { value: '24', label: 'Saved questions' },
];

const EXPLORE_PILLARS = [
  {
    title: 'Explore the Curriculum',
    description:
      'Browse all subjects, question formats, and learning modules mapped for Australian practice.',
    cta: 'View Curriculum',
    target: 'curriculum' as const,
  },
  {
    title: 'OSCE Practice Rooms',
    description:
      'Preview structured clinical cases, simulated consultations, and examiner checklists.',
    cta: 'Open OSCE Rooms',
    target: 'osce' as const,
  },
  {
    title: 'Primary Handbooks',
    description:
      'Reference materials and study guides aligned with key Australian clinical handbooks.',
    cta: 'Browse Handbooks',
    target: 'handbooks' as const,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    number: '01.',
    title: 'Choose your exam pathway',
    description:
      'Start with Part 1 CAT MCQs, Part 2 Clinical OSCE rooms, or move between both as your exam date approaches.',
  },
  {
    number: '02.',
    title: 'Practise with Australian guidelines',
    description:
      'Work through realistic clinical vignettes, simulated consultations, and handbook notes grounded in local standards.',
  },
  {
    number: '03.',
    title: 'Review weak areas and track progress',
    description:
      'Save tricky questions, revisit flashcards, and monitor your accuracy and study streak inside your personal desk.',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Who is AMC MasterFLO built for?',
    answer:
      'AMC MasterFLO is designed for international medical graduates and medical students preparing for the Australian Medical Council Part 1 CAT MCQ and Part 2 Clinical OSCE exams.',
  },
  {
    question: 'What is the difference between Part 1 CAT and Part 2 OSCE prep here?',
    answer:
      'Part 1 focuses on topic-wise multiple-choice practice, high-yield revision themes, timed exams, and guideline-backed explanations. Part 2 focuses on structured consultation stations, simulated patients, clinical communication, and assessment checklists.',
  },
  {
    question: 'Which Australian clinical guidelines are referenced?',
    answer:
      'Study notes, questions, and checklists reference eTG Complete, the Australian Medicines Handbook (AMH), RACGP Red, White, and Silver Books, John Murtagh’s General Practice, the AMC Blue Book, and RCH Melbourne Clinical Practice Guidelines.',
  },
  {
    question: 'Are these official AMC exam questions?',
    answer:
      'Yes — the bank combines AMC official-handbook-mapped practice questions with high-yield past-year / recall-theme (PYQ) revision questions so you can practise rigorously, spot repeat clinical patterns, and build real confidence before exam day. All items follow current Australian guidelines and are independent study resources (AMC MasterFLO is not affiliated with or endorsed by the Australian Medical Council).',
  },
  {
    question: 'Do I need an account to save my study progress?',
    answer:
      'You can browse the Curriculum, OSCE Rooms, and Handbooks freely before signing up. Creating a free study account lets you save bookmarked questions, notes, streaks, and progress across sessions and devices.',
  },
];

function BrandCrest({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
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
      <circle cx="18.8" cy="12.6" r="2.2" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="18.8" cy="12.6" r="0.65" fill="currentColor" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4 shrink-0" aria-hidden="true">
      <circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        d="M15.8 12.2A6.5 6.5 0 0 1 7.8 4.2a6.5 6.5 0 1 0 8 8Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EyeIcon({ hidden }: { hidden: boolean }) {
  return hidden ? (
    <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" aria-hidden="true">
      <path
        d="M3 3l14 14M8.5 8.5a2.1 2.1 0 0 0 3 3M5.4 5.5C3.6 6.8 2.4 8.6 2 10c1.2 3.2 4.3 5.5 8 5.5 1.3 0 2.5-.3 3.6-.8M10 4.5c3.7 0 6.8 2.3 8 5.5-.4 1-1 2-1.8 2.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" aria-hidden="true">
      <path
        d="M2 10c1.2-3.2 4.3-5.5 8-5.5s6.8 2.3 8 5.5c-1.2 3.2-4.3 5.5-8 5.5S3.2 13.2 2 10Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.47H12v4.67h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.94H1.3v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l4 3.1c.94-2.83 3.58-4.94 6.7-4.94Z"
      />
    </svg>
  );
}

export function SignInView({
  initialEmail = '',
  unverifiedEmail = null,
  verificationError = null,
  onResendVerification,
  onCheckVerification,
  onContinueLocalStudy,
  onSignOutUnverified,
  onVerificationMailError,
  theme = 'light',
  onToggleTheme,
}: SignInViewProps) {
  const [page, setPage] = useState<PublicPage>('home');
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  const navigatePage = (next: PublicPage) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAuth = (nextMode: 'login' | 'signup' = 'login') => {
    setMode(nextMode);
    setError(null);
    setNotice(null);
    setPage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => emailInputRef.current?.focus(), 120);
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'reset') {
        await sendResetPasswordEmail(trimmedEmail);
        setNotice(
          `Password reset link sent to ${trimmedEmail}. Check your inbox (and spam folder).`
        );
        return;
      }

      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }

      if (mode === 'signup') {
        const result = await signUpWithEmail(trimmedEmail, password, fullName);
        if (!result.verificationSent && result.verificationError) {
          onVerificationMailError?.(result.verificationError);
        } else {
          onVerificationMailError?.(null);
        }
        setNotice(
          result.verificationSent
            ? `Account created. We sent a confirmation link to ${trimmedEmail}. Check Inbox and Spam/Junk.`
            : `Account created, though the confirmation email could not be sent right now. You can resend or continue in Local Study Mode.`
        );
        return;
      }

      await signInWithEmail(trimmedEmail, password);
    } catch (err: unknown) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (!onResendVerification || busy || resendCooldown > 0) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await onResendVerification();
      setResendCooldown(60);
      setNotice('A fresh confirmation email was requested. Check Inbox, Spam/Junk, and Promotions.');
    } catch (err: unknown) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    if (!onCheckVerification || busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const ok = await onCheckVerification();
      if (!ok) {
        setError(
          'Your email is not confirmed yet. Click the link in your inbox, then press this button again.'
        );
      }
    } catch (err: unknown) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const themeToggle = onToggleTheme ? (
    <button
      type="button"
      onClick={onToggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex items-center justify-center gap-2 px-3 py-2 min-h-10 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:border-light-primary hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
      <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  ) : null;

  // Dedicated email confirmation screen in archival editorial styling
  if (unverifiedEmail) {
    return (
      <div className="min-h-screen flex flex-col bg-light-background text-light-on-surface font-body">
        <header className="w-full max-w-6xl mx-auto px-gutter-lg pt-gutter-lg pb-4 flex items-center justify-between gap-8 border-b border-light-outline-variant">
          <span className="inline-flex items-center gap-2.5 font-display text-[1.25rem] font-semibold tracking-tight text-light-primary whitespace-nowrap shrink-0">
            <BrandCrest className="w-6 h-6" />
            AMC MasterFLO
          </span>
          {themeToggle}
        </header>

        <main className="flex-1 flex items-center justify-center px-gutter-lg py-gutter-lg">
          <article className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-gutter-lg sm:p-gutter-xl flex flex-col gap-4">
            <header className="flex flex-col gap-1.5">
              <p className="font-body text-body-sm text-light-secondary">
                Account Verification · Step 2 of 2
              </p>
              <h1 className="font-display text-headline-lg text-light-primary leading-tight text-balance">
                Confirm your email
              </h1>
              <p className="font-body text-body-sm sm:text-body-md text-light-on-surface-variant pt-0.5 text-pretty">
                We sent a confirmation link to{' '}
                <strong className="text-light-on-surface">{unverifiedEmail}</strong>. Open the
                link to unlock cross-device cloud sync.
              </p>
              <p className="font-body text-[0.78rem] text-light-on-surface-variant rounded-xl bg-light-surface-container-low border border-light-outline-variant px-3.5 py-2.5 text-pretty">
                <strong>No email yet?</strong> Check your <strong>Spam / Junk / Promotions</strong>{' '}
                folder for <em>noreply@gen-lang-client-0873954223.firebaseapp.com</em>. Firebase
                verification emails can be delayed or filtered — you can start studying immediately
                below or sign in with Google.
              </p>
            </header>

            {(error || verificationError) && (
              <p
                role="alert"
                className="font-body text-body-sm text-light-on-error-container bg-light-error-container rounded-xl px-gutter-md py-2.5"
              >
                {error || verificationError}
              </p>
            )}

            {notice && (
              <p className="font-body text-body-sm text-on-success-container bg-success-container rounded-xl px-gutter-md py-2.5">
                {notice}
              </p>
            )}

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleCheckVerified}
                className="w-full min-h-11 inline-flex items-center justify-center px-gutter-lg py-2.5 rounded-xl bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors disabled:opacity-60"
              >
                <span>{busy ? 'Checking...' : "I've Confirmed My Email — Continue"}</span>
              </button>

              {onContinueLocalStudy && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onContinueLocalStudy}
                  className="w-full min-h-11 inline-flex items-center justify-center px-gutter-lg py-2.5 rounded-xl border border-light-primary/40 bg-light-secondary-container/60 text-light-primary font-label text-label-md hover:bg-light-secondary-container transition-colors disabled:opacity-60"
                >
                  <span>Continue Studying Now (Local Mode)</span>
                </button>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleSignIn()}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-gutter-lg py-2.5 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors disabled:opacity-60"
              >
                <GoogleIcon />
                <span>Continue with Google (Instant Verified)</span>
              </button>

              <button
                type="button"
                disabled={busy || resendCooldown > 0}
                onClick={handleResend}
                className="w-full min-h-10 inline-flex items-center justify-center px-gutter-lg py-2 rounded-xl border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors disabled:opacity-60"
              >
                <span>
                  {resendCooldown > 0
                    ? `Resend Confirmation Email (${resendCooldown}s)`
                    : 'Resend Confirmation Email'}
                </span>
              </button>

              {onSignOutUnverified && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onSignOutUnverified()}
                  className="inline-flex items-center justify-center min-h-9 py-1 font-label text-label-sm text-light-secondary hover:underline"
                >
                  <span>Use a different email address</span>
                </button>
              )}
            </div>
          </article>
        </main>

        <footer className="px-gutter-lg pb-gutter-md">
          <p className="font-body text-body-sm italic text-light-on-surface-variant text-center text-pretty">
            For exam preparation only. Not medical advice. Always follow current Australian
            guidelines and your supervising clinicians.
          </p>
        </footer>
      </div>
    );
  }

  const navItems: { id: PublicPage; label: string }[] = [
    { id: 'curriculum', label: 'Curriculum' },
    { id: 'osce', label: 'OSCE Rooms' },
    { id: 'handbooks', label: 'Handbooks' },
  ];

  return (
    <div className="min-h-screen w-full flex flex-col bg-light-background text-light-on-surface font-body">
      {/* Clean 3-Zone Editorial Header — compact so hero + Sign In fit inside 100% laptop viewport */}
      <header className="w-full border-b border-light-outline-variant bg-light-background">
        <div className="max-w-7xl mx-auto px-gutter-lg sm:px-gutter-xl py-2.5 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => navigatePage('home')}
            className="inline-flex items-center gap-2 font-display text-[1.22rem] font-semibold tracking-tight text-light-primary whitespace-nowrap shrink-0"
          >
            <BrandCrest className="w-6 h-6" />
            AMC MasterFLO
          </button>

          <nav
            aria-label="Explore AMC MasterFLO"
            className="hidden md:flex items-center gap-7 font-body text-[0.92rem] font-medium"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigatePage(item.id)}
                className={`py-0.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  page === item.id
                    ? 'border-light-primary text-light-primary font-semibold'
                    : 'border-transparent text-light-primary/80 hover:text-light-primary'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {themeToggle}
            {page !== 'home' && (
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="min-h-9 px-4 py-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Compact mobile navigation row */}
        <nav
          aria-label="Mobile sections"
          className="md:hidden max-w-7xl mx-auto px-gutter-lg pb-3 flex items-center gap-5 overflow-x-auto no-scrollbar font-body text-[0.875rem] font-medium"
        >
          <button
            type="button"
            onClick={() => navigatePage('home')}
            className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
              page === 'home'
                ? 'border-light-primary text-light-primary font-semibold'
                : 'border-transparent text-light-on-surface-variant'
            }`}
          >
            Overview
          </button>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigatePage(item.id)}
              className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                page === item.id
                  ? 'border-light-primary text-light-primary font-semibold'
                  : 'border-transparent text-light-on-surface-variant'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-gutter-lg sm:px-gutter-xl">
        {page === 'home' && (
          <>
            {/* Page One Side-by-Side Editorial Hero Photo + Inline Sign In Card — fits 100% zoom viewport */}
            <section className="pt-3 lg:pt-4 pb-5 lg:pb-6 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
              <div className="relative lg:col-span-7 overflow-hidden rounded-2xl border border-light-outline-variant bg-[#1A424C] min-h-[380px] sm:min-h-[430px] lg:min-h-[450px] lg:h-[clamp(450px,calc(100svh-5.75rem),560px)] flex flex-col justify-end">
                <img
                  src={heroDoctorsTealImg}
                  alt="Two Australian hospital doctors wearing slate-teal scrubs reviewing clinical notes together beside a sunlit consulting room window"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-[92%_12%] sm:object-[90%_12%] lg:object-[92%_10%]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#12313A]/92 via-[#1C4955]/42 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#12313A]/72 via-[#1E4F5B]/24 to-transparent"
                />
                <div className="relative z-10 p-5 sm:px-7 sm:py-6 lg:px-8 lg:py-7 flex flex-col gap-2.5 max-w-2xl">
                  <p className="font-body text-[0.875rem] sm:text-[0.95rem] font-medium text-[#D5E9EE] tracking-wide">
                    Australian Medical Council · Part 1 CAT &amp; Part 2 OSCE
                  </p>
                  <h1 className="font-display text-[clamp(1.65rem,2.6vw,2.45rem)] leading-[1.08] font-medium tracking-tight text-[#F7F4EE] text-balance">
                    Your Medical Career in Australia Starts Here.
                  </h1>
                  <p className="font-body text-body-sm sm:text-[0.88rem] leading-snug text-[#F2EFE8]/92 max-w-xl text-pretty">
                    Guideline-first questions, aged-care &amp; preventive handbooks, and simulated
                    OSCE rooms built directly around eTG Complete, AMH, RACGP Red, White &amp;
                    Silver Books, and RCH guidelines.
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-2.5">
                    <a
                      href="#pathways"
                      className="min-h-10 px-4 py-2 rounded-xl bg-[#F7F4EE] text-[#1D4954] font-label text-label-md font-semibold inline-flex items-center justify-center hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0"
                    >
                      Explore Pathways
                    </a>
                    <button
                      type="button"
                      onClick={() => navigatePage('curriculum')}
                      className="min-h-10 px-4 py-2 rounded-xl border border-[#F7F4EE]/55 text-[#F7F4EE] font-label text-label-md font-medium inline-flex items-center justify-center hover:bg-[#F7F4EE]/12 transition-colors whitespace-nowrap shrink-0"
                    >
                      Browse Curriculum →
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-center">
                <article
                  id="auth-card"
                  className="w-full lg:h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-5 sm:p-6 flex flex-col justify-center gap-3"
                >
                  <header className="flex flex-col gap-1">
                    <p className="font-body text-[0.78rem] font-medium text-light-primary">
                      {mode === 'login'
                        ? 'Candidate Desk'
                        : mode === 'signup'
                          ? 'New Candidate'
                          : 'Account Recovery'}
                    </p>
                    <h2 className="font-display text-[1.55rem] leading-tight font-medium text-light-primary text-balance">
                      {mode === 'login'
                        ? 'Welcome Back'
                        : mode === 'signup'
                          ? 'Create your study desk'
                          : 'Reset your password'}
                    </h2>
                    <p className="font-body text-[0.82rem] leading-snug text-light-on-surface-variant text-pretty">
                      {mode === 'login'
                        ? 'Sign in to pick up your streak, notes, and question history.'
                        : mode === 'signup'
                          ? 'Save your XP, mock exams, notes, and cloud progress across devices.'
                          : 'Enter your registered email and we will send a password reset link.'}
                    </p>
                  </header>

                  {mode !== 'reset' && (
                    <div
                      role="tablist"
                      aria-label="Authentication mode"
                      className="grid grid-cols-2 p-1 rounded-xl bg-light-surface-container-low gap-1"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'login'}
                        aria-controls="auth-mode-panel"
                        onClick={() => switchMode('login')}
                        className={`min-h-9 py-1.5 rounded-lg font-label text-label-sm transition-colors whitespace-nowrap ${
                          mode === 'login'
                            ? 'bg-light-surface-container-lowest text-light-primary border border-light-primary/35 font-semibold'
                            : 'text-light-primary/85 font-medium hover:text-light-primary hover:bg-light-surface-container-lowest/60'
                        }`}
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'signup'}
                        aria-controls="auth-mode-panel"
                        onClick={() => switchMode('signup')}
                        className={`min-h-9 py-1.5 rounded-lg font-label text-label-sm transition-colors whitespace-nowrap ${
                          mode === 'signup'
                            ? 'bg-light-surface-container-lowest text-light-primary border border-light-primary/35 font-semibold'
                            : 'text-light-primary font-medium hover:bg-light-surface-container-lowest/60'
                        }`}
                      >
                        Create Account
                      </button>
                    </div>
                  )}

                  <form id="auth-mode-panel" onSubmit={handleSubmit} className="flex flex-col gap-2.5" noValidate>
                    {mode === 'signup' && (
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface">
                          Full name (optional)
                        </span>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Dr. A. Patel"
                          autoComplete="name"
                          className="w-full min-h-10 rounded-xl border border-light-outline-variant bg-light-background px-3.5 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none"
                        />
                      </label>
                    )}

                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface">
                        Email address
                      </span>
                      <input
                        ref={emailInputRef}
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        inputMode="email"
                        autoComplete="email"
                        className="w-full min-h-10 rounded-xl border border-light-outline-variant bg-light-background px-3.5 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none"
                      />
                    </label>

                    {mode !== 'reset' && (
                      <label className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-label text-label-sm text-light-on-surface">
                            Password
                          </span>
                          {mode === 'login' && (
                            <button
                              type="button"
                              onClick={() => switchMode('reset')}
                              className="font-label text-[0.72rem] text-light-primary hover:underline whitespace-nowrap"
                            >
                              Forgot password?
                            </button>
                          )}
                        </div>
                        <div className="relative flex items-center">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={
                              mode === 'signup' ? 'At least 6 characters' : 'Enter your password'
                            }
                            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                            className="w-full min-h-10 rounded-xl border border-light-outline-variant bg-light-background pl-3.5 pr-11 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-1.5 inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-variant hover:text-light-primary transition-colors"
                          >
                            <EyeIcon hidden={showPassword} />
                          </button>
                        </div>
                      </label>
                    )}

                    {error && (
                      <p
                        role="alert"
                        className="font-body text-[0.76rem] text-light-on-error-container bg-light-error-container rounded-xl px-3 py-2"
                      >
                        {error}
                      </p>
                    )}

                    {notice && (
                      <p className="font-body text-[0.76rem] text-on-success-container bg-success-container rounded-xl px-3 py-2">
                        {notice}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="mt-0.5 w-full min-h-10 inline-flex items-center justify-center px-gutter-lg py-2.5 rounded-xl bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors disabled:opacity-60"
                    >
                      <span>
                        {busy
                          ? 'Please wait...'
                          : mode === 'login'
                            ? 'Sign In'
                            : mode === 'signup'
                              ? 'Create Account'
                              : 'Send Password Reset Link'}
                      </span>
                    </button>

                    {mode !== 'reset' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleGoogleSignIn()}
                        className="w-full min-h-10 inline-flex items-center justify-center gap-2 px-gutter-md py-2 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low transition-colors disabled:opacity-60"
                      >
                        <GoogleIcon />
                        <span>Continue with Google</span>
                      </button>
                    )}

                    {mode === 'login' && (
                      <p className="text-center font-body text-[0.78rem] text-light-on-surface-variant">
                        New to AMC MasterFLO?{' '}
                        <button
                          type="button"
                          onClick={() => switchMode('signup')}
                          className="font-label text-[0.78rem] font-semibold text-light-primary hover:underline underline-offset-4 whitespace-nowrap"
                        >
                          Create an account →
                        </button>
                      </p>
                    )}

                    {mode === 'reset' && (
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="inline-flex items-center justify-center min-h-9 py-1 font-label text-label-sm text-light-primary hover:underline"
                      >
                        <span>Back to Sign In</span>
                      </button>
                    )}
                  </form>

                  <p className="pt-2.5 border-t border-light-outline-variant font-body text-[0.75rem] leading-snug text-light-on-surface-variant text-pretty">
                    Existing study progress in this browser carries over automatically when you
                    sign in or create an account.
                  </p>
                </article>
              </div>
            </section>

            {/* Full-Width 4-Column Quantitative Proof Strip */}
            <section
              aria-label="Study bank overview"
              className="border-y border-light-outline-variant py-8 lg:py-10"
            >
              <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8">
                {HIGHLIGHTS.map((item) => (
                  <div key={item.label} className="flex flex-col gap-1.5">
                    <dt className="font-display text-[2.2rem] lg:text-[2.5rem] leading-none font-medium text-light-primary tabular-nums">
                      {item.stat}
                    </dt>
                    <dd className="font-label text-label-md text-light-on-surface pt-1">
                      {item.label}
                    </dd>
                    <dd className="font-body text-body-sm text-light-on-surface-variant">
                      {item.detail}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 font-body text-body-sm italic text-light-on-surface-variant text-pretty">
                All practice questions, revision items, flashcards, and simulated OSCE stations are
                independent exam-preparation resources. They are not official AMC questions and are
                not affiliated with or endorsed by the Australian Medical Council.
              </p>
            </section>

            {/* Choose Your Preparation Pathway */}
            <section id="pathways" className="py-12 lg:py-16 border-b border-light-outline-variant">
              <div className="max-w-2xl flex flex-col gap-2 mb-8">
                <p className="font-label text-label-md text-light-secondary">Exam Pathways</p>
                <h2 className="font-display text-[clamp(1.75rem,3vw,2.35rem)] leading-tight font-medium text-light-primary text-balance">
                  Choose Your Preparation Pathway
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed text-pretty">
                  Focused learning resources for every stage of your AMC journey.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                {PATHWAYS.map((pathway) => (
                  <article
                    key={pathway.title}
                    className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-7 lg:p-8 flex flex-col justify-between gap-6"
                  >
                    <div className="flex flex-col gap-3">
                      <p className="font-label text-label-md text-light-secondary">
                        {pathway.kicker}
                      </p>
                      <h3 className="font-display text-[1.6rem] leading-snug font-medium text-light-primary text-balance">
                        {pathway.title}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed text-pretty">
                        {pathway.summary}
                      </p>
                      <ul className="pt-2 space-y-2.5 font-body text-body-md text-light-on-surface">
                        {pathway.bullets.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="text-light-primary font-semibold leading-relaxed"
                            >
                              ·
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigatePage(pathway.target)}
                      className="self-start min-h-11 px-5 py-2.5 rounded-xl bg-light-primary text-light-on-primary font-label text-label-md font-medium inline-flex items-center justify-center hover:opacity-92 transition-opacity whitespace-nowrap shrink-0"
                    >
                      {pathway.cta} →
                    </button>
                  </article>
                ))}
              </div>
            </section>

            {/* Your Learning Overview (Dashboard Preview) */}
            <section className="py-12 lg:py-16 border-b border-light-outline-variant">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div className="flex flex-col gap-1.5">
                  <p className="font-label text-label-md text-light-secondary">Dashboard preview</p>
                  <h2 className="font-display text-[clamp(1.65rem,2.6vw,2.15rem)] leading-tight font-medium text-light-primary text-balance">
                    Your Learning Overview
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openAuth('signup')}
                  className="self-start sm:self-auto min-h-11 px-5 py-2.5 rounded-xl border border-light-primary/35 text-light-primary font-label text-label-md font-medium inline-flex items-center justify-center hover:bg-light-primary/8 transition-colors whitespace-nowrap shrink-0"
                >
                  Create Account
                </button>
              </div>
              <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6 border-y border-light-outline-variant py-8">
                {OVERVIEW_METRICS.map((metric) => (
                  <div key={metric.label} className="flex flex-col gap-1">
                    <dd className="font-display text-[clamp(2rem,3.4vw,2.75rem)] leading-none font-normal text-light-primary tabular-nums tracking-tight">
                      {metric.value}
                    </dd>
                    <dt className="font-body text-body-md text-light-on-surface-variant">
                      {metric.label}
                    </dt>
                  </div>
                ))}
              </dl>
              <p className="mt-4 font-body text-body-sm italic text-light-on-surface-variant">
                Illustrative preview — your live stats appear here once you sign in.
              </p>
            </section>

            {/* Asymmetric Two-Photo Editorial Showcase linking to real Syllabus & Handbooks */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-10 py-12 lg:py-16 items-start">
              <figure className="lg:col-span-7 flex flex-col gap-3">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-light-surface-container-low">
                  <img
                    src={amcOsceClinicalDeskImg}
                    alt="Doctor in slate-teal scrubs annotating a 12-lead ECG strip beside a chest X-ray tablet, blood pressure cuff, reflex hammer, and OSCE chest pain protocol clipboard in a sunlit Australian consulting room"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <figcaption className="flex flex-col gap-2 pt-1">
                  <span className="font-display italic text-body-sm text-light-on-surface-variant">
                    Fig. 01 — Official 21-system syllabus &amp; blueprint weightings.
                  </span>
                  <h2 className="font-display text-[1.45rem] font-medium text-light-primary leading-snug text-balance">
                    Every vignette built for Australian guidelines, not overseas exam habits.
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed max-w-2xl text-pretty">
                    Inspect the real AMC CAT weighting across Adult Health, Surgery, O&amp;G,
                    Paediatrics, Mental Health, and Population Health — mapped to S01–S21 and
                    PG1–PG5.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigatePage('curriculum')}
                    className="self-start pt-1 font-label text-label-md text-light-primary hover:underline whitespace-nowrap"
                  >
                    Explore Curriculum →
                  </button>
                </figcaption>
              </figure>

              <figure className="lg:col-span-5 flex flex-col gap-3">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-light-surface-container-low">
                  <img
                    src={studyHeroImg}
                    alt="Sunlit Australian medical study desk with petrol-teal reference books, stethoscope, open notebook, eucalyptus sprig, and morning coffee"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <figcaption className="flex flex-col gap-2 pt-1">
                  <span className="font-display italic text-body-sm text-light-on-surface-variant">
                    Fig. 02 — Curated handbooks &amp; 103 live OSCE rooms.
                  </span>
                  <h2 className="font-display text-[1.45rem] font-medium text-light-primary leading-snug text-balance">
                    Primary handbooks &amp; simulated consultations in one desk.
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed text-pretty">
                    Browse real station briefs and verified Australian tables from the Red, White,
                    Silver, and Blue Books plus John Murtagh&apos;s 9th Edition.
                  </p>
                  <div className="flex flex-wrap gap-5 pt-1">
                    <button
                      type="button"
                      onClick={() => navigatePage('osce')}
                      className="font-label text-label-md text-light-primary hover:underline whitespace-nowrap"
                    >
                      Browse OSCE Rooms →
                    </button>
                    <button
                      type="button"
                      onClick={() => navigatePage('handbooks')}
                      className="font-label text-label-md text-light-secondary hover:text-light-primary hover:underline whitespace-nowrap"
                    >
                      Open Handbooks →
                    </button>
                  </div>
                </figcaption>
              </figure>
            </section>

            {/* Explore Pillars: Curriculum, OSCE Practice Rooms, Primary Handbooks */}
            <section className="border-t border-light-outline-variant py-12 lg:py-16">
              <div className="max-w-2xl flex flex-col gap-2 mb-8">
                <p className="font-label text-label-md text-light-secondary">Explore the platform</p>
                <h2 className="font-display text-[clamp(1.65rem,2.6vw,2.15rem)] leading-tight font-medium text-light-primary text-balance">
                  Everything you need before exam day
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
                {EXPLORE_PILLARS.map((pillar) => (
                  <article
                    key={pillar.title}
                    className="flex flex-col justify-between gap-5 pt-5 border-t border-light-outline-variant/80"
                  >
                    <div className="flex flex-col gap-2.5">
                      <h3 className="font-display text-[1.35rem] leading-snug font-medium text-light-primary text-balance">
                        {pillar.title}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed text-pretty">
                        {pillar.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigatePage(pillar.target)}
                      className="self-start min-h-11 py-2 font-label text-label-md font-semibold text-light-primary hover:underline underline-offset-4 inline-flex items-center whitespace-nowrap shrink-0"
                    >
                      {pillar.cta} →
                    </button>
                  </article>
                ))}
              </div>
            </section>

            {/* How AMC MasterFLO Works */}
            <section className="border-t border-light-outline-variant py-12 lg:py-16">
              <div className="max-w-2xl flex flex-col gap-2 mb-9">
                <p className="font-label text-label-md text-light-secondary">Study workflow</p>
                <h2 className="font-display text-[clamp(1.65rem,2.6vw,2.15rem)] leading-tight font-medium text-light-primary text-balance">
                  How AMC MasterFLO Works
                </h2>
              </div>
              <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
                {HOW_IT_WORKS_STEPS.map((step) => (
                  <li key={step.number} className="flex flex-col gap-2.5">
                    <span className="font-display text-[2rem] leading-none font-normal text-light-secondary tabular-nums">
                      {step.number}
                    </span>
                    <h3 className="font-display text-[1.3rem] leading-snug font-medium text-light-primary text-balance">
                      {step.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed text-pretty">
                      {step.description}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            {/* Frequently Asked Questions */}
            <section className="border-t border-light-outline-variant py-12 lg:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                <div className="lg:col-span-4 flex flex-col gap-2.5">
                  <p className="font-label text-label-md text-light-secondary">Common questions</p>
                  <h2 className="font-display text-[clamp(1.65rem,2.6vw,2.15rem)] leading-tight font-medium text-light-primary text-balance">
                    Frequently Asked Questions
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed text-pretty">
                    Key details on exam preparation, guideline references, and using your study desk.
                  </p>
                </div>
                <div className="lg:col-span-8 divide-y divide-light-outline-variant border-y border-light-outline-variant">
                  {FAQ_ITEMS.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div key={item.question}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaq((prev) => (prev === idx ? null : idx))}
                          className="w-full min-h-12 py-4 flex items-center justify-between gap-4 text-left group"
                        >
                          <span className="font-display text-[1.125rem] sm:text-[1.2rem] leading-snug font-medium text-light-primary group-hover:text-light-secondary transition-colors text-pretty">
                            {item.question}
                          </span>
                          <span
                            aria-hidden="true"
                            className="font-display text-2xl leading-none text-light-secondary shrink-0 w-7 text-center"
                          >
                            {isOpen ? '−' : '+'}
                          </span>
                        </button>
                        {isOpen && (
                          <div className="pb-5 pr-8">
                            <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed text-pretty">
                              {item.answer}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Quiet Editorial Handbook Colophon */}
            <section className="border-t border-light-outline-variant pt-8 lg:pt-10 pb-12 lg:pb-16 flex flex-col gap-3">
              <p className="font-label text-label-md text-light-primary">
                Primary Australian references indexed inside the library
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed text-pretty">
                {REFERENCE_LIST.join('  ·  ')}
              </p>
            </section>
          </>
        )}

        {page === 'curriculum' && <PublicCurriculumView onOpenAuth={openAuth} />}
        {page === 'osce' && <PublicOsceView onOpenAuth={openAuth} />}
        {page === 'handbooks' && <PublicHandbooksView onOpenAuth={openAuth} />}

      </main>

      <footer className="w-full border-t border-light-outline-variant bg-light-surface-container-low/60">
        <div className="max-w-7xl mx-auto px-gutter-lg sm:px-gutter-xl py-8 lg:py-10 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <p className="font-display text-lg text-light-primary font-medium whitespace-nowrap">
              AMC MasterFLO
            </p>
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-6 gap-y-2 font-body text-sm sm:text-[0.95rem] font-medium"
            >
              <button
                type="button"
                onClick={() => navigatePage('curriculum')}
                className="min-h-10 text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
              >
                Curriculum
              </button>
              <button
                type="button"
                onClick={() => navigatePage('osce')}
                className="min-h-10 text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
              >
                OSCE Rooms
              </button>
              <button
                type="button"
                onClick={() => navigatePage('handbooks')}
                className="min-h-10 text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
              >
                Handbooks
              </button>
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="min-h-10 text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => openAuth('signup')}
                className="min-h-10 text-light-primary font-semibold hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Create Account
              </button>
            </nav>
          </div>
          <p className="border-t border-light-outline-variant/80 pt-5 font-body text-sm sm:text-[0.95rem] leading-relaxed text-light-on-surface-variant text-pretty">
            Independent exam-preparation resource. Not affiliated with or endorsed by the Australian
            Medical Council. For study purposes only — not medical advice. Always follow current
            Australian guidelines and your supervising clinicians.
          </p>
        </div>
      </footer>
    </div>
  );
}
