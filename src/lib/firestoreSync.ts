import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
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
import type {
  AccountProgress,
  CustomNote,
  FeedbackReport,
  FlashcardItem,
  McqQuestion,
  MistakeNote,
  MockHistoryEntry,
  OptionLetter,
  QuestionPattern,
  TutorMessage,
} from '../types';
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
const ANSWER_SHARD_SIZE = 500;
const MAX_ANSWER_SHARDS = 14; // up to 7,000+ answered MCQs synced cleanly without hitting 1 MB doc cap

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

function sortEntriesLatestFirst(
  answeredMap: AccountProgress['answeredMap'] | undefined
): Array<[string, AccountProgress['answeredMap'][string]]> {
  return Object.entries(answeredMap ?? {}).sort((a, b) =>
    (b[1]?.answeredAt ?? '').localeCompare(a[1]?.answeredAt ?? '')
  );
}

function buildProgressFields(user: User, acct: AccountProgress) {
  const displayName = clampStr(user.displayName ?? '', 120);
  const topAnswers: AccountProgress['answeredMap'] = {};
  for (const [k, v] of sortEntriesLatestFirst(acct.answeredMap).slice(0, ANSWER_SHARD_SIZE)) {
    topAnswers[k] = v;
  }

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
    answeredMap: topAnswers,
    flaggedIds: (Array.isArray(acct.flaggedIds) ? acct.flaggedIds : [])
      .map((id) => safeId(String(id)))
      .slice(0, 500),
    srsQueue: (Array.isArray(acct.srsQueue) ? acct.srsQueue : []).slice(0, 500),
    reviewedCards: clampNum(acct.reviewedCards, 1000000),
    completedStationIds: (Array.isArray(acct.completedStationIds) ? acct.completedStationIds : [])
      .map((id) => safeId(String(id)))
      .slice(0, 150),
    topicStats: sanitizeMap(acct.topicStats, 100),
    bookCompleted: sanitizeMap(acct.bookCompleted, 30),
  };
  return displayName ? { ...base, displayName } : base;
}

