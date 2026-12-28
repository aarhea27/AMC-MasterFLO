import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { AccountProgress, McqQuestion, OptionLetter, QuestionPattern } from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { createEmptyAccount } from './storage';

const VALID_PATTERNS: QuestionPattern[] = [
  'Diagnosis',
  'Next Step',
  'Management',
  'Investigation',
  'Prescribing',
  'Red Flags',
  'Screening',
  'Examination',
  'Ethics & Communication',
];

const OPTION_LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];

function safeId(raw: string, fallback = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

function clampStr(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.slice(0, maxLen);
}

function clampNum(raw: unknown, maxVal: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(maxVal, raw));
}

function sanitizeMap<T>(raw: Record<string, T> | undefined, maxKeys: number): Record<string, T> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, T> = {};
  const keys = Object.keys(raw).slice(0, maxKeys);
  for (const key of keys) {
    out[key] = raw[key];
  }
  return out;
}

function buildProgressFields(user: User, acct: AccountProgress) {
  const displayName = clampStr(user.displayName ?? '', 120);
  const base = {
    email: clampStr(user.email ?? '', 254),
    xp: clampNum(acct.xp, 10000000),
    todayXp: clampNum(acct.todayXp, 100000),
    streak: clampNum(acct.streak, 100000),
    freezes: clampNum(acct.freezes, 100),
    lastActiveDate: clampStr(acct.lastActiveDate ?? '', 20),
    lastGoalDate: clampStr(acct.lastGoalDate ?? '', 20),
    completedDays: (Array.isArray(acct.completedDays) ? acct.completedDays : [])
      .filter((d) => typeof d === 'number' && Number.isFinite(d))
      .slice(0, 7),
    answeredMap: sanitizeMap(acct.answeredMap, 500),
    flaggedIds: (Array.isArray(acct.flaggedIds) ? acct.flaggedIds : [])
      .map((id) => safeId(String(id)))
      .slice(0, 200),
    srsQueue: (Array.isArray(acct.srsQueue) ? acct.srsQueue : []).slice(0, 200),
    reviewedCards: clampNum(acct.reviewedCards, 1000000),
    completedStationIds: (Array.isArray(acct.completedStationIds) ? acct.completedStationIds : [])
      .map((id) => safeId(String(id)))
      .slice(0, 50),
    topicStats: sanitizeMap(acct.topicStats, 100),
    bookCompleted: sanitizeMap(acct.bookCompleted, 30),
  };
  return displayName ? { ...base, displayName } : base;
}

export interface CloudUserData {
  exists: boolean;
  progress: AccountProgress;
  createdAt?: Timestamp | null;
}

