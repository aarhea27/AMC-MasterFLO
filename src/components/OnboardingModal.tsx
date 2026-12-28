import { useState } from 'react';
import type { OnboardingProfile } from '../types';

interface OnboardingModalProps {
  initialProfile: OnboardingProfile;
  onComplete: (profile: OnboardingProfile, startDiagnostic: boolean) => void;
  onClose: () => void;
}

export function OnboardingModal({
  initialProfile,
  onComplete,
  onClose,
}: OnboardingModalProps) {
  const [profile, setProfile] = useState<OnboardingProfile>(initialProfile);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 bg-light-primary/70 flex items-center justify-center p-gutter-md overflow-y-auto"
    >
      <article className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-md shadow-lg">
        <header className="flex flex-col gap-1">
          <p className="font-label text-label-sm text-light-secondary">Personalised Study Plan</p>
          <h2 id="onboarding-title" className="font-headline text-headline-md text-light-primary">
            Set up your AMC journey
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Used only to tailor your weekly study schedule. No sensitive health data is collected.
          </p>
        </header>

        <div className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">Exam Goal</span>
            <select
              value={profile.examGoal}
              onChange={(e) =>
                setProfile({ ...profile, examGoal: e.target.value as OnboardingProfile['examGoal'] })
              }
              className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
            >
              <option value="amc1">AMC Part 1 (MCQ) first</option>
              <option value="amc2">AMC Part 2 (Clinical OSCE)</option>
              <option value="both">Both AMC 1 &amp; AMC 2 pathway</option>
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">Target Exam Date</span>
              <input
                type="date"
                value={profile.examDate}
                onChange={(e) => setProfile({ ...profile, examDate: e.target.value })}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Study Hours / Week
              </span>
              <input
                type="number"
                min={2}
                max={60}
                value={profile.hoursPerWeek}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    hoursPerWeek: Math.max(2, Math.min(60, Number(e.target.value) || 12)),
                  })
                }
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-body-md text-light-on-surface tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">Prior Experience</span>
              <select
                value={profile.priorExperience}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    priorExperience: e.target.value as OnboardingProfile['priorExperience'],
                  })
                }
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
              >
                <option value="recent_grad">Recent medical graduate</option>
                <option value="clinical_practice">Currently in clinical practice</option>
                <option value="restarting">Returning after a break</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                English Proficiency (info only)
              </span>
              <select
                value={profile.englishProficiency}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    englishProficiency: e.target.value as OnboardingProfile['englishProficiency'],
                  })
                }
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
              >
                <option value="native">Native / Primary English</option>
                <option value="oet_b">OET Grade B achieved</option>
                <option value="ielts_7">IELTS 7+ achieved</option>
                <option value="preparing">Currently preparing</option>
              </select>
            </label>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-md py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low"
          >
            Skip for now
          </button>
          <button
            type="button"
            onClick={() => onComplete({ ...profile, completed: true }, false)}
            className="px-gutter-md py-2 rounded border border-light-secondary text-light-secondary font-label text-label-md hover:bg-light-secondary-container"
          >
            Save Plan
          </button>
          <button
            type="button"
            onClick={() => onComplete({ ...profile, completed: true }, true)}
            className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
          >
            Save &amp; Start Diagnostic
          </button>
        </footer>
      </article>
    </div>
  );
}
