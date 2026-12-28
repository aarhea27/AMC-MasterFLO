import { useMemo, useState } from 'react';
import {
  AMC_BLUEPRINT_SPECS,
  AMC_BLUEPRINT_TARGET_TOTAL,
  AMC_RESERVE_TARGET_TOTAL,
  enrichAllQuestions,
  validateImportBatch,
  VERIFIED_AMC_EXAM_FACTS,
} from '../data/blueprint';
import { getCombinedBankQuestions } from '../data/expandedBank';
import { FLASHCARDS } from '../data/flashcards';
import { MOCK_EXAMS, SUBJECT_MOCK_EXAMS } from '../data/mocks';
import { OSCE_STATIONS } from '../data/osceStations';
import type { AccountProgress, RouteId } from '../types';

interface ProjectDetailsViewProps {
  account?: AccountProgress;
  onNavigate: (route: RouteId) => void;
}

const SAMPLE_IMPORT_JSON = JSON.stringify(
  [
    {
      id: 'q-sample-import-1',
      trackId: 'murtagh',
      specialty: 'Medicine',
      pattern: 'Management',
      guideline: 'eTG Complete 2025',
      stem: 'A 58-year-old man presents in a suburban Melbourne clinic with newly diagnosed hypertension (154/96 mmHg on ambulatory monitoring) and type 2 diabetes with microalbuminuria (ACR 6.4 mg/mmol).',
      leadIn: 'Which first-line antihypertensive is most appropriate according to Australian guidelines?',
      options: [
        { letter: 'A', text: 'Perindopril 5 mg orally daily' },
        { letter: 'B', text: 'Atenolol 50 mg orally daily' },
        { letter: 'C', text: 'Furosemide 40 mg orally daily' },
        { letter: 'D', text: 'Methyldopa 250 mg orally twice daily' },
        { letter: 'E', text: 'Hydralazine 25 mg orally twice daily' },
      ],
      correctOption: 'A',
      rationaleTitle: 'ACE inhibitor first-line for diabetic albuminuria',
      rationaleBody: 'Perindopril provides renal protection and lowers albuminuria in type 2 diabetes.',
      rationalePoints: [
        { drugOrOption: 'B', explanation: 'Beta-blockers are not first-line uncomplicated hypertension therapy.' },
      ],
    },
  ],
  null,
  2
);

