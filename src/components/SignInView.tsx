import { type FormEvent, useState } from 'react';
import {
  formatAuthError,
  sendResetPasswordEmail,
  signInWithEmail,
  signUpWithEmail,
} from '../lib/firebase';

type AuthMode = 'login' | 'signup' | 'reset';

interface SignInViewProps {
  initialEmail?: string;
  unverifiedEmail?: string | null;
  onResendVerification?: () => Promise<void>;
  onCheckVerification?: () => Promise<boolean>;
  onSignOutUnverified?: () => Promise<void>;
}

export function SignInView({
  initialEmail = '',
  unverifiedEmail = null,
  onResendVerification,
  onCheckVerification,
  onSignOutUnverified,
}: SignInViewProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
        await signUpWithEmail(trimmedEmail, password, fullName);
        setNotice(
          `Account created! We sent a confirmation link to ${trimmedEmail}. Please verify your email to unlock cloud sync.`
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

  const handleResend = async () => {
    if (!onResendVerification || busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await onResendVerification();
      setNotice('A fresh confirmation email has been sent. Please check your inbox.');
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

  // Dedicated email confirmation step for newly registered unverified accounts
  if (unverifiedEmail) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-light-background text-light-on-surface font-body px-gutter-lg py-section">
        <div className="w-full max-w-md flex flex-col gap-gutter-lg">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm p-gutter-xl flex flex-col gap-gutter-md">
            <header className="flex flex-col gap-gutter-xs">
              <div className="w-11 h-11 rounded-md bg-light-secondary-container text-light-secondary flex items-center justify-center mb-1">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  mark_email_read
                </span>
              </div>
              <h1 className="font-headline text-headline-md text-light-primary text-balance">
                Confirm your email
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                We sent a confirmation link to{' '}
                <strong className="text-light-on-surface">{unverifiedEmail}</strong>. Open the
                link to verify your account and sync your study progress.
              </p>
            </header>

            {error && (
              <p
                role="alert"
                className="font-body text-body-sm text-light-error bg-light-error-container/50 rounded px-gutter-md py-gutter-sm"
              >
                {error}
              </p>
            )}

            {notice && (
              <p className="font-body text-body-sm text-on-success-container bg-success-container/70 rounded px-gutter-md py-gutter-sm">
                {notice}
              </p>
            )}

            <div className="flex flex-col gap-gutter-sm">
              <button
                type="button"
                disabled={busy}
                onClick={handleCheckVerified}
                className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-60"
              >
                <span>{busy ? 'Checking...' : "I've Confirmed My Email — Continue"}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleResend}
                className="w-full inline-flex items-center justify-center px-gutter-lg py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change disabled:opacity-60"
              >
                <span>Resend Confirmation Email</span>
              </button>

              {onSignOutUnverified && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onSignOutUnverified()}
                  className="inline-flex items-center justify-center py-gutter-xs font-label text-label-md text-light-secondary hover:underline"
                >
                  <span>Use a different email address</span>
                </button>
              )}
            </div>
          </article>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-light-background text-light-on-surface font-body px-gutter-lg py-section">
      <div className="w-full max-w-md flex flex-col gap-gutter-lg">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm p-gutter-xl flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md text-light-primary text-balance">
              AMC MasterFLO
            </h1>
            <p className="font-title text-body-md text-light-on-surface-variant text-pretty">
              {mode === 'login'
                ? 'Log in with your email and password to pick up where you left off.'
                : mode === 'signup'
                  ? 'Create an account to save your streak, XP, and question history.'
                  : 'Enter your email and we will send a password reset link.'}
            </p>
          </header>

          {mode !== 'reset' && (
            <div className="grid grid-cols-2 p-1 rounded border border-light-outline-variant bg-light-surface-container-low gap-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 rounded-sm font-label text-label-md transition-colors duration-state-change ${
                  mode === 'login'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`py-2 rounded-sm font-label text-label-md transition-colors duration-state-change ${
                  mode === 'signup'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
            {mode === 'signup' && (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  Full Name (optional)
                </span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. A. Patel"
                  autoComplete="name"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-3 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                />
              </label>
            )}

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                Email Address
              </span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined text-title-lg text-light-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                >
                  mail
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  inputMode="email"
                  autoComplete="email"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-3 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                />
              </div>
            </label>

            {mode !== 'reset' && (
              <label className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-md text-light-on-surface">
                    Password
                  </span>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="font-label text-label-sm text-light-secondary hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-title-lg text-light-on-surface-variant absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    lock
                  </span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-3 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                  />
                </div>
              </label>
            )}

            {error && (
              <p
                role="alert"
                className="font-body text-body-sm text-light-error bg-light-error-container/50 rounded px-gutter-md py-gutter-sm"
              >
                {error}
              </p>
            )}

            {notice && (
              <p className="font-body text-body-sm text-on-success-container bg-success-container/70 rounded px-gutter-md py-gutter-sm">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container disabled:opacity-60"
            >
              <span>
                {busy
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Log In'
                    : mode === 'signup'
                      ? 'Create Account & Send Confirmation'
                      : 'Send Password Reset Link'}
              </span>
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center justify-center py-gutter-xs font-label text-label-md text-light-secondary hover:underline"
              >
                <span>Back to Log In</span>
              </button>
            )}
          </form>

          <footer className="pt-gutter-sm border-t border-light-outline-variant">
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              Your existing study progress in this browser carries over automatically when you
              sign in or create an account. You stay signed in until you choose Sign Out.
            </p>
          </footer>
        </article>

        <p className="font-body text-body-sm text-light-on-surface-variant text-center text-pretty px-gutter-md">
          For exam preparation only. Not medical advice. Always follow current Australian
          guidelines and your supervising clinicians.
        </p>
      </div>
    </main>
  );
}
