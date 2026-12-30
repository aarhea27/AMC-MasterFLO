import { useState } from 'react';
import { getCombinedBankQuestions } from '../data/expandedBank';
import { OSCE_STATIONS } from '../data/osceStations';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  decryptStudyVault,
  encryptStudyVault,
  generateRecoveryPhrase,
  runCiphertextProofTest,
} from '../lib/crypto';
import {
  downloadRecoveryPhraseFile,
  exportProgressAsCsv,
  exportProgressAsPrintablePdf,
} from '../lib/export';
import { formatAuthError, sendResetPasswordEmail } from '../lib/firebase';
import type { AccountProgress, EncryptedBlobRecord, StudyPreferences } from '../types';

interface ProfileViewProps {
  email: string;
  displayName?: string | null;
  emailVerified: boolean;
  syncError: string | null;
  account: AccountProgress;
  onUpdatePreferences: (patch: Partial<StudyPreferences>) => void;
  onSaveEncryptedVault: (vault: EncryptedBlobRecord | null, hasKey: boolean) => void;
  onWipeLocalData: () => void;
  onResendVerification?: () => Promise<void>;
  onCheckVerification?: () => Promise<boolean>;
  onSignOut: () => void;
}

const OFFLINE_PACKS = [
  {
    id: 'core-reference',
    title: 'Australian Reference Library',
    meta: 'SI lab ranges, PBS drug formulary & 6 guideline summaries · ~45 KB',
  },
  {
    id: 'amc1-curated',
    title: 'AMC 1 Full QBank Pack (11 Subjects)',
    meta: `${getCombinedBankQuestions([]).length.toLocaleString()} Australian MCQs with full distractor rationales · offline-ready`,
  },
  {
    id: 'amc2-transcripts',
    title: 'AMC 2 Station & Transcript Pack',
    meta: `${OSCE_STATIONS.length} OSCE briefs, rubrics & 6 video-course transcripts · offline-ready`,
  },
];

