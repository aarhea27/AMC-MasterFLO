import { useMemo, useState } from 'react';
import { REFERENCE_BOOKS } from '../data/books';
import { OSCE_STATIONS } from '../data/osceStations';
import { getCombinedBankQuestions } from '../data/expandedBank';
import {
  BIOSTATS_QUICK_REF,
  BLUE_BOOK_2009_TO_2026_UPDATES,
  BLUE_BOOK_CODES,
  BLUE_BOOK_EXAM_STRUCTURE,
  BLUE_BOOK_SYSTEMS,
  BLUE_BOOK_WORDING_GUIDE,
  EXPANDED_HANDBOOK_MODULES,
  KAPLAN_PAEDIATRICS_AU_MAP,
  MASTER_BOARDS_QUESTION_ARCHETYPES,
  MASTER_BOARDS_SECTIONS,
  MURTAGH_9_GUIDELINE_OVERRIDES,
  MURTAGH_9_OVERVIEW,
  RED_BOOK_10_DO_NOT_SCREEN,
  RED_BOOK_10_SCREENING_ROWS,
  SILVER_BOOK_5_INCONTINENCE,
  US_TO_AU_CONVERSIONS,
  WHITE_BOOK_5_CRISIS_LINES,
  WHITE_BOOK_5_FRAMEWORKS,
  WHITE_BOOK_5_KEY_FACTS,
  WHITE_BOOK_5_SEXUAL_ASSAULT_TIMELINE,
} from '../data/handbooksData';
import { QUESTION_PATTERNS } from '../data/questions';
import type { AccountProgress, RouteId } from '../types';
import { AuQuickToolsPanel } from './AuQuickToolsPanel';
import { ExamDemosAudioPanel } from './ExamDemosAudioPanel';
import { ReferenceLibraryView } from './ReferenceLibraryView';

interface BooksViewProps {
  account: AccountProgress;
  onNavigate: (route: RouteId) => void;
  onOpenTrack: (trackId: string, title: string, destination: 'qbank' | 'amc2') => void;
}