export function ProjectDetailsView({ account, onNavigate }: ProjectDetailsViewProps) {
  const [importJson, setImportJson] = useState(SAMPLE_IMPORT_JSON);
  const [validationResult, setValidationResult] = useState<ReturnType<typeof validateImportBatch> | null>(null);

  const liveCountsBySubject = useMemo(() => {
    const generated = account?.generatedQuestions ?? [];
    const enriched = enrichAllQuestions(getCombinedBankQuestions(generated));
    const map: Record<string, number> = {};
    for (const q of enriched) {
      map[q.subject] = (map[q.subject] ?? 0) + 1;
    }
    return { map, total: enriched.length };
  }, [account?.generatedQuestions]);

  const feedbackQueue = account?.feedbackReports ?? [];
  const amc1 = VERIFIED_AMC_EXAM_FACTS.amc1;
  const amc2 = VERIFIED_AMC_EXAM_FACTS.amc2;

  const handleValidateBatch = () => {
    setValidationResult(validateImportBatch(importJson));
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      <header className="flex flex-col gap-gutter-sm">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-secondary hover:underline w-fit"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Dashboard</span>
        </button>
        <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
          About AMC MasterFLO, Verified Exam Specs &amp; Governance
        </h1>
        <p className="font-title text-body-md italic text-light-on-surface-variant max-w-prose">
          Independent Australian Medical Council (AMC 1 &amp; AMC 2) preparation platform. Not affiliated with, endorsed by, or sponsored by the AMC.
        </p>
      </header>

      {/* Verified Exam Formats from amc.org.au */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md" aria-label="Verified AMC exam format">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-light-primary">{amc1.title}</h2>
            <span className="font-mono text-mono-sm text-light-secondary">
              Verified {VERIFIED_AMC_EXAM_FACTS.verifiedAt}
            </span>
          </div>
          <ul className="pl-gutter-md list-disc font-body text-body-sm text-light-on-surface-variant flex flex-col gap-1">
            <li>{amc1.totalQuestions} single-best-answer MCQs ({amc1.optionsCount} options, A–E)</li>
            <li>{amc1.durationMinutes} minutes (3.5 hrs · {amc1.secondsPerQuestion}s per item)</li>
            <li>{amc1.navigationRule}</li>
            <li>{amc1.passScale}</li>
            <li>Standard: {amc1.standard}</li>
          </ul>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-light-primary">{amc2.title}</h2>
            <span className="font-mono text-mono-sm text-light-secondary">
              Verified {VERIFIED_AMC_EXAM_FACTS.verifiedAt}
            </span>
          </div>
          <ul className="pl-gutter-md list-disc font-body text-body-sm text-light-on-surface-variant flex flex-col gap-1">
            <li>{amc2.totalStations} stations total: {amc2.assessedStations} assessed ({amc2.scoredStations} scored + {amc2.pilotStations} pilot) &amp; {amc2.restStations} rest</li>
            <li>{amc2.readingMinutes} min reading + {amc2.assessmentMinutes} min assessment per station</li>
            <li>{amc2.globalScale}</li>
            <li>Overall pass mark: {amc2.passMark}</li>
          </ul>
        </article>
      </section>

      {/* Honest Launch Count & 6,000-Q Blueprint Target Table */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              11-Subject Content Blueprint Map ({AMC_BLUEPRINT_TARGET_TOTAL.toLocaleString()} Target + 10% Reserve)
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant max-w-prose">
              Showing live counts across all 11 subjects alongside target capacity ({(AMC_BLUEPRINT_TARGET_TOTAL + AMC_RESERVE_TARGET_TOTAL).toLocaleString()} including replacement reserve). Expanded drill items carry guideline provenance and can be upgraded with externally reviewed JSON batches below.
            </p>
          </div>
          <span className="font-mono text-mono-sm text-light-primary tabular-nums">
            Live: {liveCountsBySubject.total.toLocaleString()} MCQs · {OSCE_STATIONS.length} OSCE · {FLASHCARDS.length} Cards · {MOCK_EXAMS.length + SUBJECT_MOCK_EXAMS.length} Mocks ({SUBJECT_MOCK_EXAMS.length} subject + {MOCK_EXAMS.length} mixed)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-body text-body-sm">
            <thead>
              <tr className="border-b border-light-outline-variant text-light-on-surface-variant font-label text-label-sm">
                <th className="py-2 pr-4">Subject</th>
                <th className="py-2 pr-4">Weight</th>
                <th className="py-2 pr-4">Target</th>
                <th className="py-2 pr-4">10% Reserve</th>
                <th className="py-2 pr-4">Live Count</th>
                <th className="py-2">Gap Flag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {AMC_BLUEPRINT_SPECS.map((spec) => {
                const live = liveCountsBySubject.map[spec.subject] ?? 0;
                const gap = Math.max(0, spec.targetQuestions - live);
                return (
                  <tr key={spec.subject}>
                    <td className="py-2.5 pr-4 font-label text-label-sm text-light-on-surface">
                      {spec.subject}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-mono-sm tabular-nums">{spec.weightPct}%</td>
                    <td className="py-2.5 pr-4 font-mono text-mono-sm tabular-nums">{spec.targetQuestions}</td>
                    <td className="py-2.5 pr-4 font-mono text-mono-sm tabular-nums">+{spec.reserveQuestions}</td>
                    <td className="py-2.5 pr-4 font-mono text-mono-sm text-light-primary tabular-nums">{live}</td>
                    <td className="py-2.5 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {gap > 0 ? `-${gap} pending import` : 'Complete'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* JSON Batch Import Validator */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div>
          <h2 className="font-title text-title-md text-light-on-surface">
            Editorial Pipeline: JSON Batch Import Validator
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Checks incoming clinician-reviewed batches for 5 options (A–E), valid correct option, Australian guideline citation, and explanation fields before publishing. Workflow: drafted → clinician-reviewed → guideline-verified → published.
          </p>
        </div>

        <textarea
          rows={8}
          value={importJson}
          onChange={(e) => setImportJson(e.target.value)}
          className="w-full rounded border border-light-outline-variant bg-light-surface-container-low p-3 font-mono text-mono-sm text-light-on-surface"
          aria-label="JSON question batch to validate"
        />

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleValidateBatch}
            className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
          >
            Validate Batch Schema
          </button>
          {validationResult && (
            <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
              Valid: {validationResult.validCount} · Invalid: {Math.max(0, validationResult.total - validationResult.validCount)}
            </span>
          )}
        </div>

        {validationResult && validationResult.errors.length > 0 && (
          <ul className="rounded bg-light-error-container/50 p-gutter-md pl-gutter-lg list-disc font-body text-body-sm text-light-error">
            {validationResult.errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        )}
      </section>

      {/* Feedback 48h Triage Queue */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-title text-title-md text-light-on-surface">
            Question Feedback Queue (48-Hour Triage SLA)
          </h2>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {feedbackQueue.length} submitted
          </span>
        </div>
        {feedbackQueue.length === 0 ? (
          <p className="font-body text-body-sm italic text-light-on-surface-variant">
            No feedback reports submitted yet. Use “Report issue” inside any QBank question to flag clinical errors or outdated guidelines.
          </p>
        ) : (
          <ul className="divide-y divide-light-outline-variant">
            {feedbackQueue.map((r) => (
              <li key={r.id} className="py-2 flex flex-col gap-0.5 font-body text-body-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface">
                    {r.questionLabel} ({r.category.replace('_', ' ')})
                  </span>
                  <span className="font-mono text-mono-sm text-light-secondary">{r.status}</span>
                </div>
                <p className="text-light-on-surface-variant">{r.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Phase 1–8 Readiness & Release Checklists */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md" aria-label="Architecture and release readiness">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-2">
          <h2 className="font-title text-title-md text-light-on-surface">
            Security, Threat Model &amp; Responsible Disclosure
          </h2>
          <ul className="pl-gutter-md list-disc font-body text-body-sm text-light-on-surface-variant flex flex-col gap-1">
            <li>Server-side AI proxy routes (`/api/*`) keep Gemini keys off the client bundle.</li>
            <li>Verified Firebase Auth sessions &amp; strict Firestore owner-only security rules.</li>
            <li>Client-side Web Crypto AES-256-GCM note encryption with 12-word recovery phrase.</li>
            <li>Report vulnerabilities responsibly via your workspace administrator before public release.</li>
          </ul>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-2">
          <h2 className="font-title text-title-md text-light-on-surface">
            Platform, Accessibility &amp; Store Checklist
          </h2>
          <ul className="pl-gutter-md list-disc font-body text-body-sm text-light-on-surface-variant flex flex-col gap-1">
            <li>Netlify SPA + serverless functions configured (`netlify.toml`, `netlify/functions/api.ts`).</li>
            <li>PWA installable offline shell with service worker cache &amp; dynamic text scaling.</li>
            <li>WCAG 2.2 AA semantic landmarks, dark mode tokens, reduced motion &amp; video captions.</li>
            <li>Ready for future Capacitor iOS HIG / Android Material 3 packaging &amp; clinician pool growth.</li>
          </ul>
        </article>
      </section>
    </div>
  );
}
