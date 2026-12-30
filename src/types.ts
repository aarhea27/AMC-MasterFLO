export type RouteId =
  | 'home'
  | 'practice'
  | 'qbank'
  | 'flashcards'
  | 'books'
  | 'amc2'
  | 'vault'
  | 'timetable'
  | 'tutor'
  | 'profile'
  | 'details'
  | 'signin';

export type OptionLetter = 'A' | 'B' | 'C' | 'D' | 'E';

export interface McqOption {
  letter: OptionLetter;
  text: string;
}

export interface DistractorNote {
  drugOrOption: string;
  explanation: string;
}

export type QuestionPattern =
  | 'Diagnosis'
  | 'Next Step'
  | 'Management'
  | 'Investigation'
  | 'Prescribing'
  | 'Red Flags'
  | 'Screening'
  | 'Examination'
  | 'Ethics & Communication';

export type AmcSubject =
  | 'Medicine'
  | 'Surgery'
  | 'Obstetrics & Gynaecology'
  | 'Paediatrics'
  | 'Psychiatry'
  | 'Dermatology'
  | 'ENT'
  | 'Ophthalmology'
  | 'Anaesthesia'
  | 'Pharmacology'
  | 'Orthopaedics';

export type ClinicalDomain =
  | 'Diagnosis'
  | 'Management'
  | 'Prescribing'
  | 'Investigation'
  | 'Ethics & Professional Practice'
  | 'Population Health & Screening'
  | 'Clinical Assessment';

export type QuestionDifficulty = 'Foundation' | 'Core' | 'Advanced';

export type ContentStatus =
  | 'drafted'
  | 'clinician-reviewed'
  | 'guideline-verified'
  | 'published';

export type ConfidenceRating = 'sure' | 'unsure' | 'guessed';

export type ErrorType =
  | 'knowledge_gap'
  | 'misread_stem'
  | 'guideline_outdated'
  | 'careless';

export interface SourceCitation {
  name: string;
  edition: string;
  year: number;
  url?: string;
}

export interface ErrataEntry {
  version: string;
  date: string;
  summary: string;
  reviewer: string;
}

export interface VideoExplanationMeta {
  status: 'available' | 'coming_soon';
  durationSec: number;
  hlsUrl?: string;
  transcript: string;
  captionsEnabled?: boolean;
  scriptSections: {
    stemSummary: string;
    reasoning: string;
    correctAnswer: string;
    topTraps: [string, string];
  };
}

export interface McqQuestion {
  id: string;
  trackId: string;
  specialty: string;
  pattern: QuestionPattern;
  guideline: string;
  stem: string;
  leadIn: string;
  options: McqOption[];
  correctOption: OptionLetter;
  rationaleTitle: string;
  rationaleBody: string;
  rationalePoints: DistractorNote[];
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  isGenerated?: boolean;
  // Enriched 3-level blueprint & governance metadata (optional on raw items, hydrated via blueprint.ts)
  subject?: AmcSubject;
  topic?: string;
  subtopic?: string;
  domain?: ClinicalDomain;
  difficulty?: QuestionDifficulty;
  highYield?: boolean;
  learningObjective?: string;
  keyLearningPoint?: string;
  commonTrap?: string;
  citation?: SourceCitation;
  provenance?: string;
  reviewStatus?: ContentStatus;
  clinicianReviewedAt?: string;
  guidelineVerifiedAt?: string;
  relatedTopic?: string;
  similarQuestionIds?: string[];
  errata?: ErrataEntry[];
  video?: VideoExplanationMeta;
  // Past 2-Year High-Yield Recall & Blue Book taxonomy metadata
  isRecall?: boolean;
  recallMeta?: {
    examMonth: string;
    repeatCount: number;
    sourceTheme: string;
    verifiedGuideline: string;
    patientGroup: string;
    clinicianTask: string;
    systemCode: string;
    blueBookUpdateNote?: string;
  };
  patientGroup?: string;
  clinicianTask?: string;
  systemCode?: string;
  functionCode?: string;
  anthologyRef?: string;
}

export interface EnrichedMcqQuestion extends McqQuestion {
  subject: AmcSubject;
  topic: string;
  subtopic: string;
  domain: ClinicalDomain;
  difficulty: QuestionDifficulty;
  highYield: boolean;
  learningObjective: string;
  keyLearningPoint: string;
  commonTrap: string;
  citation: SourceCitation;
  provenance: string;
  reviewStatus: ContentStatus;
  clinicianReviewedAt: string;
  guidelineVerifiedAt: string;
  relatedTopic: string;
  similarQuestionIds: string[];
  errata: ErrataEntry[];
  video: VideoExplanationMeta;
}