export async function loadCloudUserData(uid: string): Promise<CloudUserData> {
  const userPath = `users/${uid}`;
  let exists = false;
  let progress = createEmptyAccount();
  let createdAt: Timestamp | null = null;

  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      exists = true;
      const d = snap.data() as Record<string, unknown>;
      createdAt = (d.createdAt as Timestamp) ?? null;
      progress = {
        ...createEmptyAccount(),
        xp: clampNum(d.xp, 10000000),
        todayXp: clampNum(d.todayXp, 100000),
        streak: clampNum(d.streak, 100000),
        freezes: clampNum(d.freezes, 100),
        lastActiveDate: typeof d.lastActiveDate === 'string' && d.lastActiveDate ? d.lastActiveDate : null,
        lastGoalDate:
          typeof d.lastGoalDate === 'string' && d.lastGoalDate
            ? d.lastGoalDate
            : typeof d.streak === 'number' && d.streak > 0 && typeof d.lastActiveDate === 'string' && d.lastActiveDate
              ? d.lastActiveDate
              : null,
        completedDays: Array.isArray(d.completedDays) ? (d.completedDays as number[]) : [],
        answeredMap:
          d.answeredMap && typeof d.answeredMap === 'object'
            ? (d.answeredMap as AccountProgress['answeredMap'])
            : {},
        flaggedIds: Array.isArray(d.flaggedIds) ? (d.flaggedIds as string[]) : [],
        srsQueue: Array.isArray(d.srsQueue) ? (d.srsQueue as AccountProgress['srsQueue']) : [],
        reviewedCards: clampNum(d.reviewedCards, 1000000),
        completedStationIds: Array.isArray(d.completedStationIds)
          ? (d.completedStationIds as string[])
          : [],
        topicStats:
          d.topicStats && typeof d.topicStats === 'object'
            ? (d.topicStats as AccountProgress['topicStats'])
            : {},
        bookCompleted:
          d.bookCompleted && typeof d.bookCompleted === 'object'
            ? (d.bookCompleted as AccountProgress['bookCompleted'])
            : {},
        generatedQuestions: [],
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (exists) {
    const genPath = `users/${uid}/generatedQuestions`;
    try {
      const q = query(
        collection(db, 'users', uid, 'generatedQuestions'),
        where('ownerId', '==', uid),
        limit(100)
      );
      const qs = await getDocs(q);
      const generated: McqQuestion[] = [];
      qs.forEach((docSnap) => {
        const g = docSnap.data() as Record<string, unknown>;
        if (typeof g.stem === 'string' && typeof g.leadIn === 'string' && Array.isArray(g.options)) {
          generated.push({
            id: typeof g.id === 'string' ? g.id : docSnap.id,
            trackId: typeof g.trackId === 'string' ? g.trackId : 'murtagh',
            specialty: typeof g.specialty === 'string' ? g.specialty : 'Clinical Medicine',
            pattern: VALID_PATTERNS.includes(g.pattern as QuestionPattern)
              ? (g.pattern as QuestionPattern)
              : 'Management',
            guideline: typeof g.guideline === 'string' ? g.guideline : '',
            stem: g.stem,
            leadIn: g.leadIn,
            options: g.options as McqQuestion['options'],
            correctOption: OPTION_LETTERS.includes(g.correctOption as OptionLetter)
              ? (g.correctOption as OptionLetter)
              : 'A',
            rationaleTitle: typeof g.rationaleTitle === 'string' ? g.rationaleTitle : '',
            rationaleBody: typeof g.rationaleBody === 'string' ? g.rationaleBody : '',
            rationalePoints: Array.isArray(g.rationalePoints)
              ? (g.rationalePoints as McqQuestion['rationalePoints'])
              : [],
            isGenerated: true,
          });
        }
      });
      progress.generatedQuestions = generated;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, genPath);
    }
  }

  return { exists, progress, createdAt };
}

