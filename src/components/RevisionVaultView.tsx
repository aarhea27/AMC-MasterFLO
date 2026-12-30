import { useEffect, useMemo, useState } from 'react';
import { AMC_SUBJECTS } from '../data/blueprint';
import {
  deleteSavedVideo,
  getSavedVideoBlob,
  listSavedVideos,
  triggerBlobDownload,
} from '../lib/videoVault';
import type {
  AccountProgress,
  AmcSubject,
  CustomNote,
  FlashcardItem,
  MistakeNote,
  NoteHighlightColor,
  RouteId,
  SavedVideoMeta,
  SrsRating,
} from '../types';
import { NoteEditor } from './NoteEditor';

interface RevisionVaultViewProps {
  account: AccountProgress;
  onNavigate: (route: RouteId) => void;
  onSaveCustomNote: (note: Omit<CustomNote, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onDeleteCustomNote: (noteId: string) => void;
  onDeleteMistakeNote: (noteId: string) => void;
  onConvertMistakeToCard: (mistake: MistakeNote) => void;
  onRateCard: (cardId: string, label: string, rating: SrsRating) => void;
}

const COLOR_BORDER: Record<NoteHighlightColor, string> = {
  teal: 'border-l-4 border-l-light-primary',
  amber: 'border-l-4 border-l-streak',
  coral: 'border-l-4 border-l-light-error',
  slate: 'border-l-4 border-l-light-outline',
};

export function RevisionVaultView({
  account,
  onNavigate,
  onSaveCustomNote,
  onDeleteCustomNote,
  onDeleteMistakeNote,
  onConvertMistakeToCard,
  onRateCard,
}: RevisionVaultViewProps) {
  const [tab, setTab] = useState<'notes' | 'cards' | 'videos'>('notes');
  const [noteFilterType, setNoteFilterType] = useState<'all' | 'mistakes' | 'custom'>('all');
  const [subjectFilter, setSubjectFilter] = useState<'all' | AmcSubject>('all');
  const [search, setSearch] = useState('');
  const [showNewNote, setShowNewNote] = useState(false);

  // Flashcard flip state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Saved offline videos from IndexedDB
  const [savedVideos, setSavedVideos] = useState<SavedVideoMeta[]>([]);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [playingUrl, setPlayingUrl] = useState<string | null>(null);
  const [videoStatus, setVideoStatus] = useState<string | null>(null);

  const mistakeNotes = account.mistakeNotes ?? [];
  const customNotes = account.customNotes ?? [];
  const personalCards: FlashcardItem[] = account.personalFlashcards ?? [];

  useEffect(() => {
    void listSavedVideos().then(setSavedVideos);
  }, [tab]);

  useEffect(() => {
    return () => {
      if (playingUrl) URL.revokeObjectURL(playingUrl);
    };
  }, [playingUrl]);

  const filteredMistakes = useMemo(() => {
    if (noteFilterType === 'custom') return [];
    const q = search.trim().toLowerCase();
    return mistakeNotes.filter((m) => {
      if (subjectFilter !== 'all' && m.subject !== subjectFilter) return false;
      if (!q) return true;
      return `${m.subject} ${m.topic} ${m.stemPreview} ${m.takeHomePearl} ${m.guideline}`
        .toLowerCase()
        .includes(q);
    });
  }, [mistakeNotes, noteFilterType, search, subjectFilter]);

  const filteredCustom = useMemo(() => {
    if (noteFilterType === 'mistakes') return [];
    const q = search.trim().toLowerCase();
    return customNotes.filter((n) => {
      if (subjectFilter !== 'all' && n.subject !== subjectFilter) return false;
      if (!q) return true;
      return `${n.title} ${n.subject} ${n.body} ${n.tags.join(' ')}`.toLowerCase().includes(q);
    });
  }, [customNotes, noteFilterType, search, subjectFilter]);

  const activeCard = personalCards[cardIdx % Math.max(1, personalCards.length)];

  const handlePlayOffline = async (meta: SavedVideoMeta) => {
    const blob = await getSavedVideoBlob(meta.id);
    if (!blob) {
      setVideoStatus('Offline blob not found — re-download from the question or OSCE station.');
      return;
    }
    if (playingUrl) URL.revokeObjectURL(playingUrl);
    setPlayingUrl(URL.createObjectURL(blob));
    setPlayingVideoId(meta.id);
    setVideoStatus(null);
  };

  const handleRedownload = async (meta: SavedVideoMeta) => {
    const blob = await getSavedVideoBlob(meta.id);
    if (!blob) {
      setVideoStatus('Video file missing locally.');
      return;
    }
    const safeName = meta.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
    triggerBlobDownload(blob, `${safeName}-amc-explainer.webm`);
  };

  const handleDeleteVideo = async (id: string) => {
    await deleteSavedVideo(id);
    if (playingVideoId === id) {
      if (playingUrl) URL.revokeObjectURL(playingUrl);
      setPlayingUrl(null);
      setPlayingVideoId(null);
    }
    setSavedVideos((prev) => prev.filter((v) => v.id !== id));
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Revision Vault
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Automated mistake notebook, personal clinical notes, wrong-answer SRS flashcards, and offline AI explainer videos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab('notes');
            setShowNewNote((o) => !o);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span>New Custom Note</span>
        </button>
      </header>

      {/* Summary Metrics */}
      <div className="grid grid-cols-3 gap-gutter-sm">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-sm text-light-on-surface-variant">Mistake Notes</p>
          <p className="font-headline text-headline-sm text-light-error mt-0.5 tabular-nums">
            {mistakeNotes.length}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-sm text-light-on-surface-variant">Custom Notes &amp; Cards</p>
          <p className="font-headline text-headline-sm text-light-primary mt-0.5 tabular-nums">
            {customNotes.length} / {personalCards.length}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-sm text-light-on-surface-variant">Saved Offline Videos</p>
          <p className="font-headline text-headline-sm text-light-on-surface mt-0.5 tabular-nums">
            {savedVideos.length}
          </p>
        </div>
      </div>

      {/* Vault Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-light-outline-variant pb-2">
        <button
          type="button"
          onClick={() => setTab('notes')}
          className={`px-3.5 py-2 rounded-t font-label text-label-md border-b-2 transition-colors ${
            tab === 'notes'
              ? 'border-light-primary text-light-primary bg-light-surface-container-low'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Mistake &amp; Custom Notes ({mistakeNotes.length + customNotes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('cards')}
          className={`px-3.5 py-2 rounded-t font-label text-label-md border-b-2 transition-colors ${
            tab === 'cards'
              ? 'border-light-primary text-light-primary bg-light-surface-container-low'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Wrong-Answer Flashcards ({personalCards.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('videos')}
          className={`px-3.5 py-2 rounded-t font-label text-label-md border-b-2 transition-colors ${
            tab === 'videos'
              ? 'border-light-primary text-light-primary bg-light-surface-container-low'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Saved Videos ({savedVideos.length})
        </button>
      </div>

      {/* TAB 1: NOTES */}
      {tab === 'notes' && (
        <div className="flex flex-col gap-gutter-md">
          {showNewNote && (
            <NoteEditor
              sourceType="general"
              onSave={(draft) => {
                onSaveCustomNote(draft);
                setShowNewNote(false);
              }}
              onCancel={() => setShowNewNote(false)}
            />
          )}

          {/* Filter Row */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search mistakes, pearls, tags..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm"
            />
            <select
              aria-label="Filter note type"
              value={noteFilterType}
              onChange={(e) => setNoteFilterType(e.target.value as typeof noteFilterType)}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm"
            >
              <option value="all">All Notes</option>
              <option value="mistakes">Auto Mistake Notes</option>
              <option value="custom">Custom Notes</option>
            </select>
            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as typeof subjectFilter)}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm"
            >
              <option value="all">All 11 Subjects</option>
              {AMC_SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          {filteredMistakes.length === 0 && filteredCustom.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-[40px] text-light-on-surface-variant" aria-hidden="true">
                inventory_2
              </span>
              <p className="font-title text-title-md text-light-on-surface">
                No notes match yet
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant max-w-md">
                Every wrongly answered MCQ automatically saves a structured Mistake Note here — or tap &ldquo;New Custom Note&rdquo; to capture a clinical pearl.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('practice')}
                className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
              >
                Start Practice Session
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredCustom.map((note) => (
                <article
                  key={note.id}
                  className={`bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-2 ${COLOR_BORDER[note.color]}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-title text-title-sm text-light-on-surface">{note.title}</p>
                      <p className="font-label text-label-sm text-light-on-surface-variant">
                        {note.subject} · {note.sourceType.toUpperCase()} NOTE
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomNote(note.id)}
                      className="text-light-on-surface-variant hover:text-light-error p-1"
                      aria-label="Delete custom note"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface whitespace-pre-wrap">
                    {note.body}
                  </p>
                  {note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {note.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded bg-light-surface-container-low font-label text-[11px] text-light-on-surface-variant"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}

              {filteredMistakes.map((m) => (
                <article
                  key={m.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant border-l-4 border-l-light-error rounded-md p-gutter-md flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-label text-label-sm text-light-error">
                        AUTO MISTAKE NOTE · {m.subject} · {m.topic}
                        {m.isRecall ? ' · High-Yield Recall' : ''}
                      </p>
                      <p className="font-title text-title-sm text-light-on-surface mt-0.5">
                        {m.conceptMissed}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {!m.convertedToCardId ? (
                        <button
                          type="button"
                          onClick={() => onConvertMistakeToCard(m)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"
                        >
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            style
                          </span>
                          <span>Convert to Flashcard</span>
                        </button>
                      ) : (
                        <span className="px-2.5 py-1 rounded bg-light-surface-container-low text-light-primary font-label text-label-sm">
                          In SRS Deck ✓
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteMistakeNote(m.id)}
                        className="text-light-on-surface-variant hover:text-light-error p-1"
                        aria-label="Delete mistake note"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {m.stemPreview}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-body-sm">
                    <div className="p-2 rounded bg-light-error-container/40 border border-light-outline-variant">
                      <span className="font-label text-label-sm text-light-error">Your Choice ({m.wrongLetter}): </span>
                      <span>{m.wrongText}</span>
                    </div>
                    <div className="p-2 rounded bg-light-secondary-container/40 border border-light-outline-variant">
                      <span className="font-label text-label-sm text-light-primary">Correct ({m.correctLetter}): </span>
                      <span>{m.correctText}</span>
                    </div>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface">
                    <strong>Take-Home Pearl:</strong> {m.takeHomePearl}
                  </p>
                  <p className="font-label text-[11px] text-light-on-surface-variant">
                    Guideline: {m.guideline}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WRONG-ANSWER FLASHCARDS (SRS) */}
      {tab === 'cards' && (
        <div className="flex flex-col gap-gutter-md">
          {personalCards.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center">
              <p className="font-title text-title-md text-light-on-surface">
                Your Wrong-Answer Flashcard Deck is empty
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                Convert any missed MCQ or Mistake Note into an active-recall SRS card in one click.
              </p>
            </div>
          ) : (
            activeCard && (
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <p className="font-label text-label-sm text-light-on-surface-variant">
                    Card {(cardIdx % personalCards.length) + 1} of {personalCards.length} · {activeCard.deckTag}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCardIdx((i) => (i + 1) % personalCards.length);
                      setFlipped(false);
                    }}
                    className="font-label text-label-sm text-light-primary hover:underline"
                  >
                    Skip to Next →
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="min-h-[220px] w-full text-left bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-4 hover:border-light-primary transition-colors"
                >
                  <div>
                    <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                      {flipped ? 'Answer & Guideline Pearl' : 'Question Prompt (Tap to Flip)'}
                    </span>
                    <p className="font-title text-title-md text-light-on-surface mt-3 whitespace-pre-wrap">
                      {flipped ? activeCard.answer : activeCard.question}
                    </p>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant italic">
                    {flipped ? 'Rate your recall below to schedule next SRS review.' : `Hint: ${activeCard.hint}`}
                  </p>
                </button>

                {flipped && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['Again', 'Hard', 'Good', 'Easy'] as SrsRating[]).map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => {
                          onRateCard(activeCard.id, activeCard.deckTag, rating);
                          setCardIdx((i) => (i + 1) % personalCards.length);
                          setFlipped(false);
                        }}
                        className={`py-2.5 rounded font-label text-label-md border ${
                          rating === 'Again'
                            ? 'border-light-error text-light-error bg-light-error-container/30'
                            : rating === 'Hard'
                              ? 'border-streak text-on-streak-container bg-streak-container/60'
                              : rating === 'Good'
                                ? 'border-light-primary text-light-primary bg-light-secondary-container/40'
                                : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface'
                        }`}
                      >
                        {rating}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* TAB 3: SAVED OFFLINE VIDEOS */}
      {tab === 'videos' && (
        <div className="flex flex-col gap-gutter-md">
          {videoStatus && (
            <p className="font-body text-body-sm text-light-primary bg-light-secondary-container/40 px-3 py-2 rounded">
              {videoStatus}
            </p>
          )}

          {playingUrl && (
            <div className="bg-[#0c1f21] rounded-md overflow-hidden border border-light-outline-variant">
              <video src={playingUrl} controls autoPlay className="w-full max-h-[420px]" />
            </div>
          )}

          {savedVideos.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center">
              <p className="font-title text-title-md text-light-on-surface">
                No downloaded video explainers yet
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                Tap &ldquo;Download Video&rdquo; inside any QBank rationale or AMC 2 station debrief to store it offline here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {savedVideos.map((v) => (
                <article
                  key={v.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-2"
                >
                  <p className="font-label text-label-sm text-light-primary">
                    {v.subject} · {v.sourceType.toUpperCase()} · {Math.max(1, Math.round(v.sizeBytes / 1024))} KB
                  </p>
                  <p className="font-title text-title-sm text-light-on-surface">{v.title}</p>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => void handlePlayOffline(v)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        play_arrow
                      </span>
                      <span>Play Offline</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRedownload(v)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant font-label text-label-sm"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        download
                      </span>
                      <span>Save .webm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteVideo(v.id)}
                      className="px-2.5 py-1.5 rounded border border-light-outline-variant text-light-error font-label text-label-sm"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
