import type {
  AccountProgress,
  AppStorageState,
  McqQuestion,
  OptionLetter,
  SrsRating,
} from '../types';

export const STORAGE_KEY = 'amc_masterflo_app_v1';

/** Returns local calendar date key in YYYY-MM-DD (avoids UTC midnight drift). */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Exact integer day delta (toKey - fromKey). Returns 0 if either key is invalid. */
export function diffCalendarDays(fromKey: string | null | undefined, toKey: string): number {
  if (!fromKey || !/^\d{4}-\d{2}-\d{2}$/.test(fromKey) || !/^\d{4}-\d{2}-\d{2}$/.test(toKey)) {
    return 0;
  }
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86400000);
}

/** Mon=0, Tue=1, Wed=2, Thu=3, Fri=4, Sat=5, Sun=6 */
export function getWeekdayIndex(date: Date = new Date()): number {
  const day = date.getDay(); // 0=Sun..6=Sat
  return day === 0 ? 6 : day - 1;
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

function getWeekStartKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const offset = getWeekdayIndex(dt);
  dt.setDate(dt.getDate() - offset);
  return getLocalDateKey(dt);
}

export function createEmptyAccount(): AccountProgress {
  return {
    xp: 0,
    todayXp: 0,
    streak: 0,
    freezes: 2,
    lastActiveDate: null,
    lastGoalDate: null,
    completedDays: [],
    answeredMap: {},
    flaggedIds: [],
    srsQueue: [],
    reviewedCards: 0,
    completedStationIds: [],
    topicStats: {},
    bookCompleted: {},
    generatedQuestions: [],
    notesMap: {},
    personalFlashcards: [],
    mockHistory: [],
    feedbackReports: [],
    tutorHistory: [],
    stationRatings: {},
    onboarding: {
      completed: false,
      examGoal: 'both',
      examDate: '',
      hoursPerWeek: 12,
      priorExperience: 'clinical_practice',
      englishProficiency: 'oet_b',
    },
    preferences: {
      theme: 'light',
      textScale: 'standard',
      reducedMotion: false,
      captionsEnabled: true,
      offlinePacks: ['core-reference'],
      lastOfflineSyncAt: null,
    },
    encryptedNotesVault: null,
    hasE2EKey: false,
  };
}

export interface StreakReconciliationResult {
  account: AccountProgress;
  notice: string | null;
  changed: boolean;
}

/**
 * Reconciles daily XP rollover and missed-day streak rules:
 * - Resets todayXp to 0 when the calendar day advances.
 * - Uses 1 freeze per missed calendar day while keeping the streak intact.
 * - If missed days exceed available freezes, spends remaining freezes and resets streak to 0.
 */
export function reconcileStreakWithNotice(
  acct: AccountProgress,
  todayKey: string = getLocalDateKey()
): StreakReconciliationResult {
  let changed = false;
  let notice: string | null = null;
  let { todayXp, streak, freezes, lastActiveDate, lastGoalDate, completedDays } = acct;

  // Normalize missing fields from older saved accounts
  const normalizedGoalDate = lastGoalDate ?? (streak > 0 ? lastActiveDate : null);
  if (lastGoalDate === undefined && normalizedGoalDate !== null) {
    lastGoalDate = normalizedGoalDate;
    changed = true;
  }

  // Reset daily XP when starting a new calendar day
  if (lastActiveDate && lastActiveDate !== todayKey) {
    if (todayXp !== 0) {
      todayXp = 0;
      changed = true;
    }
    // Clear weekly checkmarks if we entered a new Monday-Sunday week
    const prevWeekStart = getWeekStartKey(lastActiveDate);
    const currWeekStart = getWeekStartKey(todayKey);
    if (prevWeekStart !== currWeekStart && completedDays.length > 0) {
      completedDays = [];
      changed = true;
    }
  }

  // Evaluate missed calendar days since last completed daily goal
  if (streak > 0 && lastGoalDate) {
    const gap = diffCalendarDays(lastGoalDate, todayKey);
    if (gap > 1) {
      const missedDays = gap - 1;
      if (freezes >= missedDays) {
        freezes = freezes - missedDays;
        // Advance lastGoalDate to yesterday so the same missed days are not charged again
        lastGoalDate = getPreviousDateKey(todayKey);
        changed = true;
        notice =
          missedDays === 1
            ? `1 streak freeze used to protect your ${streak}-day streak.`
            : `${missedDays} streak freezes used to protect your ${streak}-day streak.`;
      } else {
        freezes = 0;
        streak = 0;
        lastGoalDate = null;
        completedDays = [];
        changed = true;
        notice = 'Missed days exceeded your available freezes — streak reset to 0.';
      }
    }
  }

  if (!changed) {
    return { account: acct, notice: null, changed: false };
  }

  return {
    account: {
      ...acct,
      todayXp,
      streak,
      freezes,
      lastGoalDate: lastGoalDate ?? null,
      completedDays,
    },
    notice,
    changed: true,
  };
}