export async function createCloudUserProgress(
  user: User,
  acct: AccountProgress
): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const payload = {
      ownerId: user.uid,
      ...buildProgressFields(user, acct),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', user.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudUserProgress(
  user: User,
  acct: AccountProgress
): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const payload = {
      ...buildProgressFields(user, acct),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'users', user.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCloudGeneratedQuestion(
  uid: string,
  question: McqQuestion
): Promise<void> {
  const qid = safeId(question.id);
  const path = `users/${uid}/generatedQuestions/${qid}`;
  try {
    const options = OPTION_LETTERS.map((ltr) => {
      const found = question.options.find((o) => o.letter === ltr);
      return { letter: ltr, text: clampStr(found?.text ?? '', 500) };
    });

    await setDoc(doc(db, 'users', uid, 'generatedQuestions', qid), {
      ownerId: uid,
      id: qid,
      trackId: safeId(question.trackId, 'murtagh').slice(0, 64),
      specialty: clampStr(question.specialty, 80),
      pattern: VALID_PATTERNS.includes(question.pattern) ? question.pattern : 'Management',
      guideline: clampStr(question.guideline, 160),
      stem: clampStr(question.stem, 2500),
      leadIn: clampStr(question.leadIn, 600),
      options,
      correctOption: OPTION_LETTERS.includes(question.correctOption)
        ? question.correctOption
        : 'A',
      rationaleTitle: clampStr(question.rationaleTitle, 200),
      rationaleBody: clampStr(question.rationaleBody, 2500),
      rationalePoints: (Array.isArray(question.rationalePoints)
        ? question.rationalePoints
        : []
      )
        .slice(0, 10)
        .map((pt) => ({
          drugOrOption: clampStr(pt?.drugOrOption ?? '', 160),
          explanation: clampStr(pt?.explanation ?? '', 600),
        })),
      isGenerated: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Merges local browser progress with cloud progress non-destructively so
 * existing study activity is retained when signing into an email account.
 */
export function mergeAccountProgress(
  local: AccountProgress,
  cloud: AccountProgress
): AccountProgress {
  const mergedAnswered = { ...local.answeredMap, ...cloud.answeredMap };
  const mergedFlags = Array.from(new Set([...(local.flaggedIds ?? []), ...(cloud.flaggedIds ?? [])])).slice(0, 200);
  const mergedStations = Array.from(
    new Set([...(local.completedStationIds ?? []), ...(cloud.completedStationIds ?? [])])
  ).slice(0, 50);
  const mergedDays = Array.from(
    new Set([...(local.completedDays ?? []), ...(cloud.completedDays ?? [])])
  ).slice(0, 7);

  const srsById = new Map<string, AccountProgress['srsQueue'][number]>();
  for (const item of [...(local.srsQueue ?? []), ...(cloud.srsQueue ?? [])]) {
    srsById.set(item.itemId, item);
  }

  const genById = new Map<string, McqQuestion>();
  for (const q of [...(local.generatedQuestions ?? []), ...(cloud.generatedQuestions ?? [])]) {
    genById.set(q.id, q);
  }

  const mergedTopicStats: AccountProgress['topicStats'] = { ...local.topicStats };
  for (const [k, v] of Object.entries(cloud.topicStats ?? {})) {
    const prev = mergedTopicStats[k];
    if (!prev || v.attempted >= prev.attempted) {
      mergedTopicStats[k] = v;
    }
  }

  const mergedBookCompleted: AccountProgress['bookCompleted'] = { ...local.bookCompleted };
  for (const [k, v] of Object.entries(cloud.bookCompleted ?? {})) {
    mergedBookCompleted[k] = Math.max(mergedBookCompleted[k] ?? 0, v);
  }

  const latestActive =
    (cloud.lastActiveDate ?? '') >= (local.lastActiveDate ?? '')
      ? cloud.lastActiveDate
      : local.lastActiveDate;
  const latestGoal =
    (cloud.lastGoalDate ?? '') >= (local.lastGoalDate ?? '')
      ? (cloud.lastGoalDate ?? null)
      : (local.lastGoalDate ?? null);

  return {
    ...createEmptyAccount(),
    xp: Math.max(local.xp, cloud.xp),
    todayXp:
      cloud.lastActiveDate && local.lastActiveDate && cloud.lastActiveDate !== local.lastActiveDate
        ? cloud.lastActiveDate > local.lastActiveDate
          ? cloud.todayXp
          : local.todayXp
        : Math.max(local.todayXp, cloud.todayXp),
    streak: Math.max(local.streak, cloud.streak),
    freezes: cloud.lastActiveDate ? cloud.freezes : Math.max(local.freezes, cloud.freezes),
    lastActiveDate: latestActive,
    lastGoalDate: latestGoal,
    completedDays: mergedDays,
    answeredMap: mergedAnswered,
    flaggedIds: mergedFlags,
    srsQueue: Array.from(srsById.values()).slice(0, 200),
    reviewedCards: Math.max(local.reviewedCards, cloud.reviewedCards),
    completedStationIds: mergedStations,
    topicStats: mergedTopicStats,
    bookCompleted: mergedBookCompleted,
    generatedQuestions: Array.from(genById.values()).slice(-100),
    notesMap: { ...(cloud.notesMap ?? {}), ...(local.notesMap ?? {}) },
    personalFlashcards: local.personalFlashcards?.length ? local.personalFlashcards : cloud.personalFlashcards ?? [],
    mockHistory: local.mockHistory?.length ? local.mockHistory : cloud.mockHistory ?? [],
    feedbackReports: local.feedbackReports?.length ? local.feedbackReports : cloud.feedbackReports ?? [],
    tutorHistory: local.tutorHistory?.length ? local.tutorHistory : cloud.tutorHistory ?? [],
    stationRatings: { ...(cloud.stationRatings ?? {}), ...(local.stationRatings ?? {}) },
    onboarding: local.onboarding?.completed ? local.onboarding : cloud.onboarding ?? local.onboarding,
    preferences: local.preferences ?? cloud.preferences,
    encryptedNotesVault: local.encryptedNotesVault ?? cloud.encryptedNotesVault ?? null,
    hasE2EKey: Boolean(local.hasE2EKey || cloud.hasE2EKey),
  };
}