async function saveStudyRecord(
  uid: string,
  recordId: string,
  payloadJson: unknown
): Promise<void> {
  const safeKey = safeId(recordId);
  const path = `users/${uid}/studyRecords/${safeKey}`;
  const serialized = JSON.stringify(payloadJson ?? {});
  // Respect Firestore 1 MiB document size ceiling cleanly
  if (serialized.length > 900_000) return;
  try {
    await setDoc(doc(db, 'users', uid, 'studyRecords', safeKey), {
      ownerId: uid,
      recordKey: safeKey,
      payloadJson: serialized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function syncExtendedUserRecords(uid: string, acct: AccountProgress): Promise<void> {
  await Promise.all([
    saveStudyRecord(uid, 'vault', {
      notesMap: acct.notesMap ?? {},
      customNotes: (acct.customNotes ?? []).slice(-300),
      mistakeNotes: (acct.mistakeNotes ?? []).slice(-300),
      encryptedNotesVault: acct.encryptedNotesVault ?? null,
      hasE2EKey: Boolean(acct.hasE2EKey),
    }),
    saveStudyRecord(uid, 'history', {
      personalFlashcards: (acct.personalFlashcards ?? []).slice(-400),
      mockHistory: (acct.mockHistory ?? []).slice(-100),
      feedbackReports: (acct.feedbackReports ?? []).slice(-100),
      tutorHistory: (acct.tutorHistory ?? []).slice(-100),
      stationRatings: sanitizeMap(acct.stationRatings, 150),
    }),
    saveStudyRecord(uid, 'settings', {
      onboarding: acct.onboarding,
      preferences: acct.preferences,
      timetable: acct.timetable ?? null,
    }),
  ]);

  // Shard overflow answers beyond the first 500 so all 6,208+ answers sync without truncation
  const overflow = sortEntriesLatestFirst(acct.answeredMap).slice(ANSWER_SHARD_SIZE);
  const shardCount = Math.min(MAX_ANSWER_SHARDS, Math.ceil(overflow.length / ANSWER_SHARD_SIZE));
  for (let i = 0; i < shardCount; i++) {
    const chunk: AccountProgress['answeredMap'] = {};
    for (const [k, v] of overflow.slice(i * ANSWER_SHARD_SIZE, (i + 1) * ANSWER_SHARD_SIZE)) {
      chunk[k] = v;
    }
    await saveStudyRecord(uid, `answers_${i}`, chunk);
  }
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

    // Load sharded extended records (vault, notes, history, prefs, overflow answers)
    try {
      const recQuery = query(
        collection(db, 'users', uid, 'studyRecords'),
        where('ownerId', '==', uid),
        limit(20)
      );
      const recSnap = await getDocs(recQuery);
      recSnap.forEach((docSnap) => {
        const data = docSnap.data() as { recordKey?: string; payloadJson?: string };
        if (typeof data.payloadJson !== 'string') return;
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(data.payloadJson) as Record<string, unknown>;
        } catch {
          return;
        }
        const key = data.recordKey || docSnap.id;
        if (key === 'vault') {
          if (parsed.notesMap && typeof parsed.notesMap === 'object') {
            progress.notesMap = parsed.notesMap as AccountProgress['notesMap'];
          }
          if (Array.isArray(parsed.customNotes)) {
            progress.customNotes = parsed.customNotes as CustomNote[];
          }
          if (Array.isArray(parsed.mistakeNotes)) {
            progress.mistakeNotes = parsed.mistakeNotes as MistakeNote[];
          }
          if (parsed.encryptedNotesVault && typeof parsed.encryptedNotesVault === 'object') {
            progress.encryptedNotesVault = parsed.encryptedNotesVault as AccountProgress['encryptedNotesVault'];
          }
          progress.hasE2EKey = Boolean(parsed.hasE2EKey);
        } else if (key === 'history') {
          if (Array.isArray(parsed.personalFlashcards)) {
            progress.personalFlashcards = parsed.personalFlashcards as FlashcardItem[];
          }
          if (Array.isArray(parsed.mockHistory)) {
            progress.mockHistory = parsed.mockHistory as MockHistoryEntry[];
          }
          if (Array.isArray(parsed.feedbackReports)) {
            progress.feedbackReports = parsed.feedbackReports as FeedbackReport[];
          }
          if (Array.isArray(parsed.tutorHistory)) {
            progress.tutorHistory = parsed.tutorHistory as TutorMessage[];
          }
          if (parsed.stationRatings && typeof parsed.stationRatings === 'object') {
            progress.stationRatings = parsed.stationRatings as AccountProgress['stationRatings'];
          }
        } else if (key === 'settings') {
          if (parsed.onboarding && typeof parsed.onboarding === 'object') {
            progress.onboarding = {
              ...progress.onboarding,
              ...(parsed.onboarding as AccountProgress['onboarding']),
            };
          }
          if (parsed.preferences && typeof parsed.preferences === 'object') {
            progress.preferences = {
              ...progress.preferences,
              ...(parsed.preferences as AccountProgress['preferences']),
            };
          }
          if (parsed.timetable && typeof parsed.timetable === 'object') {
            progress.timetable = parsed.timetable as AccountProgress['timetable'];
          }
        } else if (key.startsWith('answers_')) {
          progress.answeredMap = {
            ...(parsed as AccountProgress['answeredMap']),
            ...progress.answeredMap,
          };
        }
      });
    } catch {
      // Gracefully keep primary progress if extended records aren't yet created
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
    await syncExtendedUserRecords(user.uid, acct);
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
    await syncExtendedUserRecords(user.uid, acct);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudUserData(uid: string): Promise<void> {
  try {
    const recSnap = await getDocs(
      query(collection(db, 'users', uid, 'studyRecords'), where('ownerId', '==', uid), limit(20))
    );
    await Promise.all(recSnap.docs.map((d) => deleteDoc(d.ref)));
  } catch {
    // ignore missing subcollection
  }
  try {
    const genSnap = await getDocs(
      query(collection(db, 'users', uid, 'generatedQuestions'), where('ownerId', '==', uid), limit(100))
    );
    await Promise.all(genSnap.docs.map((d) => deleteDoc(d.ref)));
  } catch {
    // ignore missing subcollection
  }
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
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

function mergeById<T extends { id: string }>(cloudItems: T[] = [], localItems: T[] = [], maxItems = 300): T[] {
  const map = new Map<string, T>();
  for (const item of cloudItems) {
    if (item?.id) map.set(item.id, item);
  }
  for (const item of localItems) {
    if (item?.id) map.set(item.id, item);
  }
  return Array.from(map.values()).slice(-maxItems);
}

/**
 * Merges local browser progress with cloud progress non-destructively so
 * records created on both devices are unioned rather than dropped.
 */
export function mergeAccountProgress(
  local: AccountProgress,
  cloud: AccountProgress
): AccountProgress {
  const mergedAnswered = { ...cloud.answeredMap, ...local.answeredMap };
  for (const [qid, cVal] of Object.entries(cloud.answeredMap ?? {})) {
    const lVal = local.answeredMap?.[qid];
    if (lVal && (cVal.answeredAt ?? '') > (lVal.answeredAt ?? '')) {
      mergedAnswered[qid] = cVal;
    }
  }

  const mergedFlags = Array.from(new Set([...(cloud.flaggedIds ?? []), ...(local.flaggedIds ?? [])])).slice(0, 500);
  const mergedStations = Array.from(
    new Set([...(cloud.completedStationIds ?? []), ...(local.completedStationIds ?? [])])
  ).slice(0, 150);
  const mergedDays = Array.from(
    new Set([...(cloud.completedDays ?? []), ...(local.completedDays ?? [])])
  ).slice(0, 7);

  const srsById = new Map<string, AccountProgress['srsQueue'][number]>();
  for (const item of [...(cloud.srsQueue ?? []), ...(local.srsQueue ?? [])]) {
    srsById.set(item.itemId, item);
  }

  const genById = new Map<string, McqQuestion>();
  for (const q of [...(cloud.generatedQuestions ?? []), ...(local.generatedQuestions ?? [])]) {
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

  const cloudVaultTs = cloud.encryptedNotesVault?.updatedAt ?? '';
  const localVaultTs = local.encryptedNotesVault?.updatedAt ?? '';
  const latestVault =
    cloudVaultTs >= localVaultTs
      ? (cloud.encryptedNotesVault ?? local.encryptedNotesVault ?? null)
      : (local.encryptedNotesVault ?? cloud.encryptedNotesVault ?? null);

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
    srsQueue: Array.from(srsById.values()).slice(0, 500),
    reviewedCards: Math.max(local.reviewedCards, cloud.reviewedCards),
    completedStationIds: mergedStations,
    topicStats: mergedTopicStats,
    bookCompleted: mergedBookCompleted,
    generatedQuestions: Array.from(genById.values()).slice(-100),
    notesMap: { ...(cloud.notesMap ?? {}), ...(local.notesMap ?? {}) },
    customNotes: mergeById(cloud.customNotes ?? [], local.customNotes ?? [], 300),
    mistakeNotes: mergeById(cloud.mistakeNotes ?? [], local.mistakeNotes ?? [], 300),
    personalFlashcards: mergeById(cloud.personalFlashcards ?? [], local.personalFlashcards ?? [], 400),
    mockHistory: mergeById(cloud.mockHistory ?? [], local.mockHistory ?? [], 100),
    feedbackReports: mergeById(cloud.feedbackReports ?? [], local.feedbackReports ?? [], 100),
    tutorHistory: mergeById(cloud.tutorHistory ?? [], local.tutorHistory ?? [], 100),
    stationRatings: { ...(cloud.stationRatings ?? {}), ...(local.stationRatings ?? {}) },
    onboarding: local.onboarding?.completed ? local.onboarding : cloud.onboarding ?? local.onboarding,
    preferences: local.preferences ?? cloud.preferences,
    encryptedNotesVault: latestVault,
    hasE2EKey: Boolean(local.hasE2EKey || cloud.hasE2EKey),
    timetable: local.timetable ?? cloud.timetable ?? null,
  };
}
