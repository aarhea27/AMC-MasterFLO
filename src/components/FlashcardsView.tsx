import { useCallback, useEffect, useMemo, useState } from 'react';
import { FLASHCARD_DECKS, FLASHCARDS } from '../data/flashcards';
import { getDueSrsItems } from '../lib/storage';
import type { AccountProgress, FlashcardItem, RouteId, SrsRating } from '../types';

interface FlashcardsViewProps {
  account: AccountProgress;
  onNavigate: (route: RouteId) => void;
  onRateCard: (cardId: string, label: string, rating: SrsRating) => void;
}

export function FlashcardsView({ account, onNavigate, onRateCard }: FlashcardsViewProps) {
  const [selectedDeck, setSelectedDeck] = useState<FlashcardItem['deckId'] | null>(null);
  const [dueOnly, setDueOnly] = useState(false);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [sessionXp, setSessionXp] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const allCards = useMemo(() => {
    const personal = Array.isArray(account.personalFlashcards) ? account.personalFlashcards : [];
    const seen = new Set<string>();
    const combined: FlashcardItem[] = [];
    for (const c of [...personal, ...FLASHCARDS]) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        combined.push(c);
      }
    }
    return combined;
  }, [account.personalFlashcards]);

  const personalCount = (account.personalFlashcards ?? []).length;

  const allDecks = useMemo(() => {
    return [
      ...FLASHCARD_DECKS,
      {
        id: 'personal' as const,
        source: 'Your Saved Cards',
        cardCountLabel: `${personalCount} cards`,
        title: 'Personal Review Deck',
        description:
          'One-tap flashcards you generated from missed or high-yield MCQs inside QBank. Scheduled automatically alongside core decks.',
      },
    ];
  }, [personalCount]);

  const dueIdSet = useMemo(() => {
    return new Set(getDueSrsItems(account).map((item) => item.itemId));
  }, [account.srsQueue]);

  const dueCardCount = useMemo(
    () => allCards.filter((c) => dueIdSet.has(c.id)).length,
    [allCards, dueIdSet]
  );

  const deckCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of allCards) {
      map[c.deckId] = (map[c.deckId] ?? 0) + 1;
    }
    return map;
  }, [allCards]);

  const activeCards = useMemo(() => {
    const filtered = allCards.filter((c) => {
      if (selectedDeck && c.deckId !== selectedDeck) return false;
      if (dueOnly && !dueIdSet.has(c.id)) return false;
      return true;
    });
    if (shuffleSeed === 0) return filtered;
    const copy = [...filtered];
    let s = shuffleSeed * 9301 + 49297;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [allCards, selectedDeck, dueOnly, dueIdSet, shuffleSeed]);

  const card = activeCards.length > 0 ? activeCards[index % activeCards.length] : null;

  const handleRate = useCallback(
    (rating: SrsRating) => {
      if (!card || activeCards.length === 0) return;
      setSessionXp((prev) => prev + 5);
      onRateCard(card.id, card.deckTag, rating);
      setRevealed(false);
      setIndex((prev) => (prev + 1) % activeCards.length);
    },
    [activeCards.length, card, onRateCard]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.code === 'Space' && !revealed) {
        e.preventDefault();
        setRevealed(true);
      } else if (e.code === 'ArrowRight' && activeCards.length > 0) {
        setRevealed(false);
        setIndex((prev) => (prev + 1) % activeCards.length);
      } else if (e.code === 'ArrowLeft' && activeCards.length > 0) {
        setRevealed(false);
        setIndex((prev) => (prev - 1 + activeCards.length) % activeCards.length);
      } else if (revealed) {
        if (e.key === '1') handleRate('Again');
        else if (e.key === '2') handleRate('Hard');
        else if (e.key === '3') handleRate('Good');
        else if (e.key === '4') handleRate('Easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [revealed, handleRate, activeCards.length]);

  const selectDeck = (deckId: FlashcardItem['deckId']) => {
    setSelectedDeck((prev) => (prev === deckId ? null : deckId));
    setIndex(0);
    setRevealed(false);
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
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
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Flashcards &amp; SRS Queue
          </h1>
          <p className="font-title text-body-md italic text-light-on-surface-variant">
            {allCards.length} active-recall cards across core guidelines &amp; all 11 subjects. Space to flip · arrows to jump.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            aria-pressed={dueOnly}
            onClick={() => {
              setDueOnly((prev) => !prev);
              setIndex(0);
              setRevealed(false);
            }}
            className={`px-3 py-1.5 rounded border font-label text-label-sm tabular-nums whitespace-nowrap transition-colors duration-state-change ${
              dueOnly
                ? 'bg-light-secondary-container border-light-secondary text-light-on-secondary-container'
                : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low'
            }`}
          >
            Due Now ({dueCardCount})
          </button>
          <span className="px-3 py-1.5 rounded-full bg-streak-container text-on-streak-container font-mono text-mono-sm tabular-nums whitespace-nowrap">
            +{sessionXp} XP
          </span>
          <span className="px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
            {activeCards.length > 0 ? `Card ${(index % activeCards.length) + 1} / ${activeCards.length}` : '0 / 0'}
          </span>
        </div>
      </header>

      {/* Deck Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1 min-w-0">
          <label className="font-label text-label-sm text-light-on-surface-variant shrink-0" htmlFor="flashcard-deck-select">
            Active Deck
          </label>
          <select
            id="flashcard-deck-select"
            value={selectedDeck ?? 'all'}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedDeck(val === 'all' ? null : (val as FlashcardItem['deckId']));
              setIndex(0);
              setRevealed(false);
            }}
            className="flex-1 min-w-0 rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-body-sm text-light-on-surface"
          >
            <option value="all">All Decks ({allCards.length} cards)</option>
            {allDecks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({deckCounts[d.id] ?? 0})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setShuffleSeed((s) => s + 1);
            setIndex(0);
            setRevealed(false);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface hover:bg-light-surface-container shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">shuffle</span>
          <span>Shuffle</span>
        </button>
      </div>

      {/* Interactive Flip Flashcard */}
      <section className="flex flex-col gap-gutter-md" aria-label="Active flashcard">
        {!card ? (
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm p-gutter-xl flex flex-col items-start gap-gutter-md">
            <h2 className="font-title text-title-lg text-light-on-surface">
              No flashcards due right now
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              All scheduled cards in this filter are up to date. Switch back to view all cards or pick another deck.
            </p>
            <button
              type="button"
              onClick={() => {
                setDueOnly(false);
                setIndex(0);
                setRevealed(false);
              }}
              className="inline-flex items-center px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
            >
              Show All Cards
            </button>
          </article>
        ) : (
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
            <span className="px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
              {card.deckTag}
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {revealed ? 'Back (Answer)' : 'Front (Prompt)'}
            </span>
          </header>

          {!revealed ? (
            <div className="min-h-40 flex flex-col justify-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-light-primary text-balance">
                {card.question}
              </h2>
              <p className="font-body text-body-sm italic text-light-on-surface-variant">
                {card.hint}
              </p>
            </div>
          ) : (
            <div className="min-h-40 bg-light-surface-container-low rounded p-gutter-lg flex flex-col justify-center gap-gutter-sm">
              <span className="font-label text-label-md text-light-secondary">
                Clinical Answer
              </span>
              <p className="font-body text-body-lg text-light-on-surface text-pretty">
                {card.answer}
              </p>
            </div>
          )}

          <footer className="pt-gutter-sm border-t border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    flip
                  </span>
                  <span>Reveal Answer</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleRate('Again')}
                    className="px-3 py-2 rounded border border-light-outline-variant bg-light-error-container/50 text-light-on-error-container font-label text-label-sm hover:bg-light-error-container whitespace-nowrap"
                  >
                    Again (&lt;10m)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate('Hard')}
                    className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container whitespace-nowrap"
                  >
                    Hard (1d)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate('Good')}
                    className="px-3 py-2 rounded border border-light-secondary bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm hover:bg-light-secondary hover:text-light-on-secondary whitespace-nowrap"
                  >
                    Good (4d)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate('Easy')}
                    className="px-3 py-2 rounded border border-light-outline-variant bg-success-container text-on-success-container font-label text-label-sm hover:opacity-90 whitespace-nowrap"
                  >
                    Easy (7d)
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setRevealed(false);
                  setIndex((prev) => (prev - 1 + activeCards.length) % activeCards.length);
                }}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface hover:bg-light-surface-container"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => {
                  setRevealed(false);
                  setIndex((prev) => (prev + 1) % activeCards.length);
                }}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface hover:bg-light-surface-container"
              >
                Next
              </button>
            </div>
          </footer>
        </article>
        )}
      </section>

      {/* Deck Library Grid */}
      <section className="flex flex-col gap-gutter-md" aria-label="Flashcard decks">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-lg text-light-on-surface">
            Available Clinical Decks
          </h2>
          {selectedDeck && (
            <button
              type="button"
              onClick={() => {
                setSelectedDeck(null);
                setIndex(0);
                setRevealed(false);
              }}
              className="font-label text-label-sm text-light-secondary hover:underline"
            >
              Show All Decks
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 items-stretch gap-gutter-md">
          {allDecks.map((deck) => {
            const isSelected = selectedDeck === deck.id;
            const liveCount = deckCounts[deck.id] ?? 0;
            return (
              <button
                key={deck.id}
                type="button"
                onClick={() => selectDeck(deck.id)}
                className={`text-left h-full bg-light-surface-container-lowest border rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-sm transition-colors duration-state-change ${
                  isSelected
                    ? 'border-light-secondary bg-light-secondary-container/25'
                    : 'border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                <div className="flex flex-col gap-gutter-xs w-full">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-sm text-light-secondary">
                      {deck.source}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {liveCount} {liveCount === 1 ? 'card' : 'cards'}
                    </span>
                  </div>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {deck.title}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {deck.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
