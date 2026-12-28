import type { AmcSubject, ClinicalDomain } from '../types';

export interface PresetComboSpec {
  id: string;
  title: string;
  subtitle: string;
  questionCount: number;
  durationMinutes: number;
  subjects?: AmcSubject[];
  domains?: ClinicalDomain[];
  highYieldOnly?: boolean;
}

export interface MockExamSpec {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  isHalfMock?: boolean;
  targetQuestions: number;
  durationMinutes: number;
  seed: string;
  focusLabel: string;
}

export interface Amc2VideoCourseModule {
  id: string;
  moduleNumber: number;
  skill: 'History Taking' | 'Physical Examination' | 'Communication' | 'Clinical Reasoning' | 'Procedures' | 'Ethics & Law';
  title: string;
  durationLabel: string;
  summary: string;
  checklistHighlights: string[];
  linkedStationId: string;
  transcript: string;
}

export const PRESET_COMBOS: PresetComboSpec[] = [
  {
    id: 'preset-acute',
    title: 'Acute Presentations',
    subtitle: 'Emergency, Surgery & acute Medicine rapid triage',
    questionCount: 20,
    durationMinutes: 28,
    subjects: ['Emergency & Critical Care', 'Surgery', 'Medicine'],
    highYieldOnly: true,
  },
  {
    id: 'preset-prescribing',
    title: 'Prescribing Essentials',
    subtitle: 'eTG first-line dosing, AMH cautions & PBS rules',
    questionCount: 15,
    durationMinutes: 21,
    domains: ['Prescribing'],
  },
  {
    id: 'preset-ethics',
    title: 'Ethics & Professional Practice',
    subtitle: 'Consent, confidentiality, mandatory reporting & law',
    questionCount: 10,
    durationMinutes: 14,
    domains: ['Ethics & Professional Practice', 'Population Health & Screening'],
  },
  {
    id: 'preset-womens-child',
    title: "Women's & Child Health",
    subtitle: 'RANZCOG obstetrics/gynaecology + RCH paediatrics',
    questionCount: 20,
    durationMinutes: 28,
    subjects: ['Obstetrics & Gynaecology', 'Paediatrics'],
  },
  {
    id: 'preset-med-psych',
    title: 'Core Medicine + Psychiatry',
    subtitle: 'Chronic disease, diagnostics & Mental Health Act',
    questionCount: 20,
    durationMinutes: 28,
    subjects: ['Medicine', 'Psychiatry'],
  },
  {
    id: 'preset-gp-redflags',
    title: 'GP Red Flags & Screening',
    subtitle: 'Murtagh Safe Diagnostic Strategy & RACGP Red Book',
    questionCount: 15,
    durationMinutes: 21,
    subjects: ['General Practice & Preventive Health'],
  },
];

const MOCK_FOCUS_LABELS = [
  'Balanced AMC Blueprint Mix',
  'Acute & Emergency Emphasis',
  'Primary Care & Murtagh Mix',
  'Hospital RMO Ward Scenarios',
  'Prescribing & Safety Netting',
  'Women & Child Health Weighting',
  'Psychiatry & Medicolegal Cases',
  'Investigation & ECG Focus',
  'Diagnostic Formulation Mix',
  'Preventive Screening & Red Book',
];

/** 30 unique blueprint-weighted full mock exam definitions (150 Q / 210 min verified target). */
export const MOCK_EXAMS: MockExamSpec[] = Array.from({ length: 30 }, (_, idx) => {
  const num = idx + 1;
  const focus = MOCK_FOCUS_LABELS[idx % MOCK_FOCUS_LABELS.length];
  return {
    id: `mock-full-${String(num).padStart(2, '0')}`,
    number: num,
    title: `AMC 1 Full Mock ${num}`,
    subtitle: `${focus} · Blueprint-weighted`,
    targetQuestions: 150,
    durationMinutes: 210,
    seed: `amc1-mock-seed-v1-${num}`,
    focusLabel: focus,
  };
});

export const HALF_MOCK_SPEC: MockExamSpec = {
  id: 'mock-half-01',
  number: 0,
  title: 'AMC 1 Half Mock (Proportional)',
  subtitle: '75 questions · 105 minutes (proportional to 150 Q / 210 min)',
  isHalfMock: true,
  targetQuestions: 75,
  durationMinutes: 105,
  seed: 'amc1-half-mock-v1',
  focusLabel: 'Proportional Blueprint Sample',
};