function normalizeAccount(raw: Partial<AccountProgress> | undefined): AccountProgress {
  const empty = createEmptyAccount();
  if (!raw || typeof raw !== 'object') return empty;
  return {
    ...empty,
    ...raw,
    lastActiveDate: typeof raw.lastActiveDate === 'string' && raw.lastActiveDate ? raw.lastActiveDate : null,
    lastGoalDate:
      typeof raw.lastGoalDate === 'string' && raw.lastGoalDate
        ? raw.lastGoalDate
        : raw.streak && raw.streak > 0 && typeof raw.lastActiveDate === 'string' && raw.lastActiveDate
          ? raw.lastActiveDate
          : null,
    completedDays: Array.isArray(raw.completedDays) ? raw.completedDays : [],
    answeredMap: raw.answeredMap && typeof raw.answeredMap === 'object' ? raw.answeredMap : {},
    flaggedIds: Array.isArray(raw.flaggedIds) ? raw.flaggedIds : [],
    srsQueue: Array.isArray(raw.srsQueue) ? raw.srsQueue : [],
    completedStationIds: Array.isArray(raw.completedStationIds) ? raw.completedStationIds : [],
    topicStats: raw.topicStats && typeof raw.topicStats === 'object' ? raw.topicStats : {},
    bookCompleted: raw.bookCompleted && typeof raw.bookCompleted === 'object' ? raw.bookCompleted : {},
    generatedQuestions: Array.isArray(raw.generatedQuestions) ? raw.generatedQuestions : [],
    notesMap: raw.notesMap && typeof raw.notesMap === 'object' ? raw.notesMap : {},
    personalFlashcards: Array.isArray(raw.personalFlashcards) ? raw.personalFlashcards : [],
    mockHistory: Array.isArray(raw.mockHistory) ? raw.mockHistory : [],
    feedbackReports: Array.isArray(raw.feedbackReports) ? raw.feedbackReports : [],
    tutorHistory: Array.isArray(raw.tutorHistory) ? raw.tutorHistory : [],
    stationRatings: raw.stationRatings && typeof raw.stationRatings === 'object' ? raw.stationRatings : {},
    onboarding: {
      ...empty.onboarding,
      ...(raw.onboarding && typeof raw.onboarding === 'object' ? raw.onboarding : {}),
    },
    preferences: {
      ...empty.preferences,
      ...(raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : {}),
      offlinePacks: Array.isArray(raw.preferences?.offlinePacks)
        ? raw.preferences.offlinePacks
        : empty.preferences.offlinePacks,
    },
    encryptedNotesVault: raw.encryptedNotesVault ?? null,
    hasE2EKey: Boolean(raw.hasE2EKey),
  };
}

export function loadStorageState(): AppStorageState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        email: '',
        isAuthenticated: false,
        xp: 0,
        streak: 0,
        accounts: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppStorageState>;
    const email = typeof parsed.email === 'string' ? parsed.email.trim() : '';
    const accounts: Record<string, AccountProgress> = {};
    if (parsed.accounts && typeof parsed.accounts === 'object') {
      for (const [k, v] of Object.entries(parsed.accounts)) {
        accounts[k] = normalizeAccount(v);
      }
    }
    const active = email && accounts[email] ? reconcileStreakWithNotice(accounts[email]).account : createEmptyAccount();
    if (email && accounts[email]) {
      accounts[email] = active;
    }
    return {
      email,
      isAuthenticated: Boolean(parsed.isAuthenticated && email),
      xp: active.xp,
      streak: active.streak,
      accounts,
    };
  } catch {
    return {
      email: '',
      isAuthenticated: false,
      xp: 0,
      streak: 0,
      accounts: {},
    };
  }
}

