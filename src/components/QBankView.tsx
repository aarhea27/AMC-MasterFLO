import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { enrichAllQuestions } from '../data/blueprint';
import { getCombinedBankQuestions } from '../data/expandedBank';
import { QUESTION_PATTERNS } from '../data/questions';
import { getRecallBankQuestions } from '../data/recallsBank';
import { checkAiHealth, postAiJson } from '../lib/aiClient';
import { getDueSrsItems } from '../lib/storage';
import { buildMcqExplainerChapters } from '../lib/videoVault';
import type {
  AccountProgress,
  AmcSubject,
  ConfidenceRating,
  CustomNote,
  EnrichedMcqQuestion,
  ErrorType,
  FeedbackReport,
  FlashcardItem,
  McqQuestion,
  MistakeNote,
  MockHistoryEntry,
  OptionLetter,
  QBankLaunchConfig,
  QuestionPattern,
  RouteId,
  SrsRating,
} from '../types';
import { CatAdaptivePanel } from './CatAdaptivePanel';
import { NoteEditor } from './NoteEditor';
import { VideoExplainerPlayer } from './VideoExplainerPlayer';

interface QBankViewProps {
  account: AccountProgress;
  trackFilter: string | null;
  specialtyFilter: string | null;
  sessionTitle: string;
  launchConfig?: QBankLaunchConfig | null;
  onClearTrackFilter: () => void;
  onNavigate: (route: RouteId) => void;
  onAnswerQuestion: (
    questionId: string,
    trackId: string,
    specialty: string,
    selected: OptionLetter,
    correct: boolean,
    timeTakenSec?: number
  ) => void;
  onUpdateAnswerMeta: (
    questionId: string,
    patch: { confidence?: ConfidenceRating; errorType?: ErrorType }
  ) => void;
  onSaveNote: (questionId: string, noteText: string) => void;
  onCreatePersonalCard: (card: FlashcardItem) => void;
  onRecordMock: (entry: MockHistoryEntry) => void;
  onSubmitFeedback: (report: FeedbackReport) => void;
  onAddGeneratedQuestion: (question: McqQuestion) => void;
  onToggleFlag: (questionId: string) => void;
  onScheduleSrs: (questionId: string, label: string, rating: SrsRating) => void;
  onAddMistakeNote?: (mistake: MistakeNote) => void;
  onSaveCustomNote?: (note: Omit<CustomNote, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

type SessionMode = 'tutor' | 'exam' | 'cat';
type ExamPhase = 'setup' | 'active' | 'summary';

const SECONDS_PER_AMC_MCQ = 84; // Verified: 150 MCQs in 210 minutes (3.5 hours)

const ERROR_TYPE_LABELS: Array<{ id: ErrorType; label: string }> = [
  { id: 'knowledge_gap', label: 'Knowledge gap' },
  { id: 'misread_stem', label: 'Misread stem' },
  { id: 'guideline_outdated', label: 'Guideline outdated' },
  { id: 'careless', label: 'Careless' },
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function computeScaledScore(accuracy: number): number {
  const raw =
    accuracy <= 0.625
      ? (accuracy / 0.625) * 250
      : 250 + ((accuracy - 0.625) / 0.375) * 250;
  return Math.min(500, Math.max(0, Math.round(raw)));
}

function ClinicalImageFigure({
  src,
  alt,
  caption,
}: {
  src: string;
  alt: string;
  caption?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!expanded) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  if (failed) {
    return (
      <figure className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs">
        <div className="flex items-center gap-gutter-xs text-light-on-surface-variant font-label text-label-sm">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            image_not_supported
          </span>
          <span>Clinical image preview could not be loaded.</span>
        </div>
        {caption && (
          <figcaption className="font-body text-body-sm text-light-on-surface-variant">
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <figure className="flex flex-col gap-gutter-xs max-w-2xl">
      <div className="relative rounded-md overflow-hidden border border-light-outline-variant bg-[#101815] p-2">
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="eager"
          onError={() => setFailed(true)}
          onClick={() => setExpanded(true)}
          className="w-full max-h-96 object-contain rounded-sm cursor-zoom-in mx-auto bg-[#101815]"
        />
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-surface-container-lowest/95 border border-light-outline-variant font-label text-label-sm text-light-on-surface"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            zoom_in
          </span>
          <span>Enlarge</span>
        </button>
      </div>
      {caption && (
        <figcaption className="font-body text-body-sm italic text-light-on-surface-variant">
          {caption}
        </figcaption>
      )}
      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={caption ?? alt}
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-50 bg-black/90 p-gutter-md sm:p-gutter-xl flex flex-col items-center justify-center gap-gutter-md"
        >
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => setExpanded(false)}
            className="self-end inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
            <span>Close</span>
          </button>
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[82vh] object-contain rounded border border-light-outline-variant"
          />
        </div>
      )}
    </figure>
  );
}

export function QBankView({
  account,
  trackFilter,
  specialtyFilter,
  sessionTitle,
  launchConfig = null,
  onClearTrackFilter,
  onNavigate,
  onAnswerQuestion,
  onUpdateAnswerMeta,
  onSaveNote,
  onCreatePersonalCard,
  onRecordMock,
  onSubmitFeedback,
  onAddGeneratedQuestion,
  onToggleFlag,
  onScheduleSrs,
  onAddMistakeNote,
  onSaveCustomNote,
}: QBankViewProps) {
  const [mode, setMode] = useState<SessionMode>(
    launchConfig?.mode === 'exam' || launchConfig?.mode === 'cat' ? 'exam' : 'tutor'
  );
  const [strictCatMode, setStrictCatMode] = useState<boolean>(launchConfig?.mode === 'cat');
  const [patternFilter, setPatternFilter] = useState<'All' | QuestionPattern>('All');
  const [unseenOnly, setUnseenOnly] = useState(launchConfig?.statusFilter === 'unseen');
  const [flaggedOnly, setFlaggedOnly] = useState(launchConfig?.statusFilter === 'flagged');
  const [dueOnly, setDueOnly] = useState(launchConfig?.statusFilter === 'due');
  const [incorrectOnly, setIncorrectOnly] = useState(launchConfig?.statusFilter === 'incorrect');
  const [imagesOnly, setImagesOnly] = useState(false);

  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<OptionLetter | null>(null);
  const [checked, setChecked] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [srsNotice, setSrsNotice] = useState<string | null>(null);
  const [flashcardCreatedNotice, setFlashcardCreatedNotice] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSavedNotice, setNoteSavedNotice] = useState<string | null>(null);
  const [showVideoPanel, setShowVideoPanel] = useState(false);
  const [showCaptions, setShowCaptions] = useState(account.preferences?.captionsEnabled ?? true);
  const [showErrata, setShowErrata] = useState(false);
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [feedbackCat, setFeedbackCat] = useState<FeedbackReport['category']>('guideline_outdated');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [aiUnavailableReason, setAiUnavailableReason] = useState<string | null>(null);
  const [struckMap, setStruckMap] = useState<Record<string, OptionLetter[]>>({});

  // Exam / Mock state
  const [examPhase, setExamPhase] = useState<ExamPhase>('setup');
  const [examBlockSize, setExamBlockSize] = useState<number>(launchConfig?.questionCount ?? 10);
  const [examIds, setExamIds] = useState<string[]>([]);
  const [examIndex, setExamIndex] = useState(0);
  const [examAnswers, setExamAnswers] = useState<Record<string, OptionLetter>>({});
  const [examGuessedMap, setExamGuessedMap] = useState<Record<string, boolean>>({});
  const [examRemainingSec, setExamRemainingSec] = useState(0);
  const [examTotalSec, setExamTotalSec] = useState(0);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const handledLaunchRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    void checkAiHealth().then((status) => {
      if (active && !status.available) {
        setAiUnavailableReason(status.reason ?? 'AI generation is currently offline.');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const [bankMode, setBankMode] = useState<'standard' | 'recalls'>(
    launchConfig?.bankMode ?? 'standard'
  );
  const [bulkConvertedMsg, setBulkConvertedMsg] = useState<string | null>(null);
  const [showCustomNoteBox, setShowCustomNoteBox] = useState(false);

  useEffect(() => {
    if (launchConfig?.bankMode) {
      setBankMode(launchConfig.bankMode);
    }
  }, [launchConfig?.id, launchConfig?.bankMode]);

  const allQuestions = useMemo<EnrichedMcqQuestion[]>(() => {
    if (bankMode === 'recalls') {
      return getRecallBankQuestions();
    }
    const generated = Array.isArray(account.generatedQuestions) ? account.generatedQuestions : [];
    return enrichAllQuestions(getCombinedBankQuestions(generated));
  }, [account.generatedQuestions, bankMode]);

  const byId = useMemo(() => {
    const map = new Map<string, EnrichedMcqQuestion>();
    for (const q of allQuestions) map.set(q.id, q);
    return map;
  }, [allQuestions]);

  const dueIdSet = useMemo(
    () => new Set(getDueSrsItems(account).map((item) => item.itemId)),
    [account.srsQueue]
  );

  const launchIdSet = useMemo(() => {
    if (!launchConfig?.questionIds?.length) return null;
    return new Set(launchConfig.questionIds);
  }, [launchConfig?.id, launchConfig?.questionIds]);

  const poolForFilters = useMemo(() => {
    return allQuestions.filter((q) => {
      if (launchIdSet && !launchIdSet.has(q.id)) return false;
      if (trackFilter && q.trackId !== trackFilter) return false;
      if (specialtyFilter && q.specialty !== specialtyFilter) return false;
      if (patternFilter !== 'All' && q.pattern !== patternFilter) return false;
      if (flaggedOnly && !account.flaggedIds.includes(q.id)) return false;
      if (dueOnly && !dueIdSet.has(q.id)) return false;
      if (incorrectOnly) {
        const ans = account.answeredMap[q.id];
        if (!ans || ans.correct) return false;
      }
      if (imagesOnly && !q.image) return false;
      return true;
    });
  }, [
    allQuestions,
    launchIdSet,
    trackFilter,
    specialtyFilter,
    patternFilter,
    flaggedOnly,
    dueOnly,
    incorrectOnly,
    imagesOnly,
    account.flaggedIds,
    account.answeredMap,
    dueIdSet,
  ]);

  const unseenInPoolCount = useMemo(
    () => poolForFilters.filter((q) => !account.answeredMap[q.id]).length,
    [poolForFilters, account.answeredMap]
  );

  const answeredRef = useRef(account.answeredMap);
  answeredRef.current = account.answeredMap;

  const rebuildOrder = useCallback((pool: EnrichedMcqQuestion[], onlyUnseen: boolean) => {
    const answered = answeredRef.current;
    const unseen = shuffleArray(pool.filter((q) => !answered[q.id]));
    const seen = shuffleArray(pool.filter((q) => Boolean(answered[q.id])));
    const next = onlyUnseen ? unseen : [...unseen, ...seen];
    setOrderedIds(next.map((q) => q.id));
    setIndex(0);
    setSelected(null);
    setChecked(false);
    setSeconds(0);
    setSrsNotice(null);
    setFlashcardCreatedNotice(null);
    setGenerateError(null);
  }, []);

  // Apply explicit launch config once when navigated from Practice Hub / Diagnostic / Mock
  useEffect(() => {
    if (!launchConfig || handledLaunchRef.current === launchConfig.id) return;
    handledLaunchRef.current = launchConfig.id;

    const targetIds = launchConfig.questionIds?.length
      ? launchConfig.questionIds.filter((id) => byId.has(id))
      : allQuestions.map((q) => q.id);

    setStrictCatMode(launchConfig.mode === 'cat');
    if (launchConfig.autoStartExam && targetIds.length > 0) {
      const size = Math.min(launchConfig.questionCount ?? targetIds.length, targetIds.length);
      const chosen = targetIds.slice(0, size);
      const totalSec = launchConfig.durationSec ?? size * SECONDS_PER_AMC_MCQ;
      setMode('exam');
      setExamIds(chosen);
      setExamIndex(0);
      setExamAnswers({});
      setExamGuessedMap({});
      setExamTotalSec(totalSec);
      setExamRemainingSec(totalSec);
      setExamSubmitted(false);
      setExamPhase('active');
      setStruckMap({});
    } else {
      setMode(launchConfig.mode === 'exam' || launchConfig.mode === 'cat' ? 'exam' : 'tutor');
      setOrderedIds(targetIds);
      setIndex(0);
      setSelected(null);
      setChecked(false);
      setSeconds(0);
    }
  }, [launchConfig, byId, allQuestions]);

  const filterKey = `${bankMode}::${launchConfig?.id ?? 'none'}::${trackFilter ?? 'all'}::${specialtyFilter ?? 'all'}::${patternFilter}::${unseenOnly}::${flaggedOnly}::${dueOnly}::${incorrectOnly}::${imagesOnly}`;
  const lastFilterKeyRef = useRef<string>('');
  useEffect(() => {
    if (lastFilterKeyRef.current !== filterKey) {
      lastFilterKeyRef.current = filterKey;
      if (launchConfig && launchConfig.autoStartExam) return;
      rebuildOrder(poolForFilters, unseenOnly);
    }
  }, [filterKey, poolForFilters, unseenOnly, rebuildOrder, launchConfig]);

  const tutorQuestions = useMemo(
    () => orderedIds.map((id) => byId.get(id)).filter((q): q is EnrichedMcqQuestion => Boolean(q)),
    [orderedIds, byId]
  );

  const examQuestions = useMemo(
    () => examIds.map((id) => byId.get(id)).filter((q): q is EnrichedMcqQuestion => Boolean(q)),
    [examIds, byId]
  );

  const tutorQuestion =
    tutorQuestions.length > 0 ? tutorQuestions[Math.min(index, tutorQuestions.length - 1)] : null;
  const examQuestion =
    examQuestions.length > 0 ? examQuestions[Math.min(examIndex, examQuestions.length - 1)] : null;

  useEffect(() => {
    if (tutorQuestion) {
      setNoteDraft(account.notesMap?.[tutorQuestion.id] ?? '');
      setNoteSavedNotice(null);
      setFlashcardCreatedNotice(null);
      setShowFeedbackForm(false);
      setFeedbackNotice(null);
      setShowVideoPanel(false);
      setShowErrata(false);
    }
  }, [tutorQuestion?.id]);

  const activeQuestion = mode === 'exam' && examPhase === 'active' ? examQuestion : tutorQuestion;
  const isFlagged = activeQuestion ? account.flaggedIds.includes(activeQuestion.id) : false;
  const isCorrect = Boolean(tutorQuestion && checked && selected === tutorQuestion.correctOption);
  const currentRecord = tutorQuestion ? account.answeredMap[tutorQuestion.id] : undefined;

  useEffect(() => {
    if (mode !== 'tutor' || !tutorQuestion || checked) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [mode, checked, tutorQuestion?.id]);

  const submitExamBlock = useCallback(() => {
    if (examSubmitted) return;
    setConfirmFinishOpen(false);
    setExamSubmitted(true);
    setExamPhase('summary');

    let correctCount = 0;
    let answeredCount = 0;
    let guessedCount = 0;
    const bySubject: Record<string, { attempted: number; correct: number }> = {};
    const byDomain: Record<string, { attempted: number; correct: number }> = {};

    for (const q of examQuestions) {
      const picked = examAnswers[q.id];
      const right = Boolean(picked && picked === q.correctOption);
      if (picked) {
        answeredCount += 1;
        onAnswerQuestion(q.id, q.trackId, q.specialty, picked, right);
        if (!right && onAddMistakeNote) {
          const wrongText = q.options.find((o) => o.letter === picked)?.text ?? '';
          const correctText = q.options.find((o) => o.letter === q.correctOption)?.text ?? '';
          onAddMistakeNote({
            id: `mn-${q.id}`,
            questionId: q.id,
            subject: q.subject,
            topic: q.specialty,
            stemPreview: q.stem.slice(0, 180) + (q.stem.length > 180 ? '…' : ''),
            wrongLetter: picked,
            wrongText,
            correctLetter: q.correctOption,
            correctText,
            conceptMissed: q.rationaleTitle,
            takeHomePearl: q.keyLearningPoint,
            guideline: q.guideline,
            createdAt: new Date().toISOString(),
            isRecall: Boolean(q.isRecall),
          });
        }
        if (examGuessedMap[q.id]) {
          guessedCount += 1;
          onUpdateAnswerMeta(q.id, { confidence: 'guessed' });
        }
      }
      if (right) correctCount += 1;
      bySubject[q.subject] = bySubject[q.subject] ?? { attempted: 0, correct: 0 };
      bySubject[q.subject].attempted += 1;
      if (right) bySubject[q.subject].correct += 1;
      byDomain[q.domain] = byDomain[q.domain] ?? { attempted: 0, correct: 0 };
      byDomain[q.domain].attempted += 1;
      if (right) byDomain[q.domain].correct += 1;
    }

    const accuracy = examQuestions.length > 0 ? correctCount / examQuestions.length : 0;
    const scaledScore = computeScaledScore(accuracy);
    onRecordMock({
      id: `run-${Date.now()}`,
      mockId: launchConfig?.mockId ?? (launchConfig?.isDiagnostic ? 'diagnostic-40' : 'custom-block'),
      title: launchConfig?.title ?? 'Timed Exam Block',
      completedAt: new Date().toISOString(),
      totalQuestions: examQuestions.length,
      answered: answeredCount,
      correct: correctCount,
      scaledScore,
      passed: scaledScore >= 250,
      timeUsedSec: Math.max(0, examTotalSec - examRemainingSec),
      guessedCount,
      mode: strictCatMode ? 'cat' : 'review',
      bySubject,
      byDomain,
      questionIds: examQuestions.map((q) => q.id),
    });
  }, [
    examAnswers,
    examGuessedMap,
    examQuestions,
    examRemainingSec,
    examSubmitted,
    examTotalSec,
    launchConfig,
    onAnswerQuestion,
    onRecordMock,
    onUpdateAnswerMeta,
    strictCatMode,
  ]);

  useEffect(() => {
    if (mode !== 'exam' || examPhase !== 'active') return;
    if (examRemainingSec <= 0) {
      submitExamBlock();
      return;
    }
    const id = window.setInterval(() => setExamRemainingSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [mode, examPhase, examRemainingSec, submitExamBlock]);

  const handleToggleStrike = (questionId: string, letter: OptionLetter) => {
    setStruckMap((prev) => {
      const existing = prev[questionId] ?? [];
      const next = existing.includes(letter)
        ? existing.filter((l) => l !== letter)
        : [...existing, letter];
      return { ...prev, [questionId]: next };
    });
  };

  const handleCheck = () => {
    if (!tutorQuestion || !selected || checked) return;
    setChecked(true);
    onAnswerQuestion(
      tutorQuestion.id,
      tutorQuestion.trackId,
      tutorQuestion.specialty,
      selected,
      selected === tutorQuestion.correctOption,
      seconds
    );
    if (selected !== tutorQuestion.correctOption && onAddMistakeNote) {
      const wrongText = tutorQuestion.options.find((o) => o.letter === selected)?.text ?? '';
      const correctText = tutorQuestion.options.find((o) => o.letter === tutorQuestion.correctOption)?.text ?? '';
      onAddMistakeNote({
        id: `mn-${tutorQuestion.id}`,
        questionId: tutorQuestion.id,
        subject: tutorQuestion.subject,
        topic: tutorQuestion.specialty,
        stemPreview: tutorQuestion.stem.slice(0, 180) + (tutorQuestion.stem.length > 180 ? '…' : ''),
        wrongLetter: selected,
        wrongText,
        correctLetter: tutorQuestion.correctOption,
        correctText,
        conceptMissed: tutorQuestion.rationaleTitle,
        takeHomePearl: tutorQuestion.keyLearningPoint,
        guideline: tutorQuestion.guideline,
        createdAt: new Date().toISOString(),
        isRecall: Boolean(tutorQuestion.isRecall),
      });
    }
  };

  const handleRateSrs = (rating: SrsRating) => {
    if (!tutorQuestion) return;
    const labelMap: Record<SrsRating, string> = {
      Again: '1 day',
      Hard: '2 days',
      Good: '4 days',
      Easy: '7 days',
    };
    onScheduleSrs(
      tutorQuestion.id,
      `${tutorQuestion.specialty} — ${tutorQuestion.guideline}`,
      rating
    );
    setSrsNotice(`Scheduled in SRS queue (${rating} · ${labelMap[rating]}).`);
  };

  const goToIndex = (nextIdx: number) => {
    if (tutorQuestions.length === 0) return;
    const clamped = (nextIdx + tutorQuestions.length) % tutorQuestions.length;
    setIndex(clamped);
    setSelected(null);
    setChecked(false);
    setSeconds(0);
    setSrsNotice(null);
    setGenerateError(null);
  };

  const jumpToQuestionId = (targetId: string) => {
    const existingIdx = orderedIds.indexOf(targetId);
    if (existingIdx >= 0) {
      goToIndex(existingIdx);
      return;
    }
    if (byId.has(targetId)) {
      setOrderedIds((prev) => [targetId, ...prev]);
      setIndex(0);
      setSelected(null);
      setChecked(false);
      setSeconds(0);
    }
  };

  const handleStartExamBlock = () => {
    const answered = answeredRef.current;
    const unseen = shuffleArray(poolForFilters.filter((q) => !answered[q.id]));
    const seen = shuffleArray(poolForFilters.filter((q) => Boolean(answered[q.id])));
    const candidatePool = unseenOnly ? unseen : [...unseen, ...seen];
    if (candidatePool.length === 0) return;
    const chosenSize = Math.min(examBlockSize, candidatePool.length);
    const chosen = candidatePool.slice(0, chosenSize);
    const totalSec = chosenSize * SECONDS_PER_AMC_MCQ;
    setExamIds(chosen.map((q) => q.id));
    setExamIndex(0);
    setExamAnswers({});
    setExamGuessedMap({});
    setExamTotalSec(totalSec);
    setExamRemainingSec(totalSec);
    setExamSubmitted(false);
    setExamPhase('active');
    setStruckMap({});
  };

  const handleGenerateFresh = async () => {
    if (generating) return;
    setGenerating(true);
    setGenerateError(null);
    try {
      const excludeLeads = allQuestions
        .filter((q) => !trackFilter || q.trackId === trackFilter)
        .slice(-30)
        .map((q) => `${q.specialty}: ${q.leadIn}`);

      const result = await postAiJson<{ question?: McqQuestion }>('/api/qbank/generate', {
        trackId: trackFilter ?? 'all',
        pattern: patternFilter,
        excludeLeads,
      });
      if (!result.ok || !result.data.question) {
        const msg = !result.ok
          ? result.error
          : 'Unable to generate a fresh question right now. Please try again.';
        setGenerateError(msg);
        if (!result.ok && (result.status === 503 || result.status === 404)) {
          setAiUnavailableReason(msg);
        }
        return;
      }

      setAiUnavailableReason(null);
      const fresh = result.data.question;
      onAddGeneratedQuestion(fresh);
      setOrderedIds((prev) => [fresh.id, ...prev.filter((id) => id !== fresh.id)]);
      setIndex(0);
      setSelected(null);
      setChecked(false);
      setSeconds(0);
      setSrsNotice(null);
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateFlashcard = () => {
    if (!tutorQuestion) return;
    const correctText =
      tutorQuestion.options.find((o) => o.letter === tutorQuestion.correctOption)?.text ?? '';
    onCreatePersonalCard({
      id: `pf-${tutorQuestion.id}-${Date.now()}`,
      deckId: 'personal',
      deckTag: `${tutorQuestion.subject} · ${tutorQuestion.topic}`,
      question: tutorQuestion.leadIn,
      hint: tutorQuestion.commonTrap,
      answer: `${correctText}\n\n${tutorQuestion.keyLearningPoint}\n\nSource: ${tutorQuestion.citation.name} (${tutorQuestion.citation.year})`,
      sourceQuestionId: tutorQuestion.id,
      createdAt: new Date().toISOString(),
    });
    setFlashcardCreatedNotice('Added to your Personal Flashcards deck.');
  };

  const handleSaveNoteClick = () => {
    if (!tutorQuestion) return;
    onSaveNote(tutorQuestion.id, noteDraft);
    setNoteSavedNotice(
      account.hasE2EKey
        ? 'Note saved locally & queued for E2E encrypted vault sync.'
        : 'Note saved locally to your study record.'
    );
  };

  const handleFeedbackSubmit = () => {
    if (!tutorQuestion || !feedbackMsg.trim()) return;
    onSubmitFeedback({
      id: `fb-${Date.now()}`,
      questionId: tutorQuestion.id,
      questionLabel: `${tutorQuestion.subject} > ${tutorQuestion.topic}`,
      category: feedbackCat,
      message: feedbackMsg.trim(),
      createdAt: new Date().toISOString(),
      status: 'triaged_48h',
    });
    setFeedbackMsg('');
    setShowFeedbackForm(false);
    setFeedbackNotice('Report logged for content team triage (48-hour SLA).');
  };

  const examSummary = useMemo(() => {
    const total = examQuestions.length;
    let answered = 0;
    let correct = 0;
    let guessed = 0;
    const bySubject: Record<string, { subject: string; total: number; correct: number }> = {};
    const byDomain: Record<string, { domain: string; total: number; correct: number }> = {};

    for (const q of examQuestions) {
      const picked = examAnswers[q.id];
      const isRight = Boolean(picked && picked === q.correctOption);
      if (picked) answered += 1;
      if (isRight) correct += 1;
      if (examGuessedMap[q.id]) guessed += 1;

      bySubject[q.subject] = bySubject[q.subject] ?? { subject: q.subject, total: 0, correct: 0 };
      bySubject[q.subject].total += 1;
      if (isRight) bySubject[q.subject].correct += 1;

      byDomain[q.domain] = byDomain[q.domain] ?? { domain: q.domain, total: 0, correct: 0 };
      byDomain[q.domain].total += 1;
      if (isRight) byDomain[q.domain].correct += 1;
    }

    const accuracy = total > 0 ? correct / total : 0;
    const scaledScore = computeScaledScore(accuracy);
    const timeUsedSec = Math.max(0, examTotalSec - examRemainingSec);

    return {
      total,
      answered,
      correct,
      guessed,
      accuracyPct: Math.round(accuracy * 100),
      scaledScore,
      passed: scaledScore >= 250,
      timeUsedSec,
      avgTimePerQ: answered > 0 ? Math.round(timeUsedSec / answered) : 0,
      subjects: Object.values(bySubject).sort((a, b) => a.correct / a.total - b.correct / b.total),
      domains: Object.values(byDomain).sort((a, b) => a.correct / a.total - b.correct / b.total),
    };
  }, [examQuestions, examAnswers, examGuessedMap, examTotalSec, examRemainingSec]);

  const progressPct =
    mode === 'exam' && examPhase === 'active' && examQuestions.length > 0
      ? Math.round(((examIndex + 1) / examQuestions.length) * 100)
      : tutorQuestions.length > 0
        ? Math.round(((index + 1) / tutorQuestions.length) * 100)
        : 0;

  const effectiveBlockSize = Math.min(examBlockSize, poolForFilters.length);
  const examLowTime = examPhase === 'active' && examRemainingSec <= 120;

  return (
    <div className="max-w-4xl mx-auto w-full flex flex-col gap-gutter-lg">
      {/* Fixed Focus Progress Bar */}
      <div className="w-full h-1.5 rounded-full bg-light-surface-container overflow-hidden" aria-label={`Progress ${progressPct}%`}>
        <div
          className="h-full bg-light-secondary transition-all duration-state-change"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Session Header */}
      <header className="flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-secondary hover:underline w-fit"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Practice Hub</span>
            </button>
            {(trackFilter || specialtyFilter || launchConfig) && examPhase !== 'active' && (
              <button
                type="button"
                onClick={onClearTrackFilter}
                className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary hover:underline"
              >
                Reset Filter
              </button>
            )}
          </div>

          <div className="inline-flex rounded border border-light-outline-variant bg-light-surface-container-lowest p-0.5">
            <button
              type="button"
              onClick={() => setMode('tutor')}
              className={`px-3 py-1 rounded-sm font-label text-label-sm whitespace-nowrap ${
                mode === 'tutor'
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'text-light-on-surface-variant'
              }`}
            >
              Tutor Mode
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('exam');
                if (examPhase !== 'active') setExamPhase('setup');
              }}
              className={`px-3 py-1 rounded-sm font-label text-label-sm whitespace-nowrap ${
                mode === 'exam'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant'
              }`}
            >
              Exam Mode
            </button>
            <button
              type="button"
              onClick={() => setMode('cat')}
              className={`px-3 py-1 rounded-sm font-label text-label-sm whitespace-nowrap ${
                mode === 'cat'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant'
              }`}
            >
              Adaptive CAT
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-0.5 min-w-0">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              {mode === 'exam'
                ? strictCatMode
                  ? `${sessionTitle} (Strict CAT)`
                  : sessionTitle
                : sessionTitle}
            </h1>
            {activeQuestion && (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {activeQuestion.subject} &gt; {activeQuestion.topic} &gt; {activeQuestion.subtopic}
                {mode === 'tutor' ? ` · ${activeQuestion.difficulty} · ${activeQuestion.domain}` : ''}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            {mode === 'tutor' && tutorQuestion && (
              <>
                <span className="px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
                  Q {index + 1} / {tutorQuestions.length}
                </span>
                <span className="px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                  {formatClock(seconds)}
                </span>
                <button
                  type="button"
                  aria-pressed={isFlagged}
                  onClick={() => onToggleFlag(tutorQuestion.id)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded border font-label text-label-sm whitespace-nowrap ${
                    isFlagged
                      ? 'bg-streak-container border-streak text-on-streak-container'
                      : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {isFlagged ? 'bookmark' : 'bookmark_border'}
                  </span>
                  <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
                </button>
              </>
            )}

            {mode === 'exam' && examPhase === 'active' && examQuestion && (
              <>
                <span className="px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
                  Q {examIndex + 1} / {examQuestions.length}
                </span>
                <span
                  className={`px-3 py-1.5 rounded border font-mono text-mono-sm tabular-nums whitespace-nowrap ${
                    examLowTime
                      ? 'bg-light-error-container border-light-error text-light-on-error-container'
                      : 'bg-light-surface-container-lowest border-light-outline-variant text-light-primary'
                  }`}
                >
                  {formatClock(examRemainingSec)} left
                </span>
                {!strictCatMode && (
                  <button
                    type="button"
                    aria-pressed={isFlagged}
                    onClick={() => onToggleFlag(examQuestion.id)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded border font-label text-label-sm whitespace-nowrap ${
                      isFlagged
                        ? 'bg-streak-container border-streak text-on-streak-container'
                        : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                    }`}
                  >
                    <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Filters Row (hidden while active exam is running) */}
        {!(mode === 'exam' && examPhase === 'active') && (
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-1">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <select
                value={patternFilter}
                onChange={(e) => setPatternFilter(e.target.value as 'All' | QuestionPattern)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-label text-label-sm text-light-on-surface"
              >
                <option value="All">All 9 AMC Patterns</option>
                {QUESTION_PATTERNS.map((pat) => (
                  <option key={pat} value={pat}>
                    {pat}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-pressed={unseenOnly}
                onClick={() => setUnseenOnly((p) => !p)}
                className={`px-3 py-1.5 rounded border font-label text-label-sm tabular-nums whitespace-nowrap ${
                  unseenOnly
                    ? 'bg-light-secondary-container border-light-secondary text-light-on-secondary-container'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                Unseen ({unseenInPoolCount})
              </button>
              <button
                type="button"
                aria-pressed={incorrectOnly}
                onClick={() => setIncorrectOnly((p) => !p)}
                className={`px-3 py-1.5 rounded border font-label text-label-sm whitespace-nowrap ${
                  incorrectOnly
                    ? 'bg-light-error-container border-light-error text-light-on-error-container'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                Incorrect
              </button>
              <button
                type="button"
                aria-pressed={flaggedOnly}
                onClick={() => setFlaggedOnly((p) => !p)}
                className={`px-3 py-1.5 rounded border font-label text-label-sm whitespace-nowrap ${
                  flaggedOnly
                    ? 'bg-streak-container border-streak text-on-streak-container'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                Flagged
              </button>
              <button
                type="button"
                aria-pressed={dueOnly}
                onClick={() => setDueOnly((p) => !p)}
                className={`px-3 py-1.5 rounded border font-label text-label-sm whitespace-nowrap ${
                  dueOnly
                    ? 'bg-light-secondary-container border-light-secondary text-light-on-secondary-container'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                Due SRS
              </button>
              <button
                type="button"
                aria-pressed={imagesOnly}
                onClick={() => setImagesOnly((p) => !p)}
                className={`px-3 py-1.5 rounded border font-label text-label-sm whitespace-nowrap ${
                  imagesOnly
                    ? 'bg-light-secondary-container border-light-secondary text-light-on-secondary-container'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                Images ({allQuestions.filter((q) => Boolean(q.image)).length})
              </button>
            </div>

            {mode === 'tutor' && (
              <button
                type="button"
                disabled={generating}
                onClick={handleGenerateFresh}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-sm hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
              >
                <span>{generating ? 'Generating...' : 'Generate Fresh Question'}</span>
              </button>
            )}
          </div>
        )}

        {mode === 'tutor' && (generateError || aiUnavailableReason) && (
          <p
            role={generateError ? 'alert' : undefined}
            className={`font-body text-body-sm rounded px-gutter-md py-gutter-sm ${
              generateError
                ? 'text-light-error bg-light-error-container/50'
                : 'text-light-on-surface-variant bg-light-surface-container-low border border-light-outline-variant'
            }`}
          >
            {generateError || aiUnavailableReason}
          </p>
        )}
      </header>

      {/* ==================== ADAPTIVE CAT (IRT/RASCH) ==================== */}
      {mode === 'cat' && (
        <CatAdaptivePanel
          questions={allQuestions}
          onAnswerQuestion={(qId, tId, spec, sel, ok) =>
            onAnswerQuestion(qId, tId, spec, sel, ok)
          }
          onExit={() => setMode('tutor')}
        />
      )}

      {/* ==================== EXAM SETUP ==================== */}
      {mode === 'exam' && examPhase === 'setup' && (
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-1 max-w-prose">
            <h2 className="font-headline text-headline-md text-light-primary">
              Configure Timed Exam Block
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Mirrors verified AMC Part 1 timing (<strong>84 seconds per question</strong>). Choose
              Strict CAT mode (sequential, no going back) or Review &amp; Flag mode.
            </p>
          </div>

          <div className="flex flex-wrap gap-gutter-sm">
            {[10, 20, 40, poolForFilters.length]
              .filter((v, i, arr) => v > 0 && v <= poolForFilters.length && arr.indexOf(v) === i)
              .map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setExamBlockSize(size)}
                  className={`px-4 py-2 rounded border font-label text-label-md tabular-nums ${
                    effectiveBlockSize === size
                      ? 'bg-light-primary border-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface'
                  }`}
                >
                  {size === poolForFilters.length ? `All (${size})` : `${size} MCQs`} ·{' '}
                  {Math.ceil((size * SECONDS_PER_AMC_MCQ) / 60)}m
                </button>
              ))}
          </div>

          <label className="inline-flex items-center gap-gutter-sm text-body-sm text-light-on-surface cursor-pointer w-fit">
            <input
              type="checkbox"
              checked={strictCatMode}
              onChange={(e) => setStrictCatMode(e.target.checked)}
              className="w-4 h-4 accent-light-primary"
            />
            <span>Strict CAT Exam Simulation (no going back once you advance)</span>
          </label>

          <button
            type="button"
            disabled={poolForFilters.length === 0}
            onClick={handleStartExamBlock}
            className="w-fit px-gutter-xl py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-40"
          >
            Start {effectiveBlockSize}-Question Exam ({formatClock(effectiveBlockSize * SECONDS_PER_AMC_MCQ)})
          </button>
        </section>
      )}

      {/* ==================== EXAM ACTIVE ==================== */}
      {mode === 'exam' && examPhase === 'active' && examQuestion && (
        <>
          {!strictCatMode && (
            <nav aria-label="Exam question navigator" className="flex flex-wrap gap-1.5">
              {examQuestions.map((q, idx) => {
                const isCurrent = idx === examIndex;
                const isAnswered = Boolean(examAnswers[q.id]);
                const isQFlagged = account.flaggedIds.includes(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setExamIndex(idx)}
                    className={`w-9 h-9 rounded border font-mono text-mono-sm tabular-nums ${
                      isCurrent
                        ? 'bg-light-primary border-light-primary text-light-on-primary'
                        : isQFlagged
                          ? 'bg-streak-container border-streak text-on-streak-container'
                          : isAnswered
                            ? 'bg-light-secondary-container border-light-secondary text-light-on-secondary-container'
                            : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </nav>
          )}

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-md max-w-prose">
              <p className="font-body text-body-lg text-light-on-surface text-pretty">
                {examQuestion.stem}
              </p>
              {examQuestion.image && (
                <ClinicalImageFigure
                  src={examQuestion.image}
                  alt={examQuestion.imageAlt ?? 'Clinical investigation image'}
                  caption={examQuestion.imageCaption}
                />
              )}
              <p className="font-title text-title-md text-light-primary text-pretty">
                {examQuestion.leadIn}
              </p>
            </div>

            <fieldset className="flex flex-col gap-gutter-sm">
              <legend className="sr-only">Select one answer</legend>
              {examQuestion.options.map((opt) => {
                const isPicked = examAnswers[examQuestion.id] === opt.letter;
                const isStruck = (struckMap[examQuestion.id] ?? []).includes(opt.letter);
                return (
                  <div key={opt.letter} className="flex items-stretch gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setExamAnswers((prev) => ({ ...prev, [examQuestion.id]: opt.letter }))
                      }
                      className={`flex-1 text-left flex items-start gap-gutter-md p-gutter-md rounded border transition-colors duration-state-change ${
                        isPicked
                          ? 'border-light-primary bg-light-secondary-container/40'
                          : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low'
                      }`}
                    >
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-light-surface-container-low text-light-on-surface shrink-0">
                        {opt.letter}
                      </span>
                      <span
                        className={`font-body text-body-md ${
                          isStruck ? 'line-through text-light-on-surface-variant opacity-60' : 'text-light-on-surface'
                        }`}
                      >
                        {opt.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Strike out option ${opt.letter}`}
                      onClick={() => handleToggleStrike(examQuestion.id, opt.letter)}
                      className="px-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        format_strikethrough
                      </span>
                    </button>
                  </div>
                );
              })}
            </fieldset>

            <footer className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
              <label className="inline-flex items-center gap-2 text-body-sm text-light-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(examGuessedMap[examQuestion.id])}
                  onChange={(e) =>
                    setExamGuessedMap((prev) => ({ ...prev, [examQuestion.id]: e.target.checked }))
                  }
                  className="w-4 h-4 accent-streak"
                />
                <span>Mark as guessed</span>
              </label>

              <div className="flex items-center gap-gutter-sm">
                {!strictCatMode && (
                  <button
                    type="button"
                    disabled={examIndex === 0}
                    onClick={() => setExamIndex((i) => Math.max(0, i - 1))}
                    className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md disabled:opacity-40"
                  >
                    Prev
                  </button>
                )}
                {examIndex + 1 < examQuestions.length && (
                  <button
                    type="button"
                    disabled={strictCatMode && !examAnswers[examQuestion.id]}
                    onClick={() => setExamIndex((i) => Math.min(examQuestions.length - 1, i + 1))}
                    className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md disabled:opacity-40"
                  >
                    {strictCatMode ? 'Submit & Next' : 'Next'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmFinishOpen(true)}
                  className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
                >
                  Finish &amp; Score
                </button>
              </div>
            </footer>
          </article>

          {confirmFinishOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-finish-title"
              onClick={() => setConfirmFinishOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 p-gutter-md flex items-center justify-center"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md shadow-lg"
              >
                <h2 id="confirm-finish-title" className="font-headline text-headline-md text-light-primary">
                  Submit exam block?
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  You have answered{' '}
                  <strong className="text-light-on-surface">
                    {Object.keys(examAnswers).length} of {examQuestions.length}
                  </strong>{' '}
                  questions.
                  {examQuestions.length - Object.keys(examAnswers).length > 0
                    ? ` ${examQuestions.length - Object.keys(examAnswers).length} unanswered item(s) will be scored as incorrect.`
                    : ' All questions have an answer selected.'}
                </p>
                <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                  <button
                    type="button"
                    onClick={() => setConfirmFinishOpen(false)}
                    className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-md"
                  >
                    Continue Exam
                  </button>
                  <button
                    type="button"
                    onClick={submitExamBlock}
                    className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
                  >
                    Confirm Finish &amp; Score
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ==================== EXAM SUMMARY ==================== */}
      {mode === 'exam' && examPhase === 'summary' && (
        <section className="flex flex-col gap-gutter-lg">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-start justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-md text-light-primary">
                  Exam Result &amp; Diagnostic Plan
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Estimate only — not an official AMC score guarantee. Saved to Mock History.
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded font-label text-label-md ${
                  examSummary.passed
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-light-error-container text-light-on-error-container'
                }`}
              >
                {examSummary.passed ? 'Pass Range' : 'Below Pass'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant">Score</span>
                <p className="font-mono text-mono-lg text-light-primary tabular-nums">
                  {examSummary.correct}/{examSummary.total}
                </p>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant">Scaled</span>
                <p className="font-mono text-mono-lg text-light-primary tabular-nums">
                  {examSummary.scaledScore}/500
                </p>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant">Time Used</span>
                <p className="font-mono text-mono-lg text-light-primary tabular-nums">
                  {formatClock(examSummary.timeUsedSec)}
                </p>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant">Avg / Q</span>
                <p className="font-mono text-mono-lg text-light-primary tabular-nums">
                  {examSummary.avgTimePerQ}s
                </p>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant">Guessed</span>
                <p className="font-mono text-mono-lg text-streak tabular-nums">
                  {examSummary.guessed}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-label text-label-md text-light-on-surface">By Subject</h3>
                {examSummary.subjects.map((sp) => (
                  <div
                    key={sp.subject}
                    className="flex items-center justify-between text-body-sm py-1 border-b border-light-outline-variant/60"
                  >
                    <span className="text-light-on-surface">{sp.subject}</span>
                    <span className="font-mono tabular-nums text-light-secondary">
                      {sp.correct}/{sp.total} ({Math.round((sp.correct / sp.total) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-label text-label-md text-light-on-surface">By Clinical Domain</h3>
                {examSummary.domains.map((dm) => (
                  <div
                    key={dm.domain}
                    className="flex items-center justify-between text-body-sm py-1 border-b border-light-outline-variant/60"
                  >
                    <span className="text-light-on-surface">{dm.domain}</span>
                    <span className="font-mono tabular-nums text-light-secondary">
                      {dm.correct}/{dm.total} ({Math.round((dm.correct / dm.total) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-gutter-sm">
              <button
                type="button"
                onClick={() => setExamPhase('setup')}
                className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                New Exam Block
              </button>
              <button
                type="button"
                onClick={() => onNavigate('practice')}
                className="px-gutter-md py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md"
              >
                Back to Practice Hub
              </button>
              <button
                type="button"
                onClick={() => {
                  let count = 0;
                  examQuestions.forEach((q) => {
                    const picked = examAnswers[q.id];
                    if (picked && picked !== q.correctOption) {
                      const correctText = q.options.find((o) => o.letter === q.correctOption)?.text ?? '';
                      onCreatePersonalCard({
                        id: `card-${q.id}`,
                        deckId: 'personal',
                        deckTag: `${q.subject} · Wrong Answer`,
                        question: `${q.stem.slice(0, 140)}…\n\n${q.leadIn}`,
                        hint: `${q.specialty} — ${q.guideline}`,
                        answer: `${q.correctOption}: ${correctText}\n\n${q.keyLearningPoint}`,
                        sourceQuestionId: q.id,
                        createdAt: new Date().toISOString(),
                      });
                      count += 1;
                    }
                  });
                  setBulkConvertedMsg(
                    count > 0
                      ? `Converted ${count} missed question(s) into Wrong-Answer SRS Flashcards in your Revision Vault!`
                      : 'All answered questions were correct — zero missed cards to convert!'
                  );
                }}
                className="px-gutter-md py-2 rounded bg-streak-container text-on-streak-container font-label text-label-md"
              >
                Convert All Missed → Flashcards
              </button>
              <button
                type="button"
                onClick={() => onNavigate('vault')}
                className="px-gutter-md py-2 rounded border border-light-primary text-light-primary font-label text-label-md"
              >
                Open Revision Vault
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tutor')}
                className="px-gutter-md py-2 rounded border border-light-secondary text-light-secondary font-label text-label-md"
              >
                Debrief with AI Tutor
              </button>
            </div>
            {bulkConvertedMsg && (
              <p className="font-body text-body-sm text-light-primary">{bulkConvertedMsg}</p>
            )}
          </article>
        </section>
      )}

      {/* ==================== TUTOR MODE ==================== */}
      {mode === 'tutor' &&
        (!tutorQuestion ? (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col items-start gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              No questions match this exact filter
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
              Clear active filters or generate a brand-new Australian-guideline MCQ for this topic.
            </p>
            <div className="flex flex-wrap gap-gutter-sm">
              <button
                type="button"
                disabled={generating}
                onClick={handleGenerateFresh}
                className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-60"
              >
                {generating ? 'Generating...' : 'Generate Fresh Question'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setUnseenOnly(false);
                  setFlaggedOnly(false);
                  setDueOnly(false);
                  setIncorrectOnly(false);
                  setImagesOnly(false);
                  setPatternFilter('All');
                }}
                className="px-gutter-md py-2.5 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md"
              >
                Clear Filters
              </button>
            </div>
          </section>
        ) : (
          <>
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm text-body-sm text-light-on-surface-variant">
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    {tutorQuestion.pattern}
                    {tutorQuestion.highYield ? ' · High Yield' : ''}
                    {tutorQuestion.isGenerated ? ' · AI Draft' : ` · ${tutorQuestion.reviewStatus}`}
                  </span>
                  {tutorQuestion.recallMeta && (
                    <span className="px-2 py-0.5 rounded bg-streak-container text-on-streak-container font-label text-[11px]">
                      Recall {tutorQuestion.recallMeta.examMonth} · Repeated {tutorQuestion.recallMeta.repeatCount}×
                    </span>
                  )}
                  <span
                    className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-[11px] text-light-primary"
                    title="Australian clinical guideline source and review anchor"
                  >
                    {tutorQuestion.citation.name} · {tutorQuestion.citation.year || '2025/26'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBankMode((m) => (m === 'standard' ? 'recalls' : 'standard'))}
                    className="px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-[11px] text-light-primary hover:border-light-primary"
                  >
                    {bankMode === 'recalls' ? 'Switch to Standard QBank' : 'Switch to 2-Yr Recalls'}
                  </button>
                  {currentRecord && !checked && (
                    <span className="tabular-nums">
                      Previously answered ({currentRecord.correct ? 'correct' : 'review'})
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-gutter-md max-w-prose">
                <p className="font-body text-body-lg text-light-on-surface text-pretty">
                  {tutorQuestion.stem}
                </p>
                {tutorQuestion.image && (
                  <ClinicalImageFigure
                    src={tutorQuestion.image}
                    alt={tutorQuestion.imageAlt ?? 'Clinical investigation image'}
                    caption={tutorQuestion.imageCaption}
                  />
                )}
                <p className="font-title text-title-md text-light-primary text-pretty">
                  {tutorQuestion.leadIn}
                </p>
              </div>

              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="sr-only">Select one answer</legend>
                {tutorQuestion.options.map((opt) => {
                  const isPicked = selected === opt.letter;
                  const showCorrect = checked && opt.letter === tutorQuestion.correctOption;
                  const showWrong =
                    checked && isPicked && opt.letter !== tutorQuestion.correctOption;
                  const isStruck = (struckMap[tutorQuestion.id] ?? []).includes(opt.letter);

                  let optionClasses =
                    'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low';
                  if (showCorrect) optionClasses = 'border-success bg-success-container/60';
                  else if (showWrong) optionClasses = 'border-light-error bg-light-error-container/50';
                  else if (isPicked) optionClasses = 'border-light-primary bg-light-secondary-container/40';

                  return (
                    <div key={opt.letter} className="flex items-stretch gap-gutter-xs">
                      <button
                        type="button"
                        disabled={checked}
                        onClick={() => setSelected(opt.letter)}
                        className={`flex-1 text-left flex items-start gap-gutter-md p-gutter-md rounded border transition-colors duration-state-change disabled:cursor-default ${optionClasses}`}
                      >
                        <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-light-surface-container-low text-light-on-surface shrink-0">
                          {opt.letter}
                        </span>
                        <span
                          className={`font-body text-body-md ${
                            isStruck && !showCorrect
                              ? 'line-through text-light-on-surface-variant opacity-60'
                              : 'text-light-on-surface'
                          }`}
                        >
                          {opt.text}
                        </span>
                      </button>
                      {!checked && (
                        <button
                          type="button"
                          aria-label={`Strike out option ${opt.letter}`}
                          onClick={() => handleToggleStrike(tutorQuestion.id, opt.letter)}
                          className="px-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            format_strikethrough
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </fieldset>

              <footer className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {checked
                    ? `Option ${tutorQuestion.correctOption} matches current Australian guidelines.`
                    : selected
                      ? `Option ${selected} selected.`
                      : 'Select one option to check your answer.'}
                </p>

                <div className="flex items-center gap-gutter-sm">
                  {tutorQuestions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => goToIndex(index - 1)}
                      className="px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md"
                    >
                      Prev
                    </button>
                  )}
                  {!checked ? (
                    <button
                      type="button"
                      disabled={!selected}
                      onClick={handleCheck}
                      className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-50"
                    >
                      Check Answer
                    </button>
                  ) : index + 1 < tutorQuestions.length ? (
                    <button
                      type="button"
                      onClick={() => goToIndex(index + 1)}
                      className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
                    >
                      Next Question
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={generating}
                      onClick={handleGenerateFresh}
                      className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg disabled:opacity-60"
                    >
                      {generating ? 'Generating...' : 'Generate Fresh Question'}
                    </button>
                  )}
                </div>
              </footer>
            </article>

            {/* Enriched Explanation & Active Learning Panel */}
            {checked && (
              <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
                {/* Outcome Banner */}
                <div
                  className={`rounded p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm ${
                    isCorrect
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-error-container text-light-on-error-container'
                  }`}
                >
                  <div className="flex items-center gap-gutter-sm font-label text-label-lg">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      {isCorrect ? 'check_circle' : 'cancel'}
                    </span>
                    <span>
                      {isCorrect
                        ? `Correct (+10 XP) — Option ${tutorQuestion.correctOption}`
                        : `Incorrect (+10 XP attempt) — Correct answer is Option ${tutorQuestion.correctOption}`}
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm tabular-nums">
                    {seconds}s taken
                  </span>
                </div>

                {/* Confidence Rating (surfaces Lucky Guesses & Confident Wrongs) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant">
                  <div className="flex flex-col">
                    <span className="font-label text-label-md text-light-on-surface">
                      Rate your confidence
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Highlights lucky guesses &amp; confident wrong answers on your dashboard.
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    {(['sure', 'unsure', 'guessed'] as ConfidenceRating[]).map((conf) => {
                      const active = currentRecord?.confidence === conf;
                      return (
                        <button
                          key={conf}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onUpdateAnswerMeta(tutorQuestion.id, { confidence: conf })}
                          className={`px-3 py-1.5 rounded border font-label text-label-sm capitalize ${
                            active
                              ? 'bg-light-primary border-light-primary text-light-on-primary'
                              : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface'
                          }`}
                        >
                          {conf}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Error Classification when incorrect */}
                {!isCorrect && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant">
                    <span className="font-label text-label-md text-light-on-surface">
                      Classify this miss for your error log:
                    </span>
                    <div className="flex flex-wrap gap-gutter-xs">
                      {ERROR_TYPE_LABELS.map((err) => {
                        const active = currentRecord?.errorType === err.id;
                        return (
                          <button
                            key={err.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onUpdateAnswerMeta(tutorQuestion.id, { errorType: err.id })}
                            className={`px-3 py-1 rounded border font-label text-label-sm ${
                              active
                                ? 'bg-light-error-container border-light-error text-light-on-error-container'
                                : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'
                            }`}
                          >
                            {err.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Key Learning Point + Common Trap Boxes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  <div className="rounded border border-light-outline-variant bg-light-secondary-container/35 p-gutter-md flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-secondary">
                      Key Learning Point
                    </span>
                    <p className="font-body text-body-sm text-light-on-surface text-pretty">
                      {tutorQuestion.keyLearningPoint}
                    </p>
                  </div>
                  <div className="rounded border border-light-outline-variant bg-streak-container/40 p-gutter-md flex flex-col gap-1">
                    <span className="font-label text-label-sm text-streak">
                      Common Exam Trap
                    </span>
                    <p className="font-body text-body-sm text-light-on-surface text-pretty">
                      {tutorQuestion.commonTrap}
                    </p>
                  </div>
                </div>

                {/* Full Explanation & Distractors */}
                <div className="flex flex-col gap-gutter-sm max-w-prose">
                  <h2 className="font-title text-title-md text-light-on-surface">
                    {tutorQuestion.rationaleTitle}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface text-pretty">
                    {tutorQuestion.rationaleBody}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    <strong>Learning objective:</strong> {tutorQuestion.learningObjective}
                  </p>
                  {tutorQuestion.rationalePoints.length > 0 && (
                    <ul className="flex flex-col gap-gutter-xs pl-gutter-md list-disc font-body text-body-md text-light-on-surface-variant">
                      {tutorQuestion.rationalePoints.map((pt, i) => (
                        <li key={`${pt.drugOrOption}-${i}`}>
                          <strong className="text-light-on-surface">{pt.drugOrOption}:</strong>{' '}
                          {pt.explanation}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="font-body text-body-sm text-light-on-surface-variant pt-1">
                    <strong>Citation:</strong> {tutorQuestion.citation.name} ({tutorQuestion.citation.edition},{' '}
                    {tutorQuestion.citation.year}) · <strong>Guideline check:</strong>{' '}
                    {tutorQuestion.clinicianReviewedAt} · <strong>Provenance:</strong>{' '}
                    {tutorQuestion.provenance}
                  </p>
                </div>

                {/* Action Tools: Video, Flashcard, Errata, Feedback */}
                <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => setShowVideoPanel((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      smart_display
                    </span>
                    <span>Video Explanation (90s Script)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateFlashcard}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-secondary text-light-secondary font-label text-label-sm hover:bg-light-secondary-container"
                  >
                    <span>Make Personal Flashcard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowErrata((p) => !p)}
                    className="px-3 py-1.5 rounded border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm"
                  >
                    Errata ({tutorQuestion.errata.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFeedbackForm((p) => !p)}
                    className="px-3 py-1.5 rounded border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm"
                  >
                    Report Error / Outdated
                  </button>
                </div>

                {flashcardCreatedNotice && (
                  <p className="font-body text-body-sm text-success">{flashcardCreatedNotice}</p>
                )}
                {feedbackNotice && (
                  <p className="font-body text-body-sm text-success">{feedbackNotice}</p>
                )}

                {showVideoPanel && (
                  <VideoExplainerPlayer
                    videoId={`vid-mcq-${tutorQuestion.id}`}
                    title={`${tutorQuestion.specialty} — ${tutorQuestion.rationaleTitle}`}
                    subject={tutorQuestion.subject}
                    sourceType="question"
                    sourceId={tutorQuestion.id}
                    chapters={buildMcqExplainerChapters(tutorQuestion)}
                    defaultCaptions={showCaptions}
                    onSaveCustomNote={onSaveCustomNote}
                  />
                )}

                {onSaveCustomNote && (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCustomNoteBox((o) => !o)}
                      className="w-fit inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:border-light-primary"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        edit_note
                      </span>
                      <span>{showCustomNoteBox ? 'Hide Note Editor' : 'Make Your Own Note'}</span>
                    </button>
                    {showCustomNoteBox && (
                      <NoteEditor
                        initialTitle={tutorQuestion.rationaleTitle}
                        initialSubject={tutorQuestion.subject as AmcSubject}
                        initialTags={[tutorQuestion.specialty.toLowerCase(), tutorQuestion.isRecall ? 'recall' : 'qbank']}
                        sourceType="question"
                        sourceId={tutorQuestion.id}
                        onSave={(draft) => {
                          onSaveCustomNote(draft);
                          setShowCustomNoteBox(false);
                        }}
                        onCancel={() => setShowCustomNoteBox(false)}
                      />
                    )}
                  </div>
                )}

                {showErrata && (
                  <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Change History (preserves your past attempts)
                    </span>
                    {tutorQuestion.errata.map((ev) => (
                      <p key={ev.version} className="font-body text-body-sm text-light-on-surface-variant">
                        <strong>{ev.version}</strong> ({ev.date}) — {ev.summary} [{ev.reviewer}]
                      </p>
                    ))}
                  </div>
                )}

                {showFeedbackForm && (
                  <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
                    <select
                      value={feedbackCat}
                      onChange={(e) => setFeedbackCat(e.target.value as FeedbackReport['category'])}
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-body text-body-sm text-light-on-surface w-fit"
                    >
                      <option value="guideline_outdated">Guideline outdated</option>
                      <option value="clinical_error">Possible clinical error</option>
                      <option value="typo">Typo / clarity</option>
                      <option value="other">Other</option>
                    </select>
                    <textarea
                      rows={2}
                      value={feedbackMsg}
                      onChange={(e) => setFeedbackMsg(e.target.value)}
                      placeholder="Describe the issue briefly (48-hour content triage target)..."
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-2 font-body text-body-sm text-light-on-surface"
                    />
                    <button
                      type="button"
                      onClick={handleFeedbackSubmit}
                      className="w-fit px-4 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
                    >
                      Submit Report
                    </button>
                  </div>
                )}

                {/* Per-Question Notes */}
                <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="q-personal-note" className="font-label text-label-sm text-light-on-surface">
                      Personal note {account.hasE2EKey ? '(E2E vault enabled)' : '(stored locally)'}
                    </label>
                    <button
                      type="button"
                      onClick={handleSaveNoteClick}
                      className="font-label text-label-sm text-light-secondary hover:underline"
                    >
                      Save Note
                    </button>
                  </div>
                  <textarea
                    id="q-personal-note"
                    rows={2}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Capture your clinical pearl or mnemonic for this question..."
                    className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-body-sm text-light-on-surface"
                  />
                  {noteSavedNotice && (
                    <p className="font-body text-body-sm text-success">{noteSavedNotice}</p>
                  )}
                </div>

                {/* Similar Questions */}
                {tutorQuestion.similarQuestionIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Similar questions:
                    </span>
                    {tutorQuestion.similarQuestionIds.map((sid) => {
                      const sq = byId.get(sid);
                      if (!sq) return null;
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => jumpToQuestionId(sid)}
                          className="font-label text-label-sm text-light-secondary hover:underline"
                        >
                          {sq.topic}: {sq.pattern}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* SRS Rating Row */}
                <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Schedule in Spaced-Repetition Due Queue:
                    </span>
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      {(['Again', 'Hard', 'Good', 'Easy'] as SrsRating[]).map((rating) => (
                        <button
                          key={rating}
                          type="button"
                          onClick={() => handleRateSrs(rating)}
                          className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface hover:bg-light-secondary-container"
                        >
                          {rating}
                        </button>
                      ))}
                    </div>
                  </div>
                  {srsNotice && <p className="font-body text-body-sm text-success">{srsNotice}</p>}
                </div>
              </section>
            )}
          </>
        ))}
    </div>
  );
}
