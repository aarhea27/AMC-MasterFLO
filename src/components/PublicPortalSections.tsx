import { useMemo, useState } from 'react';
import { REFERENCE_BOOKS } from '../data/books';
import {
  BLUE_BOOK_2009_TO_2026_UPDATES,
  BLUE_BOOK_CODES,
  BLUE_BOOK_SYSTEMS,
  BLUE_BOOK_WORDING_GUIDE,
  MURTAGH_9_OVERVIEW,
  OFFICIAL_AMC_CAT_WEIGHTAGES,
  RED_BOOK_10_DO_NOT_SCREEN,
  RED_BOOK_10_SCREENING_ROWS,
  SILVER_BOOK_5_INCONTINENCE,
} from '../data/handbooksData';
import { OSCE_STATIONS } from '../data/osceStations';

interface ActionProps {
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

export function PublicCurriculumView({ onOpenAuth }: ActionProps) {
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [query, setQuery] = useState('');

  const subjects = useMemo(() => {
    const uniq = Array.from(new Set(BLUE_BOOK_SYSTEMS.map((s) => s.subject)));
    return ['All', ...uniq];
  }, []);

  const filteredSystems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BLUE_BOOK_SYSTEMS.filter((sys) => {
      const matchSubject = subjectFilter === 'All' || sys.subject === subjectFilter;
      const matchQuery =
        !q ||
        sys.code.toLowerCase().includes(q) ||
        sys.title.toLowerCase().includes(q) ||
        sys.subject.toLowerCase().includes(q) ||
        sys.highYieldFocus.toLowerCase().includes(q);
      return matchSubject && matchQuery;
    });
  }, [subjectFilter, query]);

  return (
    <div className="py-10 lg:py-14 flex flex-col gap-12">
      <header className="flex flex-col gap-3 max-w-3xl">
        <p className="font-body text-body-sm text-light-secondary">
          AMC Part 1 CAT Syllabus · 21 Systems · Blueprint Weighted
        </p>
        <h1 className="font-display text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] font-medium text-light-primary text-balance">
          Official exam blueprint &amp; complete 21-system syllabus.
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
          Every question in AMC MasterFLO is mapped directly to the AMC CAT historical blueprint,
          Patient Groups (PG1–PG5), Clinician Tasks (CT1–CT3), and Function Codes (FA–FH).
        </p>
      </header>

      {/* Proportional Blueprint Weighting */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[1.45rem] font-medium text-light-primary">
            Blueprint weighting (100%)
          </h2>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            6 core domains · 150 CAT items (120 scored + 30 pilot)
          </span>
        </div>

        <div className="w-full h-3 rounded-full overflow-hidden flex bg-light-surface-container-low">
          {OFFICIAL_AMC_CAT_WEIGHTAGES.map((b, i) => {
            const shades = [
              'bg-[#2E6471]',
              'bg-[#3F7B89]',
              'bg-[#56919E]',
              'bg-[#73A7B2]',
              'bg-[#92BCC5]',
              'bg-[#B5D2D8]',
            ];
            return (
              <div
                key={b.id}
                style={{ width: `${b.weightPct}%` }}
                className={shades[i % shades.length]}
                title={`${b.label}: ${b.weightPct}%`}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6 pt-2 border-t border-light-outline-variant">
          {OFFICIAL_AMC_CAT_WEIGHTAGES.map((bucket) => (
            <div key={bucket.id} className="flex flex-col gap-1.5 pt-2">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-label text-label-lg text-light-on-surface">{bucket.label}</h3>
                <span className="font-display text-[1.4rem] font-medium text-light-primary tabular-nums shrink-0">
                  {bucket.weightPct}%
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                {bucket.description}
              </p>
              <p className="font-body text-[12px] text-light-secondary">
                {bucket.mappedSubjects.join(' · ')}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Blue Book Taxonomy Codes */}
      <section className="border-t border-light-outline-variant pt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="flex flex-col gap-3">
          <h3 className="font-label text-label-lg text-light-primary">Patient Groups (PG1–PG5)</h3>
          <ul className="divide-y divide-light-outline-variant text-body-sm">
            {BLUE_BOOK_CODES.patientGroups.map((pg) => (
              <li key={pg.code} className="py-2 flex items-baseline justify-between gap-3">
                <span className="text-light-on-surface">
                  <strong>{pg.code}</strong> · {pg.label}
                </span>
                <span className="text-light-secondary tabular-nums shrink-0">{pg.approxPct}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3">
          <h3 className="font-label text-label-lg text-light-primary">Clinician Tasks (CT1–CT3)</h3>
          <ul className="divide-y divide-light-outline-variant text-body-sm">
            {BLUE_BOOK_CODES.clinicianTasks.map((ct) => (
              <li key={ct.code} className="py-2 flex items-baseline justify-between gap-3">
                <span className="text-light-on-surface">
                  <strong>{ct.code}</strong> · {ct.label}
                </span>
                <span className="text-light-secondary tabular-nums shrink-0">{ct.approxPct}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3">
          <h3 className="font-label text-label-lg text-light-primary">Function Codes (FA–FH)</h3>
          <ul className="divide-y divide-light-outline-variant text-body-sm">
            {BLUE_BOOK_CODES.functionCodes.map((fc) => (
              <li key={fc.code} className="py-1.5 text-light-on-surface">
                <strong>{fc.code}</strong> · {fc.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 21 Systems Syllabus Explorer */}
      <section className="border-t border-light-outline-variant pt-10 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[1.45rem] font-medium text-light-primary">
              21 syllabus systems (S01–S21)
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              Showing {filteredSystems.length} of {BLUE_BOOK_SYSTEMS.length} core systems
            </p>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter syllabus by topic or condition..."
            aria-label="Filter syllabus systems"
            className="w-full md:w-72 min-h-10 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {subjects.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSubjectFilter(subj)}
              className={`px-3.5 py-1.5 rounded-lg font-label text-label-sm border transition-colors whitespace-nowrap ${
                subjectFilter === subj
                  ? 'bg-light-primary text-light-on-primary border-light-primary'
                  : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant hover:text-light-primary hover:border-light-primary'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
          {filteredSystems.map((sys) => (
            <article
              key={sys.code}
              className="py-4 border-t border-light-outline-variant flex flex-col gap-1.5"
            >
              <p className="font-body text-[12px] text-light-secondary tabular-nums">
                {sys.code} · {sys.subject}
              </p>
              <h3 className="font-display text-[1.15rem] font-medium text-light-on-surface">
                {sys.title}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant leading-relaxed text-pretty">
                {sys.highYieldFocus}
              </p>
            </article>
          ))}
        </div>
      </section>

      <div className="border-t border-light-outline-variant pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Sign in to start timed CAT blocks, track accuracy by system, and save notes.
        </p>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="min-h-10 px-5 py-2 rounded-xl bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors whitespace-nowrap"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('signup')}
            className="min-h-10 px-5 py-2 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:border-light-primary hover:text-light-primary transition-colors whitespace-nowrap"
          >
            Create Account
          </button>
        </div>
      </div>
    </div>
  );
}

export function PublicOsceView({ onOpenAuth }: ActionProps) {
  const [disciplineFilter, setDisciplineFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const disciplines = useMemo<string[]>(() => {
    const uniq = Array.from(
      new Set(OSCE_STATIONS.map((s) => s.discipline).filter((d): d is NonNullable<typeof d> => Boolean(d)))
    ).sort();
    return ['All', ...uniq];
  }, []);

  const categories = useMemo<string[]>(() => {
    const uniq = Array.from(
      new Set(OSCE_STATIONS.map((s) => s.category).filter((c): c is NonNullable<typeof c> => Boolean(c)))
    ).sort();
    return ['All', ...uniq];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OSCE_STATIONS.filter((s) => {
      const matchDisc = disciplineFilter === 'All' || s.discipline === disciplineFilter;
      const matchCat = categoryFilter === 'All' || s.category === categoryFilter;
      const matchQuery =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.patientName.toLowerCase().includes(q) ||
        s.brief.toLowerCase().includes(q) ||
        (s.discipline ?? '').toLowerCase().includes(q) ||
        (s.category ?? '').toLowerCase().includes(q);
      return matchDisc && matchCat && matchQuery;
    });
  }, [disciplineFilter, categoryFilter, query]);

  const visible = showAll ? filtered : filtered.slice(0, 18);

  return (
    <div className="py-10 lg:py-14 flex flex-col gap-10">
      <header className="flex flex-col gap-3 max-w-3xl">
        <p className="font-body text-body-sm text-light-secondary tabular-nums">
          AMC Part 2 Clinical · {OSCE_STATIONS.length} Live OSCE Stations · 2m Reading + 8m Assessment
        </p>
        <h1 className="font-display text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] font-medium text-light-primary text-balance">
          Real OSCE station directory.
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
          Browse every simulated consultation room inside AMC MasterFLO — including patient briefs,
          observations, door instructions, and Australian examiner tasks.
        </p>
      </header>

      <div className="flex flex-col gap-4 border-t border-light-outline-variant pt-6">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowAll(false);
            }}
            placeholder="Search stations by patient, complaint, or specialty..."
            aria-label="Search OSCE stations"
            className="w-full md:w-96 min-h-10 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none"
          />
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            Showing {visible.length} of {filtered.length} matching stations
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {disciplines.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDisciplineFilter(d);
                setShowAll(false);
              }}
              className={`px-3 py-1.5 rounded-lg font-label text-label-sm border transition-colors whitespace-nowrap ${
                disciplineFilter === d
                  ? 'bg-light-primary text-light-on-primary border-light-primary'
                  : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCategoryFilter(c);
                setShowAll(false);
              }}
              className={`px-3 py-1 rounded-lg font-body text-[12px] border transition-colors whitespace-nowrap ${
                categoryFilter === c
                  ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary/40 font-semibold'
                  : 'border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-10 text-center font-body text-body-md text-light-on-surface-variant border-y border-light-outline-variant">
          No stations matched your filter. Try clearing the search term.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visible.map((station) => {
            const isOpen = expandedId === station.id;
            return (
              <article
                key={station.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 flex flex-col gap-3"
              >
                <p className="font-body text-[12px] text-light-secondary tabular-nums">
                  Station {station.stationNumber} · {station.discipline ?? 'Medicine'}
                  {station.category ? ` · ${station.category}` : ''}
                </p>
                <h2 className="font-display text-[1.2rem] leading-snug font-medium text-light-primary">
                  {station.patientName}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-3 text-pretty">
                  {station.brief}
                </p>
                {station.vitals && (
                  <p className="font-body text-[12px] text-light-on-surface tabular-nums pt-2 border-t border-light-outline-variant/70">
                    {station.vitals}
                  </p>
                )}

                {isOpen && (
                  <div className="pt-2 border-t border-light-outline-variant/70 flex flex-col gap-2.5 text-body-sm">
                    <div>
                      <p className="font-label text-label-sm text-light-primary mb-1">Candidate tasks</p>
                      <ul className="list-disc pl-4 flex flex-col gap-1 text-light-on-surface">
                        {station.tasks.map((task) => (
                          <li key={task}>{task}</li>
                        ))}
                      </ul>
                    </div>
                    {station.doorInstructions && (
                      <p className="text-[12px] text-light-on-surface-variant italic">
                        {station.doorInstructions}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : station.id)}
                    className="font-label text-label-sm text-light-secondary hover:text-light-primary hover:underline whitespace-nowrap"
                  >
                    {isOpen ? 'Hide tasks' : 'View tasks'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="font-label text-label-sm text-light-primary hover:underline whitespace-nowrap"
                  >
                    Sign in to enter →
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {filtered.length > 18 && !showAll && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="min-h-11 px-6 py-2.5 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-md hover:border-light-primary transition-colors tabular-nums"
          >
            Show all {filtered.length} stations
          </button>
        </div>
      )}
    </div>
  );
}

type HandbookSubTab = 'tracks' | 'red-book' | 'silver-book' | 'murtagh' | 'blue-book';

export function PublicHandbooksView({ onOpenAuth }: ActionProps) {
  const [tab, setTab] = useState<HandbookSubTab>('tracks');

  const totalTrackMcqs = useMemo(
    () => REFERENCE_BOOKS.reduce((acc, b) => acc + (b.mcqCount ?? 0), 0),
    []
  );

  const tabs: { id: HandbookSubTab; label: string }[] = [
    { id: 'tracks', label: `All ${REFERENCE_BOOKS.length} Tracks` },
    { id: 'red-book', label: 'Red Book 10th' },
    { id: 'silver-book', label: 'Silver Book 5th' },
    { id: 'murtagh', label: "Murtagh's GP 9th" },
    { id: 'blue-book', label: 'Blue Book (2009)' },
  ];

  return (
    <div className="py-10 lg:py-14 flex flex-col gap-10">
      <header className="flex flex-col gap-3 max-w-3xl">
        <p className="font-body text-body-sm text-light-secondary tabular-nums">
          Reference Library · {REFERENCE_BOOKS.length} Australian Tracks · {totalTrackMcqs.toLocaleString()} Mapped MCQs
        </p>
        <h1 className="font-display text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] font-medium text-light-primary text-balance">
          Australian handbooks &amp; guideline digests.
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
          Structured notes extracted directly from the RACGP Red Book 10th Edn, Silver Book 5th
          Edn, John Murtagh&apos;s General Practice 9th Edn, and the AMC Blue Book — updated to
          current Australian standards.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 border-b border-light-outline-variant pb-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg font-label text-label-sm border transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant hover:text-light-primary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'tracks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {REFERENCE_BOOKS.map((book) => (
            <article
              key={book.id}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 flex flex-col gap-2.5"
            >
              <p className="font-body text-[12px] text-light-secondary tabular-nums">
                {book.trackLabel} · {book.mcqCount.toLocaleString()} mapped items
              </p>
              <h2 className="font-display text-[1.25rem] leading-snug font-medium text-light-primary">
                {book.title}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                {book.description}
              </p>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="mt-auto pt-3 self-start font-label text-label-sm text-light-primary hover:underline"
              >
                Sign in to open track →
              </button>
            </article>
          ))}
        </div>
      )}

      {tab === 'red-book' && (
        <div className="flex flex-col gap-8">
          <div className="overflow-x-auto border border-light-outline-variant rounded-2xl bg-light-surface-container-lowest">
            <table className="w-full text-left border-collapse text-body-sm">
              <thead className="bg-light-surface-container-low">
                <tr>
                  <th className="p-3.5 font-label text-light-primary">Screening Program</th>
                  <th className="p-3.5 font-label text-light-primary">Target Age</th>
                  <th className="p-3.5 font-label text-light-primary">Modality &amp; Interval</th>
                  <th className="p-3.5 font-label text-light-primary">Key Rules &amp; Traps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {RED_BOOK_10_SCREENING_ROWS.map((row) => (
                  <tr key={row.program}>
                    <td className="p-3.5 font-semibold text-light-on-surface align-top">{row.program}</td>
                    <td className="p-3.5 tabular-nums text-light-secondary align-top whitespace-nowrap">{row.targetAge}</td>
                    <td className="p-3.5 text-light-on-surface align-top">{row.modalityAndInterval}</td>
                    <td className="p-3.5 text-light-on-surface-variant align-top">{row.keyRulesAndTraps}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="border-t border-light-outline-variant pt-6 flex flex-col gap-3">
            <h2 className="font-display text-[1.3rem] font-medium text-light-primary">
              Do not routinely screen
            </h2>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 list-disc pl-5 font-body text-body-sm text-light-on-surface-variant">
              {RED_BOOK_10_DO_NOT_SCREEN.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {tab === 'silver-book' && (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 flex flex-col gap-3">
              <h2 className="font-display text-[1.3rem] font-medium text-light-primary">
                DIPPERS reversible causes
              </h2>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                RACGP Silver Book 5th Edn uses DIPPERS (Grade B), not DIAPPERS.
              </p>
              <dl className="divide-y divide-light-outline-variant text-body-sm">
                {SILVER_BOOK_5_INCONTINENCE.dippersMnemonic.map((item, idx) => (
                  <div key={`${item.letter}-${idx}`} className="py-2 flex gap-3">
                    <dt className="font-display text-title-md text-light-primary w-6 shrink-0">{item.letter}</dt>
                    <dd className="text-light-on-surface">{item.cause}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 flex flex-col gap-3">
              <h2 className="font-display text-[1.3rem] font-medium text-light-primary">
                5-step clinical workup
              </h2>
              <ol className="divide-y divide-light-outline-variant text-body-sm">
                {SILVER_BOOK_5_INCONTINENCE.fiveStepWorkup.map((s) => (
                  <li key={s.step} className="py-2.5 flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-light-on-surface tabular-nums">
                      {s.step}. {s.label}
                    </span>
                    <span className="text-light-on-surface-variant">{s.detail}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <section className="overflow-x-auto border border-light-outline-variant rounded-2xl bg-light-surface-container-lowest">
            <table className="w-full text-left border-collapse text-body-sm">
              <thead className="bg-light-surface-container-low">
                <tr>
                  <th className="p-3.5 font-label text-light-primary">Medication</th>
                  <th className="p-3.5 font-label text-light-primary">PBS Status</th>
                  <th className="p-3.5 font-label text-light-primary">Clinical Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {SILVER_BOOK_5_INCONTINENCE.pharmacotherapy.map((p) => (
                  <tr key={p.drug}>
                    <td className="p-3.5 font-semibold text-light-on-surface">{p.drug}</td>
                    <td className="p-3.5 text-light-secondary">{p.status}</td>
                    <td className="p-3.5 text-light-on-surface-variant">{p.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {tab === 'murtagh' && (
        <div className="flex flex-col gap-8">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {MURTAGH_9_OVERVIEW.meta}
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 flex flex-col gap-3">
              <h2 className="font-display text-[1.3rem] font-medium text-light-primary">
                Safe Diagnostic Model
              </h2>
              <ol className="divide-y divide-light-outline-variant text-body-sm">
                {MURTAGH_9_OVERVIEW.safeDiagnosticModel.map((m) => (
                  <li key={m.step} className="py-2.5 flex flex-col gap-0.5">
                    <span className="font-label text-label-md text-light-on-surface tabular-nums">
                      {m.step}. {m.label}
                    </span>
                    <span className="text-light-on-surface-variant">{m.detail}</span>
                  </li>
                ))}
              </ol>
            </section>
            <section className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 flex flex-col gap-4">
              <h2 className="font-display text-[1.3rem] font-medium text-light-primary">
                7 Primary Masquerades
              </h2>
              <ul className="list-disc pl-5 flex flex-col gap-1.5 font-body text-body-sm text-light-on-surface">
                {MURTAGH_9_OVERVIEW.primaryMasquerades.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              <div className="pt-3 border-t border-light-outline-variant">
                <p className="font-label text-label-sm text-light-secondary mb-2">PROMPT acronym</p>
                <div className="grid grid-cols-2 gap-1.5 text-[12px] text-light-on-surface-variant">
                  {MURTAGH_9_OVERVIEW.promptAcronym.map((p, idx) => (
                    <span key={`${p.letter}-${idx}`}>
                      <strong className="text-light-primary">{p.letter}</strong> — {p.meaning}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === 'blue-book' && (
        <div className="flex flex-col gap-8">
          <div className="overflow-x-auto border border-light-outline-variant rounded-2xl bg-light-surface-container-lowest">
            <table className="w-full text-left border-collapse text-body-sm">
              <thead className="bg-light-surface-container-low">
                <tr>
                  <th className="p-3.5 font-label text-light-primary">Blue Book Topic</th>
                  <th className="p-3.5 font-label text-light-error">Legacy 2009 Note</th>
                  <th className="p-3.5 font-label text-light-primary">Current Australian Standard</th>
                  <th className="p-3.5 font-label text-light-on-surface-variant">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {BLUE_BOOK_2009_TO_2026_UPDATES.map((row) => (
                  <tr key={row.topic}>
                    <td className="p-3.5 font-semibold text-light-on-surface align-top">{row.topic}</td>
                    <td className="p-3.5 text-light-on-surface-variant align-top">{row.older2009Approach}</td>
                    <td className="p-3.5 text-light-on-surface align-top">{row.currentAustralianStandard}</td>
                    <td className="p-3.5 text-[12px] text-light-secondary align-top">{row.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-6 max-w-2xl">
            <h2 className="font-display text-[1.25rem] font-medium text-light-primary mb-3">
              MCQ Wording Guide (Sec 4.7, pp. 673–674)
            </h2>
            <dl className="divide-y divide-light-outline-variant text-body-sm">
              {BLUE_BOOK_WORDING_GUIDE.map((w) => (
                <div key={w.term} className="py-2 flex items-center justify-between gap-4">
                  <dt className="text-light-on-surface font-medium">{w.term}</dt>
                  <dd className="text-light-primary tabular-nums">{w.threshold}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}

      <div className="border-t border-light-outline-variant pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Create a free account to search all handbooks alongside the AI Tutor and Revision Vault.
        </p>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="min-h-10 px-5 py-2 rounded-xl bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors whitespace-nowrap"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('signup')}
            className="min-h-10 px-5 py-2 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:border-light-primary hover:text-light-primary transition-colors whitespace-nowrap"
          >
            Create Account
          </button>
        </div>
      </div>
    </div>
  );
}