/**
 * Returns the richest local progress snapshot already saved in this browser
 * (including any pre-migration account such as older preview sessions) so it
 * can be carried over non-destructively into the user's cloud account on login.
 */
export function getLegacyLocalProgress(state: AppStorageState, targetEmail?: string): AccountProgress {
  const entries = Object.entries(state.accounts ?? {});
  if (entries.length === 0) return createEmptyAccount();

  const normalizedEmail = targetEmail?.trim().toLowerCase();
  if (normalizedEmail) {
    const exact = entries.find(([k]) => k.toLowerCase() === normalizedEmail);
    if (exact) return normalizeAccount(exact[1]);
  }

  // Otherwise pick the local account with the most activity to carry over
  let best = createEmptyAccount();
  let bestScore = -1;
  for (const [, acct] of entries) {
    const norm = normalizeAccount(acct);
    const score =
      Object.keys(norm.answeredMap).length * 10 +
      norm.completedStationIds.length * 25 +
      norm.generatedQuestions.length * 5 +
      norm.xp;
    if (score > bestScore) {
      bestScore = score;
      best = norm;
    }
  }
  return best;
}

export function saveStorageState(state: AppStorageState): void {
  try {
    const active = state.email && state.accounts[state.email] ? state.accounts[state.email] : createEmptyAccount();
    const payload: AppStorageState = {
      ...state,
      xp: active.xp,
      streak: active.streak,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getActiveAccount(state: AppStorageState): AccountProgress {
  if (!state.email) return createEmptyAccount();
  return state.accounts[state.email] ?? createEmptyAccount();
}

export function withActiveAccount(
  state: AppStorageState,
  updater: (acct: AccountProgress) => AccountProgress
): AppStorageState {
  if (!state.email) return state;
  const current = getActiveAccount(state);
  const nextAccount = updater(current);
  const next: AppStorageState = {
    ...state,
    xp: nextAccount.xp,
    streak: nextAccount.streak,
    accounts: {
      ...state.accounts,
      [state.email]: nextAccount,
    },
  };
  saveStorageState(next);
  return next;
}

export function addXp(acct: AccountProgress, amount: number): AccountProgress {
  const todayKey = getLocalDateKey();
  const todayIdx = getWeekdayIndex();
  const reconciled = reconcileStreakWithNotice(acct, todayKey).account;
  const nextXp = reconciled.xp + amount;
  const nextTodayXp = reconciled.todayXp + amount;

  let nextStreak = reconciled.streak;
  let nextGoalDate = reconciled.lastGoalDate ?? null;
  let nextDays = reconciled.completedDays;

  if (nextTodayXp >= 50 && nextGoalDate !== todayKey) {
    // Only increment by 1 the first time today's 50 XP goal is reached
    nextStreak = nextStreak + 1;
    nextGoalDate = todayKey;
    if (!nextDays.includes(todayIdx)) {
      nextDays = [...nextDays, todayIdx].sort((a, b) => a - b);
    }
  }

  return {
    ...reconciled,
    xp: nextXp,
    todayXp: nextTodayXp,
    streak: nextStreak,
    lastActiveDate: todayKey,
    lastGoalDate: nextGoalDate,
    completedDays: nextDays,
  };
}

export function toggleTodayGoalState(acct: AccountProgress): AccountProgress {
  const todayKey = getLocalDateKey();
  const reconciled = reconcileStreakWithNotice(acct, todayKey).account;

  if (reconciled.todayXp < 50) {
    return addXp(reconciled, 50 - reconciled.todayXp);
  }

  // Never erase XP already earned from MCQs, flashcards, or OSCE stations today
  return reconciled;
}

export function recordMcqAnswer(
  acct: AccountProgress,
  questionId: string,
  trackId: string,
  specialty: string,
  selected: OptionLetter,
  correct: boolean,
  timeTakenSec?: number
): AccountProgress {
  const prevAnswer = acct.answeredMap[questionId];
  const alreadyAnswered = Boolean(prevAnswer);
  const nextAnswered = {
    ...acct.answeredMap,
    [questionId]: {
      ...prevAnswer,
      selected,
      correct,
      answeredAt: new Date().toISOString(),
      ...(typeof timeTakenSec === 'number' && Number.isFinite(timeTakenSec)
        ? { timeTakenSec: Math.max(0, Math.round(timeTakenSec)) }
        : {}),
    },
  };

  const prevTopic = acct.topicStats[specialty] ?? { specialty, attempted: 0, correct: 0 };
  const nextTopicStats = alreadyAnswered
    ? acct.topicStats
    : {
        ...acct.topicStats,
        [specialty]: {
          specialty,
          attempted: prevTopic.attempted + 1,
          correct: prevTopic.correct + (correct ? 1 : 0),
        },
      };

  const nextBookCompleted = alreadyAnswered
    ? acct.bookCompleted
    : {
        ...acct.bookCompleted,
        [trackId]: (acct.bookCompleted[trackId] ?? 0) + 1,
      };

  const withRecord: AccountProgress = {
    ...acct,
    answeredMap: nextAnswered,
    topicStats: nextTopicStats,
    bookCompleted: nextBookCompleted,
  };

  return addXp(withRecord, 10);
}

export function scheduleSrsItem(
  acct: AccountProgress,
  itemId: string,
  label: string,
  rating: SrsRating,
  context: 'flashcard' | 'qbank' = 'qbank'
): AccountProgress {
  let intervalDays: number;
  let dueMs: number;

  if (context === 'flashcard') {
    if (rating === 'Again') {
      intervalDays = 0;
      dueMs = 10 * 60 * 1000; // 10 minutes
    } else if (rating === 'Hard') {
      intervalDays = 1;
      dueMs = 86400000;
    } else if (rating === 'Good') {
      intervalDays = 4;
      dueMs = 4 * 86400000;
    } else {
      intervalDays = 7;
      dueMs = 7 * 86400000;
    }
  } else {
    const daysByRating: Record<SrsRating, number> = {
      Again: 1,
      Hard: 2,
      Good: 4,
      Easy: 7,
    };
    intervalDays = daysByRating[rating];
    dueMs = intervalDays * 86400000;
  }

  const dueAt = new Date(Date.now() + dueMs).toISOString();
  const filtered = acct.srsQueue.filter((item) => item.itemId !== itemId);
  return {
    ...acct,
    srsQueue: [...filtered, { itemId, label, rating, intervalDays, dueAt }],
  };
}

/** Returns only SRS items whose dueAt timestamp is now or in the past. */
export function getDueSrsItems(
  acct: AccountProgress,
  nowMs: number = Date.now()
): AccountProgress['srsQueue'] {
  return (acct.srsQueue ?? []).filter((item) => {
    const dueTime = Date.parse(item.dueAt);
    return Number.isFinite(dueTime) && dueTime <= nowMs;
  });
}

export function addGeneratedQuestion(
  acct: AccountProgress,
  question: McqQuestion
): AccountProgress {
  const existing = Array.isArray(acct.generatedQuestions) ? acct.generatedQuestions : [];
  if (existing.some((q) => q.id === question.id)) return acct;
  // Cap persisted AI-generated questions at 100 to protect localStorage quota
  const next = [...existing, { ...question, isGenerated: true }].slice(-100);
  return {
    ...acct,
    generatedQuestions: next,
  };
}

export interface Amc1ScoreMeta {
  score: number;
  answeredCount: number;
  correctCount: number;
  accuracyPct: number;
  isCalibrated: boolean;
  passed: boolean;
}

/**
 * Strict AMC Part 1 projection anchored to a 62.5% raw accuracy pass mark (250/500).
 * 0% -> 0, 50% -> 200, 62.5% -> 250, 75% -> 333, 100% -> 500.
 */
export function getProjectedAmc1Score(acct: AccountProgress): number {
  const entries = Object.values(acct.answeredMap);
  if (entries.length === 0) return 0;
  const correctCount = entries.filter((e) => e.correct).length;
  const accuracy = correctCount / entries.length;
  const raw =
    accuracy <= 0.625
      ? (accuracy / 0.625) * 250
      : 250 + ((accuracy - 0.625) / 0.375) * 250;
  return Math.min(500, Math.max(0, Math.round(raw)));
}

export function getAmc1ScoreMeta(acct: AccountProgress): Amc1ScoreMeta {
  const entries = Object.values(acct.answeredMap);
  const answeredCount = entries.length;
  const correctCount = entries.filter((e) => e.correct).length;
  const accuracyPct = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const score = getProjectedAmc1Score(acct);
  return {
    score,
    answeredCount,
    correctCount,
    accuracyPct,
    isCalibrated: answeredCount >= 10,
    passed: score >= 250,
  };
}
