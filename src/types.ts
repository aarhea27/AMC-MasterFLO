export type RouteId =
  | 'home'
  | 'practice'
  | 'qbank'
  | 'flashcards'
  | 'books'
  | 'amc2'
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
  autoStartExam?: boolean;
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
}

export interface AppStorageState {
  email: string;
  isAuthenticated: boolean;
  xp: number;
  streak: number;
  accounts: Record<string, AccountProgress>;
}