export function BooksView({ account, onNavigate, onOpenTrack }: BooksViewProps) {
  const [sectionTab, setSectionTab] = useState<'books' | 'library'>('books');
  const [query, setQuery] = useState('');
  const [showFramework, setShowFramework] = useState(false);
  const [handbookTab, setHandbookTab] = useState<
    | 'blue-book'
    | 'clinical-assessment'
    | 'talley-oconnor'
    | 'ranzcog'
    | 'master-boards'
    | 'red-book'
    | 'white-book'
    | 'silver-book'
    | 'pediatrics'
    | 'murtagh-9'
    | 'au-tools'
    | 'exam-demos'
  >('blue-book');

  const combinedQuestions = useMemo(() => {
    const generated = Array.isArray(account.generatedQuestions) ? account.generatedQuestions : [];
    return getCombinedBankQuestions(generated);
  }, [account.generatedQuestions]);

  const statsByTrack = useMemo(() => {
    const map: Record<string, { curated: number; generated: number; attempted: number }> = {};
    for (const book of REFERENCE_BOOKS) {
      map[book.id] = { curated: 0, generated: 0, attempted: 0 };
    }
    for (const q of combinedQuestions) {
      if (!map[q.trackId]) {
        map[q.trackId] = { curated: 0, generated: 0, attempted: 0 };
      }
      if (q.isGenerated) map[q.trackId].generated += 1;
      else map[q.trackId].curated += 1;
      if (account.answeredMap[q.id]) map[q.trackId].attempted += 1;
    }
    return map;
  }, [combinedQuestions, account.answeredMap]);

  const patternCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of QUESTION_PATTERNS) counts[p] = 0;
    for (const q of combinedQuestions) {
      counts[q.pattern] = (counts[q.pattern] ?? 0) + 1;
    }
    return counts;
  }, [combinedQuestions]);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return REFERENCE_BOOKS;
    return REFERENCE_BOOKS.filter((book) => {
      const haystack = `${book.searchKeywords} ${book.title} ${book.description} ${book.trackLabel}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [query]);

  const murtaghStats = statsByTrack.murtagh ?? { curated: 0, generated: 0, attempted: 0 };
  const murtaghTotal = murtaghStats.curated + murtaghStats.generated;
  const totalGenerated = (account.generatedQuestions ?? []).length;
  const totalCurated = combinedQuestions.length - totalGenerated;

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

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Reference Books QBank
            </h1>
            <p className="font-title text-body-md italic text-light-on-surface-variant max-w-prose">
              {totalCurated.toLocaleString()} live Australian MCQs across all 10 reference books, 11 AMC subjects, and 9 question patterns{totalGenerated > 0 ? `, plus ${totalGenerated} AI-fresh saved` : ''} — with on-demand non-repeating generation inside QBank.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-sm">
            {sectionTab === 'books' && (
              <label className="w-full md:w-72 flex flex-col gap-gutter-xs">
                <span className="sr-only">Filter reference books</span>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-title-lg text-light-on-surface-variant absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter books or guidelines..."
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none"
                  />
                </div>
              </label>
            )}
            <div className="inline-flex p-1 rounded border border-light-outline-variant bg-light-surface-container-low w-fit shrink-0">
              <button
                type="button"
                onClick={() => setSectionTab('books')}
                className={`px-3 py-1.5 rounded-sm font-label text-label-sm whitespace-nowrap ${
                  sectionTab === 'books'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                    : 'text-light-on-surface-variant'
                }`}
              >
                10 Reference Book Tracks
              </button>
              <button
                type="button"
                onClick={() => setSectionTab('library')}
                className={`px-3 py-1.5 rounded-sm font-label text-label-sm whitespace-nowrap ${
                  sectionTab === 'library'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                    : 'text-light-on-surface-variant'
                }`}
              >
                Offline Reference Library
              </button>
            </div>
          </div>
        </div>
      </header>

      {sectionTab === 'library' ? (
        <ReferenceLibraryView />
      ) : (
        <>

      {/* Featured Free Track: John Murtagh */}
      <article className="bg-light-surface-container-lowest border border-light-secondary rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
              FREE Track
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {murtaghStats.curated} curated
              {murtaghStats.generated > 0 ? ` + ${murtaghStats.generated} AI fresh` : ' • +AI Fresh'}
            </span>
          </div>
          <span className="font-label text-label-sm text-light-secondary tabular-nums">
            {murtaghStats.attempted} / {murtaghTotal} attempted
          </span>
        </header>

        <div className="flex flex-col gap-gutter-xs max-w-prose">
          <h2 className="font-headline text-headline-md text-light-primary">
            John Murtagh&apos;s General Practice (9th Edn)
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            5-question Safe Diagnostic Strategy, Red Flags &amp; Seven Masquerades
            (depression, diabetes, drugs, anaemia, thyroid, spinal dysfunction, UTI).
          </p>
        </div>

        <footer className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            onClick={() =>
              onOpenTrack('murtagh', "John Murtagh's GP — Diagnostic Drill", 'qbank')
            }
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              play_arrow
            </span>
            <span>Start Murtagh Track</span>
          </button>
          <button
            type="button"
            onClick={() => setShowFramework((prev) => !prev)}
            className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap"
          >
            <span>Preview Diagnostic Framework</span>
          </button>
        </footer>

        {showFramework && (
          <div className="bg-light-surface-container-low rounded p-gutter-md flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">
              Murtagh 5-Question Safe Diagnostic Strategy
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              1. Probability diagnosis • 2. Serious disorders not to be missed • 3.
              Pitfalls • 4. Seven masquerades • 5. Is the patient trying to tell me
              something else?
            </p>
          </div>
        )}
      </article>

      {/* AMC Question Pattern Coverage Matrix */}
      <section
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        aria-label="AMC question pattern coverage"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface">
            Question Pattern Coverage (All 9 AMC Formats)
          </h2>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {combinedQuestions.length} total loaded
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm">
          {QUESTION_PATTERNS.map((pat) => (
            <div
              key={pat}
              className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2 flex items-center justify-between gap-gutter-xs"
            >
              <span className="font-label text-label-sm text-light-on-surface truncate">
                {pat}
              </span>
              <span className="font-mono text-mono-sm text-light-secondary tabular-nums shrink-0">
                {patternCounts[pat] ?? 0}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Expanded Core Reference Handbooks (AMC Blue Book, Clinical Assessment, Talley & O'Connor, RANZCOG) */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Expanded Core Handbooks &amp; Clinical Frameworks
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Structured original modules updated to current Australian guidelines (eTG, RACGP Red Book, RANZCOG, RCH, ARC).
            </p>
          </div>
          <span className="font-mono text-[11px] text-light-primary">
            2009→2026 Verified Updates
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-light-outline-variant pb-2">
          {(
            [
              { id: 'blue-book', label: 'AMC Blue Book (S01–S21)' },
              { id: 'clinical-assessment', label: 'Clinical Assessment Checklists' },
              { id: 'talley-oconnor', label: "Talley & O'Connor Signs" },
              { id: 'ranzcog', label: 'RANZCOG O&G' },
              { id: 'master-boards', label: 'Master the Boards → AU' },
              { id: 'red-book', label: 'RACGP Red Book 10th' },
              { id: 'white-book', label: 'RACGP White Book 5th' },
              { id: 'silver-book', label: 'RACGP Silver Book 5th' },
              { id: 'pediatrics', label: 'Kaplan Paediatrics → AU' },
              { id: 'murtagh-9', label: 'John Murtagh 9th Edn' },
              { id: 'au-tools', label: 'AU Quick Tools' },
              { id: 'exam-demos', label: 'Exam Demos & Audio' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setHandbookTab(t.id)}
              className={`px-3 py-1.5 rounded-full font-label text-label-sm border transition-colors ${
                handbookTab === t.id
                  ? 'bg-light-primary text-light-on-primary border-light-primary'
                  : 'border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {handbookTab === 'au-tools' ? (
          <AuQuickToolsPanel />
        ) : handbookTab === 'exam-demos' ? (
          <ExamDemosAudioPanel />
        ) : handbookTab === 'blue-book' ? (
          <div className="flex flex-col gap-gutter-md">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm">
              <div className="p-3 rounded border border-light-outline-variant bg-light-surface-container-low">
                <p className="font-label text-label-sm text-light-primary mb-1.5">Patient Groups (PG1–PG5)</p>
                <ul className="flex flex-col gap-1 text-[12px] text-light-on-surface">
                  {BLUE_BOOK_CODES.patientGroups.map((pg) => (
                    <li key={pg.code}><strong>{pg.code}</strong>: {pg.label} ({pg.approxPct})</li>
                  ))}
                </ul>
              </div>
              <div className="p-3 rounded border border-light-outline-variant bg-light-surface-container-low">
                <p className="font-label text-label-sm text-light-primary mb-1.5">Clinician Tasks (CT1–CT3)</p>
                <ul className="flex flex-col gap-1 text-[12px] text-light-on-surface">
                  {BLUE_BOOK_CODES.clinicianTasks.map((ct) => (
                    <li key={ct.code}><strong>{ct.code}</strong>: {ct.label} ({ct.approxPct})</li>
                  ))}
                </ul>
              </div>
              <div className="p-3 rounded border border-light-outline-variant bg-light-surface-container-low">
                <p className="font-label text-label-sm text-light-primary mb-1.5">Function Codes (FA–FH)</p>
                <ul className="flex flex-col gap-0.5 text-[11px] text-light-on-surface">
                  {BLUE_BOOK_CODES.functionCodes.map((fc) => (
                    <li key={fc.code}><strong>{fc.code}</strong>: {fc.label}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-sm">
              <div className="lg:col-span-7 p-3 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-label text-label-sm text-light-primary">Blue Book 2009 Structure (805 pp / 821 PDF pp)</p>
                  <span className="font-mono text-[11px] text-light-on-surface-variant">No negative marking · Rasch IRT</span>
                </div>
                <p className="font-body text-[11px] text-light-on-surface-variant leading-relaxed">
                  {BLUE_BOOK_EXAM_STRUCTURE.scoringNote}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {BLUE_BOOK_EXAM_STRUCTURE.millersPyramid.map((step, idx) => (
                    <span key={step} className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-[11px]">
                      {idx + 1}. {step}
                    </span>
                  ))}
                </div>
                <ul className="divide-y divide-light-outline-variant text-[12px] text-light-on-surface">
                  {BLUE_BOOK_EXAM_STRUCTURE.sections.map((sec) => (
                    <li key={sec.section} className="py-1 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
                      <span><strong>{sec.section} · {sec.title}</strong> — <span className="text-light-on-surface-variant">{sec.notes}</span></span>
                      <span className="font-mono text-[11px] text-light-secondary shrink-0 tabular-nums">{sec.range}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5 p-3 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
                <p className="font-label text-label-sm text-light-primary">MCQ Wording Guide (Sec 4.7, pp. 673–674)</p>
                <table className="w-full text-left border-collapse text-[12px]">
                  <tbody className="divide-y divide-light-outline-variant">
                    {BLUE_BOOK_WORDING_GUIDE.map((w) => (
                      <tr key={w.term}>
                        <td className="py-1.5 pr-2 font-medium text-light-on-surface">{w.term}</td>
                        <td className="py-1.5 font-mono text-[11px] text-light-primary text-right tabular-nums whitespace-nowrap">{w.threshold}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="font-body text-[11px] text-light-on-surface-variant mt-auto">
                  {BLUE_BOOK_EXAM_STRUCTURE.editors}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-light-outline-variant rounded">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead className="bg-light-surface-container-low">
                  <tr>
                    <th className="p-2 font-label text-light-on-surface">Blue Book Topic</th>
                    <th className="p-2 font-label text-light-error">Legacy 2009 Note</th>
                    <th className="p-2 font-label text-light-primary">Current Australian Standard</th>
                    <th className="p-2 font-label text-light-on-surface-variant">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {BLUE_BOOK_2009_TO_2026_UPDATES.map((row) => (
                    <tr key={row.topic}>
                      <td className="p-2 font-semibold text-light-on-surface">{row.topic}</td>
                      <td className="p-2 text-light-on-surface-variant">{row.older2009Approach}</td>
                      <td className="p-2 text-light-on-surface">{row.currentAustralianStandard}</td>
                      <td className="p-2 font-mono text-[11px] text-light-secondary">{row.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {BLUE_BOOK_SYSTEMS.map((sys) => (
                <div key={sys.code} className="p-2.5 rounded border border-light-outline-variant bg-light-surface-container-low">
                  <p className="font-mono text-[11px] text-light-primary font-semibold">{sys.code} · {sys.subject}</p>
                  <p className="font-label text-label-sm text-light-on-surface">{sys.title}</p>
                  <p className="font-body text-[11px] text-light-on-surface-variant mt-0.5">{sys.highYieldFocus}</p>
                </div>
              ))}
            </div>
          </div>
        ) : handbookTab === 'master-boards' ? (
          <div className="flex flex-col gap-gutter-lg">
            {/* Red / White / Silver Book Australian Core Summaries */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm">
              {EXPANDED_HANDBOOK_MODULES.filter((m) => m.handbook === 'master-boards').map((mod) => (
                <article key={mod.id} className="p-gutter-md rounded-2xl border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-[11px] font-semibold">
                      {mod.code}
                    </span>
                    <span className="font-label text-[11px] text-light-on-surface-variant">{mod.guidelineRef}</span>
                  </div>
                  <h3 className="font-title text-title-sm text-light-on-surface">{mod.title}</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{mod.summary}</p>
                  <ul className="pl-4 list-disc text-[12px] text-light-on-surface flex flex-col gap-1">
                    {mod.keyPoints.map((kp) => (
                      <li key={kp}>{kp}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => onNavigate(mod.linkedRoute)}
                    className="mt-1 w-fit font-label text-label-sm text-light-primary hover:underline"
                  >
                    Open Linked Practice →
                  </button>
                </article>
              ))}
            </div>

            {/* 5 Clinical Reasoning Exam Archetypes */}
            <div className="flex flex-col gap-2">
              <h3 className="font-title text-title-md text-light-on-surface">
                5 Core Exam Question Archetypes (Conrad Fischer Reasoning Framework)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {MASTER_BOARDS_QUESTION_ARCHETYPES.map((a) => (
                  <div key={a.step} className="p-3 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1">
                    <span className="font-mono text-[11px] font-bold text-light-secondary">STEP {a.step}</span>
                    <p className="font-label text-label-sm text-light-on-surface">{a.questionStem}</p>
                    <p className="font-body text-[11px] text-light-on-surface-variant">{a.cognitiveFocus}</p>
                    <p className="font-body text-[11px] text-light-primary pt-1 border-t border-light-outline-variant/60 mt-auto">
                      Tip: {a.examTip}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Critical US → Australian Guideline Conversion Table */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-title text-title-md text-light-on-surface">
                  Critical US → Australian Guideline Conversions
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-streak-container text-on-streak-container font-label text-[11px] font-semibold">
                  Must-Know AMC Trap Alerts
                </span>
              </div>
              <div className="overflow-x-auto border border-light-outline-variant rounded-xl">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead className="bg-light-surface-container-low">
                    <tr>
                      <th className="p-2.5 font-label text-light-on-surface">Clinical Topic</th>
                      <th className="p-2.5 font-label text-light-error">US Textbook Habit (Avoid on AMC)</th>
                      <th className="p-2.5 font-label text-light-primary">Current Australian Standard</th>
                      <th className="p-2.5 font-label text-light-on-surface-variant">AU Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {US_TO_AU_CONVERSIONS.map((row) => (
                      <tr key={row.topic}>
                        <td className="p-2.5 font-semibold text-light-on-surface">{row.topic}</td>
                        <td className="p-2.5 text-light-on-surface-variant">{row.usTextHabit}</td>
                        <td className="p-2.5 text-light-on-surface">{row.australianStandard}</td>
                        <td className="p-2.5 font-mono text-[11px] text-light-secondary">{row.auSource}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Biostatistics & Epidemiology Quick-Ref */}
            <div className="flex flex-col gap-2">
              <h3 className="font-title text-title-md text-light-on-surface">
                Biostatistics &amp; Epidemiology High-Yield Sheet
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {BIOSTATS_QUICK_REF.map((item) => (
                  <div key={item.term} className="p-3 rounded-xl border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">{item.term}</span>
                    <span className="font-mono text-[11px] text-light-primary font-semibold">{item.formula}</span>
                    <p className="font-body text-[12px] text-light-on-surface">{item.meaning}</p>
                    <p className="font-body text-[11px] text-light-error mt-auto pt-1">Trap: {item.trap}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 15-Section Mapping to AMC Subjects */}
            <div className="flex flex-col gap-2">
              <h3 className="font-title text-title-md text-light-on-surface">
                15 Master the Boards Sections → AMC Subject Map
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {MASTER_BOARDS_SECTIONS.map((s) => (
                  <div key={s.section} className="p-2.5 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest">
                    <p className="font-mono text-[11px] text-light-secondary font-semibold">SEC {s.section} · {s.amcSubject}</p>
                    <p className="font-label text-label-sm text-light-on-surface">{s.title}</p>
                    <p className="font-body text-[11px] text-light-on-surface-variant mt-0.5">{s.highYieldFocus}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : handbookTab === 'red-book' ? (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-2 border-b border-light-outline-variant">
              <div>
                <h3 className="font-display text-title-lg text-light-primary">
                  RACGP Red Book — 10th Edition
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Guidelines for preventive activities in general practice (Last updated 01 08 2025 · NIP table 27/07/2026 · 377 pp).
                </p>
              </div>
              <span className="font-mono text-[11px] text-light-secondary tabular-nums whitespace-nowrap">
                6 National Screening Programs
              </span>
            </div>

            <div className="overflow-x-auto border border-light-outline-variant rounded-md">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead className="bg-light-surface-container-low">
                  <tr>
                    <th className="p-2.5 font-label text-light-on-surface">Program</th>
                    <th className="p-2.5 font-label text-light-on-surface whitespace-nowrap">Target Age</th>
                    <th className="p-2.5 font-label text-light-primary">Modality &amp; Interval</th>
                    <th className="p-2.5 font-label text-light-on-surface">Key Rules &amp; AMC Traps</th>
                    <th className="p-2.5 font-label text-light-on-surface-variant whitespace-nowrap">Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {RED_BOOK_10_SCREENING_ROWS.map((row) => (
                    <tr key={row.program} className="align-top">
                      <td className="p-2.5 font-semibold text-light-on-surface">{row.program}</td>
                      <td className="p-2.5 font-mono text-[11px] text-light-secondary tabular-nums whitespace-nowrap">{row.targetAge}</td>
                      <td className="p-2.5 text-light-on-surface">{row.modalityAndInterval}</td>
                      <td className="p-2.5 text-light-on-surface-variant">{row.keyRulesAndTraps}</td>
                      <td className="p-2.5 font-mono text-[11px] text-light-on-surface-variant whitespace-nowrap tabular-nums">{row.pages}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
              <h4 className="font-display text-title-sm text-light-error">
                Do NOT Screen (Average-Risk Asymptomatic Adults)
              </h4>
              <ul className="pl-4 list-disc text-[12px] text-light-on-surface grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
                {RED_BOOK_10_DO_NOT_SCREEN.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : handbookTab === 'white-book' ? (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-2 border-b border-light-outline-variant">
              <div>
                <h3 className="font-display text-title-lg text-light-primary">
                  RACGP White Book — 5th Edition
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Abuse and violence: working with our patients in general practice ({WHITE_BOOK_5_KEY_FACTS.updatedDate}).
                </p>
              </div>
              <span className="font-mono text-[11px] text-light-secondary whitespace-nowrap">
                Emergency: 000 · 1800RESPECT
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm">
              <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
                <span className="font-label text-[11px] uppercase tracking-wide text-light-error">Strangulation Risk</span>
                <p className="font-body text-[12px] text-light-on-surface tabular-nums">{WHITE_BOOK_5_KEY_FACTS.strangulationRisk}</p>
              </div>
              <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
                <span className="font-label text-[11px] uppercase tracking-wide text-light-error">Separation Window</span>
                <p className="font-body text-[12px] text-light-on-surface tabular-nums">{WHITE_BOOK_5_KEY_FACTS.separationRisk}</p>
              </div>
              <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
                <span className="font-label text-[11px] uppercase tracking-wide text-light-primary">Mandatory Reporting</span>
                <p className="font-body text-[12px] text-light-on-surface tabular-nums">{WHITE_BOOK_5_KEY_FACTS.mandatoryReporting}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="font-display text-title-md text-light-on-surface">
                Core Trauma-Informed Frameworks
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
                {WHITE_BOOK_5_FRAMEWORKS.map((fw) => (
                  <div key={fw.name} className="p-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1">
                    <p className="font-label text-label-sm text-light-primary">{fw.name}</p>
                    <p className="font-body text-[12px] font-medium text-light-on-surface">{fw.acronymOrSteps}</p>
                    <p className="font-body text-[11px] text-light-on-surface-variant">{fw.clinicalUse}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="font-display text-title-md text-light-on-surface">
                Sexual Assault Forensic &amp; Clinical Timeframes
              </h4>
              <div className="overflow-x-auto border border-light-outline-variant rounded-md">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead className="bg-light-surface-container-low">
                    <tr>
                      <th className="p-2.5 font-label text-light-on-surface">Intervention</th>
                      <th className="p-2.5 font-label text-light-primary whitespace-nowrap">Time Window</th>
                      <th className="p-2.5 font-label text-light-on-surface">Clinical Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {WHITE_BOOK_5_SEXUAL_ASSAULT_TIMELINE.map((row) => (
                      <tr key={row.intervention}>
                        <td className="p-2.5 font-semibold text-light-on-surface">{row.intervention}</td>
                        <td className="p-2.5 font-mono text-[11px] text-light-secondary tabular-nums whitespace-nowrap">{row.window}</td>
                        <td className="p-2.5 text-light-on-surface-variant">{row.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="font-display text-title-md text-light-on-surface">
                Australian Crisis &amp; Referral Lines
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {WHITE_BOOK_5_CRISIS_LINES.map((line) => (
                  <div key={line.service} className="p-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-low flex items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-label text-[12px] text-light-on-surface truncate">{line.service}</p>
                      <p className="font-body text-[11px] text-light-on-surface-variant truncate">{line.scope}</p>
                    </div>
                    <span className="font-mono text-[12px] font-semibold text-light-primary tabular-nums whitespace-nowrap">
                      {line.number}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : handbookTab === 'silver-book' ? (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-2 border-b border-light-outline-variant">
              <div>
                <h3 className="font-display text-title-lg text-light-primary">
                  RACGP Silver Book — 5th Edition (Part A: Urinary Incontinence)
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Aged care clinical guide (pp. 1–9). Note: Box 1 p. 4 explicitly specifies <strong>DIPPERS</strong> (not DIAPPERS).
                </p>
              </div>
              <span className="font-mono text-[11px] text-light-secondary tabular-nums whitespace-nowrap">
                Helpline: 1800 330 066
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
                <h4 className="font-display text-title-sm text-light-primary">
                  Box 1: DIPPERS Reversible Causes (Grade B)
                </h4>
                <ul className="flex flex-col gap-1 text-[12px] text-light-on-surface">
                  {SILVER_BOOK_5_INCONTINENCE.dippersMnemonic.map((item, idx) => (
                    <li key={`${item.letter}-${idx}`} className="flex gap-2">
                      <span className="font-mono font-bold text-light-primary w-4 shrink-0">{item.letter}</span>
                      <span>{item.cause}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
                <h4 className="font-display text-title-sm text-light-on-surface">
                  Australian Epidemiology &amp; Impact
                </h4>
                <ul className="pl-4 list-disc flex flex-col gap-1 text-[12px] text-light-on-surface tabular-nums">
                  {SILVER_BOOK_5_INCONTINENCE.epidemiology.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="font-display text-title-md text-light-on-surface">
                5-Step Clinical Assessment
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {SILVER_BOOK_5_INCONTINENCE.fiveStepWorkup.map((s) => (
                  <div key={s.step} className="p-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-1">
                    <span className="font-mono text-[11px] font-semibold text-light-secondary tabular-nums">STEP {s.step}</span>
                    <p className="font-label text-label-sm text-light-on-surface">{s.label}</p>
                    <p className="font-body text-[11px] text-light-on-surface-variant">{s.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="font-display text-title-md text-light-on-surface">
                Incontinence Subtypes
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {SILVER_BOOK_5_INCONTINENCE.subtypes.map((sub) => (
                  <div key={sub.name} className="p-3 rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
                    <p className="font-label text-label-sm text-light-primary">{sub.name}</p>
                    <p className="font-body text-[11px] text-light-on-surface-variant">{sub.mechanism}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto border border-light-outline-variant rounded-md">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead className="bg-light-surface-container-low">
                  <tr>
                    <th className="p-2.5 font-label text-light-on-surface">Medication</th>
                    <th className="p-2.5 font-label text-light-primary whitespace-nowrap">PBS / Indication Status</th>
                    <th className="p-2.5 font-label text-light-on-surface">Geriatric Prescribing Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {SILVER_BOOK_5_INCONTINENCE.pharmacotherapy.map((p) => (
                    <tr key={p.drug}>
                      <td className="p-2.5 font-semibold text-light-on-surface whitespace-nowrap">{p.drug}</td>
                      <td className="p-2.5 font-mono text-[11px] text-light-secondary whitespace-nowrap">{p.status}</td>
                      <td className="p-2.5 text-light-on-surface-variant">{p.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low">
              <h4 className="font-display text-title-sm text-light-on-surface mb-1.5">
                Bladder Drainage, Subsidies &amp; Specialist Referral
              </h4>
              <ul className="pl-4 list-disc text-[12px] text-light-on-surface flex flex-col gap-1">
                {SILVER_BOOK_5_INCONTINENCE.drainageAndSupport.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : handbookTab === 'pediatrics' ? (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-2 border-b border-light-outline-variant">
              <div>
                <h3 className="font-display text-title-lg text-light-primary">
                  Kaplan Step 2 Pediatrics → Australian RCH &amp; NIP Conversions
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  261-page, 23-chapter high-yield paediatric map with mandatory US-to-Australian guideline overrides for AMC exams.
                </p>
              </div>
              <span className="font-mono text-[11px] text-light-error whitespace-nowrap">
                Replace 2014 US CDC w/ AU NIP
              </span>
            </div>

            <div className="overflow-x-auto border border-light-outline-variant rounded-md">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead className="bg-light-surface-container-low">
                  <tr>
                    <th className="p-2.5 font-label text-light-on-surface whitespace-nowrap">System Domain</th>
                    <th className="p-2.5 font-label text-light-on-surface">High-Yield Kaplan Topics</th>
                    <th className="p-2.5 font-label text-light-primary">Mandatory Australian Standard (RCH / NIP / eTG)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {KAPLAN_PAEDIATRICS_AU_MAP.map((row) => (
                    <tr key={row.domain} className="align-top">
                      <td className="p-2.5 font-semibold text-light-on-surface whitespace-nowrap">{row.domain}</td>
                      <td className="p-2.5 text-light-on-surface-variant">{row.coreKaplanTopics}</td>
                      <td className="p-2.5 text-light-on-surface">{row.auGuidelineOrConversion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : handbookTab === 'murtagh-9' ? (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-2 border-b border-light-outline-variant">
              <div>
                <h3 className="font-display text-title-lg text-light-primary">
                  John Murtagh&apos;s General Practice — 9th Edition (2025)
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {MURTAGH_9_OVERVIEW.meta}
                </p>
              </div>
              <span className="font-mono text-[11px] text-light-secondary tabular-nums whitespace-nowrap">
                12 Parts · 128 Chapters
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
                <h4 className="font-display text-title-sm text-light-primary">
                  Safe Diagnostic Model (Ch 9, Table 9.1)
                </h4>
                <ol className="flex flex-col gap-1.5 text-[12px] text-light-on-surface">
                  {MURTAGH_9_OVERVIEW.safeDiagnosticModel.map((s) => (
                    <li key={s.step} className="flex gap-2">
                      <span className="font-mono font-bold text-light-primary w-4 shrink-0 tabular-nums">
                        {s.step}.
                      </span>
                      <span>
                        <strong>{s.label}:</strong>{' '}
                        <span className="text-light-on-surface-variant">{s.detail}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
                <h4 className="font-display text-title-sm text-light-primary">
                  PROMPT Consultation Acronym (Ch 9, p. 73)
                </h4>
                <ul className="flex flex-col gap-1.5 text-[12px] text-light-on-surface">
                  {MURTAGH_9_OVERVIEW.promptAcronym.map((item, idx) => (
                    <li key={`${item.letter}-${idx}`} className="flex gap-2">
                      <span className="font-mono font-bold text-light-primary w-4 shrink-0">
                        {item.letter}
                      </span>
                      <span>{item.meaning}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-2">
                <h4 className="font-display text-title-sm text-light-primary">
                  7 Primary Masquerades (Table 9.4)
                </h4>
                <ul className="pl-4 list-disc text-[12px] text-light-on-surface flex flex-col gap-1">
                  {MURTAGH_9_OVERVIEW.primaryMasquerades.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
              <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-2">
                <h4 className="font-display text-title-sm text-light-primary">
                  7 Other Masquerades (Table 9.5)
                </h4>
                <ul className="pl-4 list-disc text-[12px] text-light-on-surface flex flex-col gap-1">
                  {MURTAGH_9_OVERVIEW.otherMasquerades.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="font-display text-title-md text-light-error">
                Critical Guideline Discrepancies Inside Murtagh 9th (Override for AMC)
              </h4>
              <div className="overflow-x-auto border border-light-outline-variant rounded-md">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead className="bg-light-surface-container-low">
                    <tr>
                      <th className="p-2.5 font-label text-light-on-surface whitespace-nowrap">Topic</th>
                      <th className="p-2.5 font-label text-light-error">Murtagh 9th Note</th>
                      <th className="p-2.5 font-label text-light-primary">Current Australian Override</th>
                      <th className="p-2.5 font-label text-light-on-surface-variant whitespace-nowrap">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {MURTAGH_9_GUIDELINE_OVERRIDES.map((row) => (
                      <tr key={row.topic} className="align-top">
                        <td className="p-2.5 font-semibold text-light-on-surface whitespace-nowrap">{row.topic}</td>
                        <td className="p-2.5 text-light-on-surface-variant">{row.murtaghNote}</td>
                        <td className="p-2.5 text-light-on-surface">{row.currentAuOverride}</td>
                        <td className="p-2.5 font-mono text-[11px] text-light-secondary whitespace-nowrap">{row.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
              {MURTAGH_9_OVERVIEW.clinicalRules.map((rule) => (
                <div key={rule.title} className="p-3 rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-1">
                  <p className="font-label text-label-sm text-light-primary">{rule.title}</p>
                  <p className="font-body text-[12px] text-light-on-surface-variant">{rule.detail}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="font-display text-title-md text-light-on-surface">
                12-Part / 128-Chapter Structure Map
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {MURTAGH_9_OVERVIEW.parts.map((p) => (
                  <div key={p.part} className="p-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
                    <p className="font-mono text-[11px] text-light-secondary font-semibold tabular-nums">
                      {p.part} · {p.chapters}
                    </p>
                    <p className="font-label text-label-sm text-light-on-surface">{p.title}</p>
                    <p className="font-body text-[11px] text-light-on-surface-variant mt-0.5">{p.highYieldFocus}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
            {EXPANDED_HANDBOOK_MODULES.filter((m) => m.handbook === handbookTab).map((mod) => (
              <article key={mod.id} className="p-gutter-md rounded-2xl border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-light-primary">{mod.code} · {mod.subject}</span>
                  <span className="font-label text-[11px] text-light-on-surface-variant">{mod.guidelineRef}</span>
                </div>
                <h3 className="font-title text-title-sm text-light-on-surface">{mod.title}</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">{mod.summary}</p>
                <ul className="pl-4 list-disc text-[12px] text-light-on-surface flex flex-col gap-1">
                  {mod.keyPoints.map((kp) => (
                    <li key={kp}>{kp}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => onNavigate(mod.linkedRoute)}
                  className="mt-1 w-fit font-label text-label-sm text-light-primary hover:underline"
                >
                  Open Linked Practice →
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* All 10 Reference Book Tracks */}
      <section
        className="flex flex-col gap-gutter-md"
        aria-label="All 10 reference book tracks"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-lg text-light-on-surface">
            All 10 Reference Book Tracks
          </h2>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {filteredBooks.length} {filteredBooks.length === 1 ? 'track' : 'tracks'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 items-stretch gap-gutter-md">
          {filteredBooks.map((book) => {
            const st = statsByTrack[book.id] ?? { curated: 0, generated: 0, attempted: 0 };
            const trackTotal = st.curated + st.generated;
            const isOsceTrack = book.destination === 'amc2';
            return (
              <article
                key={book.id}
                className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span
                      className={`font-label text-label-sm ${
                        book.featured
                          ? 'text-light-secondary'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      {book.trackLabel}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {st.curated} curated
                      {st.generated > 0 ? ` + ${st.generated} AI` : ''}
                      {isOsceTrack ? ` • ${OSCE_STATIONS.length} OSCE` : ''}
                    </span>
                  </div>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {book.title}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {book.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex flex-wrap items-center gap-gutter-md">
                    <button
                      type="button"
                      onClick={() => onOpenTrack(book.id, book.title, book.destination)}
                      className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline w-fit"
                    >
                      <span>{book.ctaLabel}</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                    {isOsceTrack && (
                      <button
                        type="button"
                        onClick={() => onOpenTrack(book.id, book.title, 'qbank')}
                        className="font-label text-label-sm text-light-secondary hover:underline w-fit"
                      >
                        Practice OSCE MCQs
                      </button>
                    )}
                  </div>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {st.attempted}/{trackTotal} done
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>
        </>
      )}
    </div>
  );
}
