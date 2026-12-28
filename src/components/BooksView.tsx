import { useMemo, useState } from 'react';
import { REFERENCE_BOOKS } from '../data/books';
import { OSCE_STATIONS } from '../data/osceStations';
import { MCQ_QUESTIONS, QUESTION_PATTERNS } from '../data/questions';
import type { AccountProgress, RouteId } from '../types';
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

  const combinedQuestions = useMemo(() => {
    const generated = Array.isArray(account.generatedQuestions) ? account.generatedQuestions : [];
    const seen = new Set<string>();
    const list = [];
    for (const q of [...MCQ_QUESTIONS, ...generated]) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        list.push(q);
      }
    }
    return list;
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
  const totalCurated = MCQ_QUESTIONS.length;
  const totalGenerated = (account.generatedQuestions ?? []).length;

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
              {totalCurated} curated Australian MCQs across all 10 reference books and all 9
              AMC question patterns{totalGenerated > 0 ? `, plus ${totalGenerated} AI-fresh saved` : ''} — with on-demand non-repeating generation inside QBank.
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
                        Practise OSCE MCQs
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