export type SrsRating = 'Again' | 'Hard' | 'Good' | 'Easy';

export interface FlashcardItem {
  id: string;
  deckId:
    | 'murtagh'
    | 'etg-amh'
    | 'rch'
    | 'racgp'
    | 'personal'
    | 'medicine'
    | 'surgery'
    | 'obgyn'
    | 'paediatrics'
    | 'psychiatry'
    | 'dermatology'
    | 'ent'
    | 'ophthalmology'
    | 'anaesthesia'
    | 'pharmacology'
    | 'orthopaedics';
  deckTag: string;
  question: string;
  hint: string;
  answer: string;
  sourceQuestionId?: string;
  createdAt?: string;
}

export interface FlashcardDeck {
  id: FlashcardItem['deckId'];
  source: string;
  cardCountLabel: string;
  title: string;
  description: string;
}

export interface ReferenceBook {
  id: string;
  trackLabel: string;
  searchKeywords: string;
  mcqCount: number;
  title: string;
  description: string;
  ctaLabel: string;
  destination: 'qbank' | 'amc2';
  featured?: boolean;
}

export interface OsceMessage {
  id: string;
  role: 'patient' | 'candidate';
  sender: string;
  text: string;
}

export type OsceCategory =
  | 'History Taking'
  | 'Physical Examination'
  | 'Counselling & Management'
  | 'Breaking Bad News'
  | 'Emergency & Acute Care'
  | 'Ethics & Cultural Safety';

export interface OsceStation {
  id: string;
  stationNumber: number;
  title: string;
  subtitle: string;
  typeLabel: string;
  patientName: string;
  brief: string;
  tasks: string[];
  markingGuideTitle: string;
  markingGuideBody: string;
  openingLine: string;
  placeholder: string;
  systemPrompt: string;
  discipline?: AmcSubject;
  category?: OsceCategory;
  vitals?: string;
  doorInstructions?: string;
  vivaPrompts?: string[];
  examinerInstructions?: string;
  rubricChecklist?: string[];
  modelConsultation?: string;
  commonErrors?: string[];
}

export interface TopicStats {
  specialty: string;
  attempted: number;
  correct: number;
}

export interface SrsQueueItem {
  itemId: string;
  label: string;
  rating: SrsRating;
  intervalDays: number;
  dueAt: string;
}

export interface AnswerRecord {
  selected: OptionLetter;
  correct: boolean;
  answeredAt: string;
  timeTakenSec?: number;
  confidence?: ConfidenceRating;
  errorType?: ErrorType;
}

export interface MockHistoryEntry {
  id: string;
  mockId: string;
  title: string;
  completedAt: string;
  totalQuestions: number;
  answered: number;
  correct: number;
  scaledScore: number;
  passed: boolean;
  timeUsedSec: number;
  guessedCount: number;
  mode: 'cat' | 'review';
  bySubject: Record<string, { attempted: number; correct: number }>;
  byDomain: Record<string, { attempted: number; correct: number }>;
  questionIds: string[];
}

export interface FeedbackReport {
  id: string;
  questionId: string;
  questionLabel: string;
  category: 'clinical_error' | 'guideline_outdated' | 'typo' | 'other';
  message: string;
  createdAt: string;
  status: 'triaged_48h' | 'resolved';
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'tutor';
  text: string;
  createdAt: string;
  citations?: string[];
}

export interface OnboardingProfile {
  completed: boolean;
  examGoal: 'amc1' | 'amc2' | 'both';
  examDate: string;
  hoursPerWeek: number;
  priorExperience: 'recent_grad' | 'clinical_practice' | 'restarting';
  englishProficiency: 'native' | 'ielts_7' | 'oet_b' | 'preparing';
}

export interface StudyPreferences {
  theme: 'light' | 'dark';
  textScale: 'standard' | 'large' | 'xlarge' | 'max';
  reducedMotion: boolean;
  captionsEnabled: boolean;
  offlinePacks: string[];
  lastOfflineSyncAt?: string | null;
}

export interface EncryptedBlobRecord {
  iv: string;
  salt: string;
  ciphertext: string;
  algorithm: 'AES-GCM';
  kdf: 'PBKDF2-SHA256';
  updatedAt: string;
}