export const AMC2_VIDEO_COURSE: Amc2VideoCourseModule[] = [
  {
    id: 'osce-mod-1',
    moduleNumber: 1,
    skill: 'History Taking',
    title: 'Focused 8-Minute History & Red-Flag Screening',
    durationLabel: '9 min',
    summary: 'Open-to-closed funneling, ICE (ideas, concerns, expectations), and rapid Murtagh red-flag exclusion inside the 8-minute AMC 2 clock.',
    checklistHighlights: [
      'Confirm identity & agenda in the first 30 seconds',
      'Ask open-ended onset & impact questions before closed red flags',
      'Summarise back to confirm shared understanding at minute 5',
    ],
    linkedStationId: 'station-1-cocp-migraine',
    transcript: 'In the AMC Clinical Examination you have 2 minutes outside the door to read and structure your framework, then 8 minutes inside. Use the first 60 seconds to build rapport and confirm the patient’s agenda, minutes 1–4 for focused history including red flags, and always reserve the final 2–3 minutes for synthesis and management.',
  },
  {
    id: 'osce-mod-2',
    moduleNumber: 2,
    skill: 'Physical Examination',
    title: 'Signposted Examination & Vital Signs Integration',
    durationLabel: '11 min',
    summary: 'Narrating inspection, palpation, percussion, and auscultation cleanly with infection control, patient comfort, and targeted bedside requests.',
    checklistHighlights: [
      'Perform hand hygiene, gain consent, offer chaperone where appropriate',
      'Always request full observation chart early in acute scenarios',
      'Pause to check for pain or distress before manoeuvres',
    ],
    linkedStationId: 'station-2-chest-pain',
    transcript: 'Examiners reward purposeful, gentle examination rather than hurried checklists. Explain every step before touching the patient, wash your hands visibly, confirm comfort, and verbally connect your physical signs to your differential diagnosis.',
  },
  {
    id: 'osce-mod-3',
    moduleNumber: 3,
    skill: 'Communication',
    title: 'Delivering a New Diagnosis & Breaking Difficult News',
    durationLabel: '10 min',
    summary: 'Using plain Australian clinical language without jargon, checking emotional reaction, and agreeing on a realistic partnership plan.',
    checklistHighlights: [
      'Fire a gentle warning shot before delivering life-changing results',
      'Pause and acknowledge emotion before offering facts',
      'Use teach-back to confirm understanding and provide written resources',
    ],
    linkedStationId: 'station-7-endo-diabetes',
    transcript: 'Avoid rushing from the lab result straight into medications. Deliver a clear, jargon-free statement, pause to let the patient respond, answer their real worry first, and end with written information and follow-up.',
  },
  {
    id: 'osce-mod-4',
    moduleNumber: 4,
    skill: 'Clinical Reasoning',
    title: 'Paediatric & Obstetric Risk Stratification',
    durationLabel: '10 min',
    summary: 'Assessing hydration, immunisations, sepsis red flags in children, and ectopic/rhesus safety in early pregnancy.',
    checklistHighlights: [
      'Confirm child weight in kg before quoting analgesic doses',
      'Screen explicitly for non-blanching rash, drowsiness, and wet nappies',
      'Confirm pregnancy test, RhD status, and ED return precautions',
    ],
    linkedStationId: 'station-3-paed-fever',
    transcript: 'When speaking with a worried parent or expectant mother, reassure calmly while explicitly stating the specific signs that require urgent return to the emergency department.',
  },
  {
    id: 'osce-mod-5',
    moduleNumber: 5,
    skill: 'Procedures',
    title: 'Informed Surgical Discussion & Perioperative Safety',
    durationLabel: '8 min',
    summary: 'Explaining laparoscopic procedures, fasting status, realistic risks, and analgesia options clearly for informed consent.',
    checklistHighlights: [
      'Confirm fasting time, allergies, and anticoagulants',
      'Outline benefits, common/serious risks, and non-operative options',
      'Check questions and confirm written consent process',
    ],
    linkedStationId: 'station-6-surg-acute-abdomen',
    transcript: 'Informed consent is a dialogue, not a monologue. State the working diagnosis, explain what the procedure involves in everyday language, cover key material risks honestly, and ask what worries the patient most.',
  },
  {
    id: 'osce-mod-6',
    moduleNumber: 6,
    skill: 'Ethics & Law',
    title: 'Suicide Risk Assessment & Crisis Safety Planning',
    durationLabel: '12 min',
    summary: 'Sensitive, direct questioning on suicidal ideation, plan, intent, protective factors, and Australian crisis lines (Lifeline 13 11 14, 000).',
    checklistHighlights: [
      'Ask directly and compassionately about thoughts of self-harm or suicide',
      'Assess plan, intent, means, past attempts, and protective factors',
      'Document collaborative safety plan and clear follow-up interval',
    ],
    linkedStationId: 'station-4-psych-mood-risk',
    transcript: 'Asking directly about suicidal thoughts does not plant the idea—it signals safety. Stay calm and non-judgemental, explore protective factors and access to means, and co-create a clear safety plan including 24/7 Australian crisis numbers.',
  },
];