export function ProfileView({
  email,
  displayName,
  emailVerified,
  syncError,
  account,
  onUpdatePreferences,
  onSaveEncryptedVault,
  onWipeLocalData,
  onResendVerification,
  onCheckVerification,
  onSignOut,
}: ProfileViewProps) {
  const answeredCount = Object.keys(account.answeredMap).length;
  const prefs = account.preferences ?? {
    theme: 'light',
    textScale: 'standard',
    reducedMotion: false,
    captionsEnabled: true,
    offlinePacks: ['core-reference'],
    lastOfflineSyncAt: null,
  };

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [resetBusy, setResetBusy] = useState(false);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  const [phraseInput, setPhraseInput] = useState('');
  const [generatedPhrase, setGeneratedPhrase] = useState<string | null>(null);
  const [vaultBusy, setVaultBusy] = useState(false);
  const [vaultStatus, setVaultStatus] = useState<string | null>(null);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [proofResult, setProofResult] = useState<{
    ciphertextPreview: string;
    plaintextLeaked: boolean;
    decryptedMatched: boolean;
  } | null>(null);
  const [decryptedPreview, setDecryptedPreview] = useState<string | null>(null);

  const [wipeArmed, setWipeArmed] = useState(false);
  const [offlineStatus, setOfflineStatus] = useState<string | null>(null);

  const handlePasswordReset = async () => {
    if (!email || resetBusy) return;
    setResetBusy(true);
    setResetNotice(null);
    setResetError(null);
    try {
      await sendResetPasswordEmail(email);
      setResetNotice(`Password reset email sent to ${email}.`);
    } catch (err: unknown) {
      setResetError(formatAuthError(err));
    } finally {
      setResetBusy(false);
    }
  };

  const handleGeneratePhrase = () => {
    const phrase = generateRecoveryPhrase();
    setGeneratedPhrase(phrase);
    setPhraseInput(phrase);
    setVaultStatus('New 12-word recovery phrase generated locally. Store it safely before encrypting.');
    setVaultError(null);
  };

  const handleEncryptNotes = async () => {
    const phrase = phraseInput.trim();
    if (!phrase) {
      setVaultError('Generate or enter your recovery phrase first.');
      return;
    }
    setVaultBusy(true);
    setVaultError(null);
    setVaultStatus(null);
    try {
      const payload = {
        notesMap: account.notesMap ?? {},
        exportedAt: new Date().toISOString(),
        noteCount: Object.keys(account.notesMap ?? {}).length,
      };
      const blob = await encryptStudyVault(payload, phrase);
      onSaveEncryptedVault(blob, true);
      setVaultStatus(
        `Encrypted ${payload.noteCount} study note(s) locally using AES-256-GCM (PBKDF2-SHA256, 150,000 iterations).`
      );
    } catch (err: unknown) {
      setVaultError(err instanceof Error ? err.message : 'Encryption failed.');
    } finally {
      setVaultBusy(false);
    }
  };

  const handleDecryptNotes = async () => {
    if (!account.encryptedNotesVault) {
      setVaultError('No encrypted vault exists yet.');
      return;
    }
    if (!phraseInput.trim()) {
      setVaultError('Enter your recovery phrase to decrypt.');
      return;
    }
    setVaultBusy(true);
    setVaultError(null);
    setDecryptedPreview(null);
    try {
      const decrypted = await decryptStudyVault<{ noteCount: number; exportedAt: string }>(
        account.encryptedNotesVault,
        phraseInput.trim()
      );
      setDecryptedPreview(
        `Verified client-side decryption: ${decrypted.noteCount} note(s) unlocked (vault timestamp ${decrypted.exportedAt.slice(0, 19).replace('T', ' ')}).`
      );
    } catch {
      setVaultError('Incorrect recovery phrase or corrupted ciphertext — decryption rejected.');
    } finally {
      setVaultBusy(false);
    }
  };

  const handleRunProofTest = async () => {
    const phrase = phraseInput.trim() || generateRecoveryPhrase();
    setVaultBusy(true);
    setVaultError(null);
    try {
      const proof = await runCiphertextProofTest(
        'PRIVATE_STUDY_NOTE: Confirm PBS Authority code for rivaroxaban 20mg daily.',
        phrase
      );
      setProofResult({
        ciphertextPreview: proof.ciphertextPreview,
        plaintextLeaked: proof.containsPlaintext,
        decryptedMatched: proof.roundTripMatches,
      });
    } finally {
      setVaultBusy(false);
    }
  };

  const toggleOfflinePack = (packId: string) => {
    const existing = new Set(prefs.offlinePacks ?? []);
    if (existing.has(packId)) existing.delete(packId);
    else existing.add(packId);
    const nextList = Array.from(existing);
    onUpdatePreferences({
      offlinePacks: nextList,
      lastOfflineSyncAt: new Date().toISOString(),
    });
    setOfflineStatus(`Offline preferences updated (${nextList.length} pack${nextList.length === 1 ? '' : 's'} prioritized in browser cache; no external PDF download).`);
  };

  return (
    <section className="flex flex-col gap-gutter-lg">
      <header className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          Profile, Accessibility &amp; Privacy Vault
        </h1>
        <p className="font-title text-body-md text-light-on-surface-variant">
          Manage your account, display accessibility, offline packs, end-to-end encrypted notes, and data exports.
        </p>
      </header>

      {/* Account Card */}
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div className="w-12 h-12 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center font-title text-title-lg shrink-0">
              {(displayName || email || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-title-lg text-light-on-surface">
                {displayName || email}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {displayName ? `${email} · ` : ''}
                {emailVerified ? 'Verified email · Cloud sync active' : 'Email verification pending'}
              </p>
            </div>
          </div>
        </div>

        {(syncError || resetError) && (
          <p
            role="alert"
            className="font-body text-body-sm text-light-error bg-light-error-container/50 rounded px-gutter-md py-gutter-sm"
          >
            {syncError || resetError}
          </p>
        )}

        {resetNotice && (
          <p className="font-body text-body-sm text-on-success-container bg-success-container/70 rounded px-gutter-md py-gutter-sm">
            {resetNotice}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-light-on-surface-variant">Total XP</span>
            <span className="font-mono text-mono-lg text-light-primary tabular-nums">{account.xp}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-light-on-surface-variant">MCQs Answered</span>
            <span className="font-mono text-mono-lg text-light-primary tabular-nums">{answeredCount}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-light-on-surface-variant">OSCE Stations Logged</span>
            <span className="font-mono text-mono-lg text-light-primary tabular-nums">
              {account.completedStationIds.length}/{OSCE_STATIONS.length}
            </span>
          </div>
        </div>

        <div className="pt-gutter-xs flex flex-wrap items-center gap-gutter-sm">
          {!emailVerified && onCheckVerification && (
            <button
              type="button"
              disabled={resetBusy}
              onClick={async () => {
                setResetBusy(true);
                setResetNotice(null);
                setResetError(null);
                try {
                  const ok = await onCheckVerification();
                  if (!ok) {
                    setResetError('Email not verified yet — check Inbox and Spam/Junk.');
                  }
                } catch (err) {
                  setResetError(formatAuthError(err));
                } finally {
                  setResetBusy(false);
                }
              }}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60"
            >
              <span>I&apos;ve Confirmed Email — Sync Now</span>
            </button>
          )}

          {!emailVerified && onResendVerification && (
            <button
              type="button"
              disabled={resetBusy}
              onClick={async () => {
                setResetBusy(true);
                setResetNotice(null);
                setResetError(null);
                try {
                  await onResendVerification();
                  setResetNotice('Confirmation email resent — check Inbox, Spam/Junk & Promotions.');
                } catch (err) {
                  setResetError(formatAuthError(err));
                } finally {
                  setResetBusy(false);
                }
              }}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-md hover:bg-light-surface-container disabled:opacity-60"
            >
              <span>Resend Confirmation Email</span>
            </button>
          )}

          <button
            type="button"
            disabled={resetBusy}
            onClick={handlePasswordReset}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-md hover:bg-light-surface-container disabled:opacity-60"
          >
            <span>{resetBusy ? 'Sending...' : 'Send Password Reset Email'}</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low"
          >
            <span>Sign Out This Device</span>
          </button>
        </div>
      </article>

      {/* Appearance & Accessibility */}
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface">
            Appearance &amp; Accessibility (WCAG 2.2 AA)
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Scale clinical stems up cleanly without truncation, enable dark mode, respect reduced motion, and default captions on.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-on-surface">Theme</span>
            <div className="inline-flex p-1 rounded border border-light-outline-variant bg-light-surface-container-low w-fit">
              {(['light', 'dark'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onUpdatePreferences({ theme: t })}
                  className={`px-4 py-1.5 rounded-sm font-label text-label-sm capitalize ${
                    prefs.theme === t
                      ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                      : 'text-light-on-surface-variant'
                  }`}
                >
                  {t} mode
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-on-surface">
              Dynamic Text Size (Non-truncating)
            </span>
            <div className="inline-flex flex-wrap p-1 rounded border border-light-outline-variant bg-light-surface-container-low w-fit gap-1">
              {(
                [
                  { id: 'standard', label: 'Standard' },
                  { id: 'large', label: 'Large' },
                  { id: 'xlarge', label: 'XL' },
                  { id: 'max', label: 'Max' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onUpdatePreferences({ textScale: s.id })}
                  className={`px-3 py-1.5 rounded-sm font-label text-label-sm ${
                    prefs.textScale === s.id
                      ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                      : 'text-light-on-surface-variant'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-gutter-lg pt-gutter-xs border-t border-light-outline-variant">
          <label className="inline-flex items-center gap-2 cursor-pointer font-body text-body-sm text-light-on-surface">
            <input
              type="checkbox"
              checked={prefs.reducedMotion}
              onChange={(e) => onUpdatePreferences({ reducedMotion: e.target.checked })}
              className="accent-light-secondary"
            />
            <span>Reduce motion &amp; transitions</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer font-body text-body-sm text-light-on-surface">
            <input
              type="checkbox"
              checked={prefs.captionsEnabled}
              onChange={(e) => onUpdatePreferences({ captionsEnabled: e.target.checked })}
              className="accent-light-secondary"
            />
            <span>Show captions / transcripts on all videos by default</span>
          </label>
        </div>
      </article>

      {/* PWA Install & Offline Packs */}
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Install App &amp; Offline Study Packs
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Prioritizes in-app reference data via your browser&apos;s service-worker cache for unreliable hospital Wi-Fi (no external PDFs are downloaded).
            </p>
          </div>
          {isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
            >
              Install AMC MasterFLO
            </button>
          ) : isInstalled ? (
            <span className="px-3 py-1 rounded bg-success-container text-on-success-container font-label text-label-sm">
              Installed on this device
            </span>
          ) : isIOS ? (
            <span className="font-body text-body-sm text-light-on-surface-variant">
              iOS Safari: Share → Add to Home Screen
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          {OFFLINE_PACKS.map((pack) => {
            const active = (prefs.offlinePacks ?? []).includes(pack.id);
            return (
              <div
                key={pack.id}
                className="flex flex-wrap items-center justify-between gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm"
              >
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-light-on-surface">{pack.title}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">{pack.meta}</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleOfflinePack(pack.id)}
                  className={`px-3 py-1.5 rounded font-label text-label-sm ${
                    active
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
                  }`}
                >
                  {active ? 'Saved Offline' : 'Save Offline'}
                </button>
              </div>
            );
          })}
        </div>
        {offlineStatus && (
          <p className="font-body text-body-sm text-light-secondary">{offlineStatus}</p>
        )}
      </article>

      {/* End-to-End Encryption Vault */}
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              End-to-End Encrypted Notes Vault
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Personal study notes are encrypted client-side with Web Crypto AES-256-GCM + PBKDF2-SHA256 (150,000 iterations). Only ciphertext is stored in the vault.
            </p>
          </div>
          <span className="font-mono text-mono-sm text-light-secondary">
            {account.encryptedNotesVault ? 'Vault encrypted' : 'No vault yet'}
          </span>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface">
            12-Word Recovery Phrase (kept only by you)
          </span>
          <input
            type="text"
            value={phraseInput}
            onChange={(e) => setPhraseInput(e.target.value)}
            placeholder="Generate a phrase or paste your existing 12-word recovery phrase"
            className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-sm text-light-on-surface"
          />
        </label>

        <div className="flex flex-wrap gap-gutter-sm">
          <button
            type="button"
            onClick={handleGeneratePhrase}
            className="px-gutter-md py-2 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm hover:bg-light-secondary hover:text-light-on-secondary"
          >
            Generate Recovery Phrase
          </button>
          {generatedPhrase && (
            <button
              type="button"
              onClick={() => downloadRecoveryPhraseFile(generatedPhrase)}
              className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm"
            >
              Download Recovery File
            </button>
          )}
          <button
            type="button"
            disabled={vaultBusy}
            onClick={() => void handleEncryptNotes()}
            className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container disabled:opacity-60"
          >
            Encrypt My Study Notes
          </button>
          <button
            type="button"
            disabled={vaultBusy || !account.encryptedNotesVault}
            onClick={() => void handleDecryptNotes()}
            className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm disabled:opacity-50"
          >
            Test Decrypt Vault
          </button>
          <button
            type="button"
            disabled={vaultBusy}
            onClick={() => void handleRunProofTest()}
            className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm"
          >
            Run Ciphertext Self-Test
          </button>
        </div>

        {vaultStatus && (
          <p className="font-body text-body-sm text-on-success-container bg-success-container/60 rounded px-gutter-md py-gutter-sm">
            {vaultStatus}
          </p>
        )}
        {decryptedPreview && (
          <p className="font-body text-body-sm text-light-secondary bg-light-secondary-container/40 rounded px-gutter-md py-gutter-sm">
            {decryptedPreview}
          </p>
        )}
        {vaultError && (
          <p role="alert" className="font-body text-body-sm text-light-error bg-light-error-container/50 rounded px-gutter-md py-gutter-sm">
            {vaultError}
          </p>
        )}
        {proofResult && (
          <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-1 font-mono text-mono-sm">
            <span className="text-light-on-surface">
              Ciphertext preview: {proofResult.ciphertextPreview}
            </span>
            <span className="text-light-secondary">
              Plaintext leaked in ciphertext: {proofResult.plaintextLeaked ? 'YES (FAIL)' : 'NO (PASS)'} · Decryption round-trip: {proofResult.decryptedMatched ? 'MATCH (PASS)' : 'FAIL'}
            </span>
          </div>
        )}
      </article>

      {/* Export & Privacy Act Compliance */}
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-light-on-surface">
          Data Export &amp; Privacy (Privacy Act 1988 / APPs &amp; GDPR)
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Your study records belong to you. Export decrypted CSV or printable PDF summaries at any time. No third-party ad trackers or sensitive patient/health data are collected; API keys remain strictly server-side.
        </p>

        <div className="flex flex-wrap gap-gutter-sm">
          <button
            type="button"
            onClick={() => exportProgressAsCsv(email, account)}
            className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
          >
            Export Progress CSV
          </button>
          <button
            type="button"
            onClick={() => exportProgressAsPrintablePdf()}
            className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm"
          >
            Print / Save as PDF
          </button>
          {!wipeArmed ? (
            <button
              type="button"
              onClick={() => setWipeArmed(true)}
              className="px-gutter-md py-2 rounded border border-light-error/50 text-light-error font-label text-label-sm"
            >
              Delete All Study Data &amp; Keys
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onWipeLocalData();
                  setWipeArmed(false);
                  setGeneratedPhrase(null);
                  setPhraseInput('');
                  setVaultStatus('All local and synced cloud study data, notes, and keys cleared.');
                }}
                className="px-gutter-md py-2 rounded bg-light-error text-light-on-primary font-label text-label-sm"
              >
                Confirm Erase All Data
              </button>
              <button
                type="button"
                onClick={() => setWipeArmed(false)}
                className="px-3 py-2 font-label text-label-sm text-light-on-surface-variant"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </article>
    </section>
  );
}