export interface QBankLaunchConfig {
  id: string;
  title: string;
  trackFilter?: string | null;
  specialtyFilter?: string | null;
  subjectFilters?: AmcSubject[];
  topicFilters?: string[];
  subtopicFilters?: string[];
  questionIds?: string[];
  statusFilter?: 'all' | 'unseen' | 'incorrect' | 'flagged' | 'due';
  difficultyFilter?: 'all' | QuestionDifficulty;
  mode?: 'tutor' | 'exam' | 'cat';
  questionCount?: number | null;
  durationSec?: number | null;
  mockId?: string | null;
  isDiagnostic?: boolean;
  bankMode?: 'standard' | 'recalls';
  autoStartExam?: boolean;
}

export interface MistakeNote {
  id: string;
  questionId: string;
  subject: AmcSubject;
  topic: string;
  stemPreview: string;
  wrongLetter: OptionLetter;
  wrongText: string;
  correctLetter: OptionLetter;
  correctText: string;
  conceptMissed: string;
  takeHomePearl: string;
  guideline: string;
  createdAt: string;
  convertedToCardId?: string;
  isRecall?: boolean;
}

export type NoteHighlightColor = 'teal' | 'amber' | 'coral' | 'slate';

export interface CustomNote {
  id: string;
  title: string;
  subject: AmcSubject;
  sourceType: 'question' | 'video' | 'osce' | 'tutor' | 'general';
  sourceId?: string;
  tags: string[];
  color: NoteHighlightColor;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedVideoMeta {
  id: string;
  title: string;
  subject: AmcSubject;
  sourceType: 'question' | 'osce';
  sourceId: string;
  durationSec: number;
  sizeBytes: number;
  savedAt: string;
  chapters: Array<{ title: string; summary: string }>;
}

export interface TimetableConfig {
  targetExam: 'amc1' | 'amc2' | 'both';
  examDate: string;
  weekdayHours: number;
  weekendHours: number;
  stage: 'beginner' | 'intermediate' | 'revision';
  weakestSubjects: AmcSubject[];
  strongestSubjects: AmcSubject[];
  studyMode: 'video' | 'qbank' | 'balanced';
}

export interface TimetableTask {
  id: string;
  title: string;
  detail: string;
  subject: AmcSubject;
  category: 'qbank' | 'recalls' | 'video' | 'flashcards' | 'osce' | 'mock' | 'revision';
  durationMinutes: number;
  completed: boolean;
  targetRoute: RouteId;
}

export interface TimetableDay {
  dateKey: string;
  dayNumber: number;
  label: string;
  isWeekend: boolean;
  totalMinutes: number;
  tasks: TimetableTask[];
  missed?: boolean;
}

export interface StudyTimetable {
  config: TimetableConfig;
  createdAt: string;
  updatedAt: string;
  days: TimetableDay[];
}

export interface AccountProgress {
  xp: number;
  todayXp: number;
  streak: number;
  freezes: number;
  lastActiveDate: string | null;
  lastGoalDate?: string | null;
  completedDays: number[]; // 0=Mon .. 6=Sun
  answeredMap: Record<string, AnswerRecord>;
  flaggedIds: string[];
  srsQueue: SrsQueueItem[];
  reviewedCards: number;
  completedStationIds: string[];
  topicStats: Record<string, TopicStats>;
  bookCompleted: Record<string, number>;
  generatedQuestions: McqQuestion[];
  // Extended study records
  notesMap: Record<string, string>;
  personalFlashcards: FlashcardItem[];
  mockHistory: MockHistoryEntry[];
  feedbackReports: FeedbackReport[];
  tutorHistory: TutorMessage[];
  stationRatings: Record<string, { globalScore: number; checkedCount: number; totalCount: number; updatedAt: string }>;
  onboarding: OnboardingProfile;
  preferences: StudyPreferences;
  encryptedNotesVault?: EncryptedBlobRecord | null;
  hasE2EKey?: boolean;
  // Local-persisted Revision Vault & Smart Timetable
  mistakeNotes?: MistakeNote[];
  customNotes?: CustomNote[];
  timetable?: StudyTimetable | null;
}

export interface AppStorageState {
  email: string;
  isAuthenticated: boolean;
  xp: number;
  streak: number;
  accounts: Record<string, AccountProgress>;
}
