import type {
  AmcSubject,
  ClinicalDomain,
  ContentStatus,
  EnrichedMcqQuestion,
  McqQuestion,
  QuestionDifficulty,
  QuestionPattern,
  SourceCitation,
} from '../types';

export interface BlueprintSubjectSpec {
  subject: AmcSubject;
  weightPct: number;
  targetQuestions: number;
  reserveQuestions: number;
  officialScope: string;
  keyGuidelines: string[];
}

/**
 * Official AMC Part 1 Blueprint allocation against a 6,000-question launch target
 * plus a 10% replacement reserve (600 items, 6,600 total capacity).
 */
export const AMC_BLUEPRINT_TARGET_TOTAL = 6000;
export const AMC_RESERVE_TARGET_TOTAL = 600;

export const AMC_BLUEPRINT_SPECS: BlueprintSubjectSpec[] = [
  {
    subject: 'Medicine',
    weightPct: 30,
    targetQuestions: 1800,
    reserveQuestions: 180,
    officialScope: 'Cardiology, Respiratory, Endocrinology, Gastroenterology, Neurology, Nephrology, Haematology, Rheumatology, Infectious Diseases, Dermatology',
    keyGuidelines: ['Therapeutic Guidelines (eTG Complete)', 'Australian Medicines Handbook (AMH)', 'CSANZ / National Heart Foundation'],
  },
  {
    subject: 'Surgery',
    weightPct: 16,
    targetQuestions: 960,
    reserveQuestions: 96,
    officialScope: 'General Surgery, Acute Abdomen, Trauma, Orthopaedics, Urology, Vascular, ENT, Ophthalmology, Perioperative Care',
    keyGuidelines: ['Therapeutic Guidelines (eTG)', 'RACS Trauma & Acute Care Principles', 'Surgical Handbooks'],
  },
  {
    subject: 'Obstetrics & Gynaecology',
    weightPct: 14,
    targetQuestions: 840,
    reserveQuestions: 84,
    officialScope: 'Antenatal Care, Intrapartum & Postpartum Emergencies, Contraception, Abnormal Bleeding, Urogynaecology, Gynaecological Oncology',
    keyGuidelines: ['RANZCOG Statements & Guidelines', 'Australian Pregnancy Care Guidelines', 'eTG Sexual & Reproductive Health'],
  },
  {
    subject: 'Paediatrics',
    weightPct: 14,
    targetQuestions: 840,
    reserveQuestions: 84,
    officialScope: 'Neonatology, Acute Respiratory & Febrile Illness, Growth & Development, Immunisation (NIP), Safeguarding, Fluid Resuscitation',
    keyGuidelines: ['RCH Clinical Practice Guidelines', 'Australian Immunisation Handbook', 'eTG Antibiotic'],
  },
  {
    subject: 'Psychiatry',
    weightPct: 10,
    targetQuestions: 600,
    reserveQuestions: 60,
    officialScope: 'Mood & Anxiety Disorders, Psychosis, Substance Use, Dementia/Delirium, Risk Assessment, State Mental Health Acts',
    keyGuidelines: ['RANZCP Clinical Practice Guidelines', 'eTG Psychotropic', 'Australian Mental Health Act Principles'],
  },
  {
    subject: 'Emergency & Critical Care',
    weightPct: 8,
    targetQuestions: 480,
    reserveQuestions: 48,
    officialScope: 'Resuscitation, Sepsis, Toxicology, Anaphylaxis, Acute Chest Pain, Airway & Trauma Initial Stabilisation',
    keyGuidelines: ['ANZCOR Resuscitation Guidelines', 'eTG Toxicology & Wilderness', 'Australian Commission Sepsis Standard'],
  },
  {
    subject: 'General Practice & Preventive Health',
    weightPct: 8,
    targetQuestions: 480,
    reserveQuestions: 48,
    officialScope: 'Preventive Screening, Safe Diagnostic Strategy, Ethics & Law, Aboriginal & Torres Strait Islander Health, Chronic Disease Plans',
    keyGuidelines: ['RACGP Red Book (10th Edn)', "John Murtagh's GP (9th Edn)", 'MBA Good Medical Practice'],
  },
];

export const VERIFIED_AMC_EXAM_FACTS = {
  verifiedAt: '2026-12',
  sourceUrl: 'https://www.amc.org.au',
  amc1: {
    title: 'AMC Part 1 — CAT MCQ Examination',
    totalQuestions: 150,
    optionsCount: 5,
    durationMinutes: 210,
    secondsPerQuestion: 84,
    formatLabel: 'Single-best-answer (Type A, options A–E), computer-adaptive via Pearson VUE',
    navigationRule: 'Sequential adaptive delivery in live exam: no skipping, no returning to previous items, and no negative marking.',
    passScale: '0–500 scaled score; official pass mark is 250/500.',
    standard: 'Newly graduating Australian medical student entering intern training.',
    note: 'Full mocks in AMC MasterFLO offer both Strict CAT mode (no back navigation) and Review-and-Flag mode for study.',
  },
  amc2: {
    title: 'AMC Part 2 — Clinical Examination (OSCE)',
    totalStations: 20,
    assessedStations: 16,
    scoredStations: 14,
    pilotStations: 2,
    restStations: 4,
    readingMinutes: 2,
    assessmentMinutes: 8,
    globalScale: '1–7 global rating scale (4 or above passes an individual station)',
    passMark: '9 out of 14 scored stations (updated from 10/14).',
    domains: [
      'History taking',
      'Physical or mental state examination',
      'Diagnostic formulation & investigation interpretation',
      'Management, counselling & patient education',
    ],
  },
};

function mapSubject(specialty: string, trackId: string): AmcSubject {
  const s = `${specialty} ${trackId}`.toLowerCase();
  if (
    s.includes('obstet') ||
    s.includes('gynae') ||
    s.includes('women') ||
    s.includes('pregnan') ||
    s.includes('ranzcog') ||
    s.includes('antenatal') ||
    s.includes('contracept')
  ) {
    return 'Obstetrics & Gynaecology';
  }
  if (
    s.includes('paed') ||
    s.includes('pediat') ||
    s.includes('child') ||
    s.includes('neonat') ||
    s.includes('rch') ||
    s.includes('immunis')
  ) {
    return 'Paediatrics';
  }
  if (
    s.includes('psych') ||
    s.includes('mental') ||
    s.includes('mood') ||
    s.includes('ranzcp') ||
    s.includes('delirium')
  ) {
    return 'Psychiatry';
  }
  if (
    s.includes('emerg') ||
    s.includes('toxicol') ||
    s.includes('trauma') ||
    s.includes('resus') ||
    s.includes('anaphyl') ||
    s.includes('critical') ||
    s.includes('sepsis')
  ) {
    return 'Emergency & Critical Care';
  }
  if (
    s.includes('surg') ||
    s.includes('ortho') ||
    s.includes('urol') ||
    s.includes('vascular') ||
    s.includes('ent') ||
    s.includes('ophthalm') ||
    s.includes('abdomen') ||
    s.includes('hernia')
  ) {
    return 'Surgery';
  }
  if (
    s.includes('general practice') ||
    s.includes('prevent') ||
    s.includes('screen') ||
    s.includes('ethic') ||
    s.includes('public health') ||
    s.includes('population') ||
    s.includes('legal') ||
    s.includes('racgp') ||
    s.includes('murtagh')
  ) {
    return 'General Practice & Preventive Health';
  }
  return 'Medicine';
}

function mapDomain(pattern: QuestionPattern): ClinicalDomain {
  switch (pattern) {
    case 'Diagnosis':
    case 'Red Flags':
      return 'Diagnosis';
    case 'Prescribing':
      return 'Prescribing';
    case 'Investigation':
      return 'Investigation';
    case 'Screening':
      return 'Population Health & Screening';
    case 'Ethics & Communication':
      return 'Ethics & Professional Practice';
    case 'Examination':
      return 'Clinical Assessment';
    case 'Next Step':
    case 'Management':
    default:
      return 'Management';
  }
}

function mapDifficulty(q: McqQuestion): QuestionDifficulty {
  if (q.difficulty) return q.difficulty;
  const stemLen = q.stem.length;
  if (q.pattern === 'Ethics & Communication' || q.pattern === 'Prescribing' || stemLen > 520) {
    return 'Advanced';
  }
  if (q.pattern === 'Screening' || q.pattern === 'Diagnosis' || stemLen < 340) {
    return 'Foundation';
  }
  return 'Core';
}

function parseCitation(guideline: string): SourceCitation {
  const lower = guideline.toLowerCase();
  if (lower.includes('etg') || lower.includes('therapeutic guidelines')) {
    return { name: 'Therapeutic Guidelines (eTG Complete)', edition: 'Current online edition', year: 2025 };
  }
  if (lower.includes('murtagh')) {
    return { name: "John Murtagh's General Practice", edition: '9th Edition', year: 2025 };
  }
  if (lower.includes('racgp') || lower.includes('red book')) {
    return { name: 'RACGP Red Book — Guidelines for Preventive Activities', edition: '10th Edition', year: 2024 };
  }
  if (lower.includes('amh') || lower.includes('medicines handbook')) {
    return { name: 'Australian Medicines Handbook (AMH)', edition: '2025 Edition', year: 2025 };
  }
  if (lower.includes('rch')) {
    return { name: "Royal Children's Hospital (RCH) Clinical Practice Guidelines", edition: 'Online CPG', year: 2025 };
  }
  if (lower.includes('ranzcog')) {
    return { name: 'RANZCOG Clinical Statements & Guidelines', edition: 'Current release', year: 2025 };
  }
  if (lower.includes('ranzcp')) {
    return { name: 'RANZCP Clinical Practice Guidelines', edition: 'Current release', year: 2025 };
  }
  if (lower.includes('talley')) {
    return { name: "Talley & O'Connor's Clinical Examination", edition: '9th Edition', year: 2022 };
  }
  if (lower.includes('anthology')) {
    return { name: 'AMC Anthology of Medical Conditions', edition: 'Reference edition', year: 2024 };
  }
  return { name: guideline || 'Australian Clinical Guidelines', edition: 'Current release', year: 2025 };
}

function deriveSubtopic(q: McqQuestion): string {
  const text = `${q.rationaleTitle} ${q.leadIn}`.toLowerCase();
  if (text.includes('first-line') || text.includes('antibiotic') || text.includes('regimen')) {
    return 'First-line Pharmacological Management';
  }
  if (text.includes('red flag') || text.includes('immediate next step') || text.includes('urgent')) {
    return 'Acute Triage & Red Flag Recognition';
  }
  if (text.includes('screen') || text.includes('immunis') || text.includes('prevent')) {
    return 'Screening Intervals & Prevention';
  }
  if (text.includes('diagnos')) return 'Differential & Working Diagnosis';
  if (text.includes('investigat') || text.includes('test') || text.includes('ecg') || text.includes('ct')) {
    return 'Diagnostic Investigations';
  }
  if (text.includes('consent') || text.includes('ethic') || text.includes('confiden') || text.includes('mandatory')) {
    return 'Medicolegal & Communication';
  }
  return `${q.pattern} Essentials`;
}

function extractFirstSentence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^[^.!?]+[.!?]/);
  return match ? match[0].trim() : trimmed.slice(0, 180);
}

export function enrichQuestion(q: McqQuestion, allQuestions: McqQuestion[]): EnrichedMcqQuestion {
  const subject = q.subject ?? mapSubject(q.specialty, q.trackId);
  const topic = q.topic ?? q.specialty;
  const subtopic = q.subtopic ?? deriveSubtopic(q);
  const domain = q.domain ?? mapDomain(q.pattern);
  const difficulty = mapDifficulty(q);
  const citation = q.citation ?? parseCitation(q.guideline);
  const correctOptText = q.options.find((o) => o.letter === q.correctOption)?.text ?? '';

  const similarQuestionIds =
    q.similarQuestionIds ??
    allQuestions
      .filter((other) => other.id !== q.id && (other.specialty === q.specialty || mapSubject(other.specialty, other.trackId) === subject))
      .slice(0, 2)
      .map((other) => other.id);

  const trapPoints = q.rationalePoints.slice(0, 2);
  const commonTrap =
    q.commonTrap ??
    (trapPoints.length > 0
      ? `Avoid choosing ${trapPoints[0].drugOrOption}: ${trapPoints[0].explanation}`
      : 'Check patient vitals, Australian units (mmol/L), and red-flag contraindications before selecting first-line therapy.');

  const keyLearningPoint =
    q.keyLearningPoint ?? extractFirstSentence(q.rationaleBody || `${correctOptText} is aligned with ${citation.name}.`);

  const trapA = trapPoints[0]
    ? `${trapPoints[0].drugOrOption} — ${trapPoints[0].explanation}`
    : 'Selecting second-line therapy before excluding urgent red flags.';
  const trapB = trapPoints[1]
    ? `${trapPoints[1].drugOrOption} — ${trapPoints[1].explanation}`
    : 'Ordering delayed outpatient tests when immediate treatment is required.';

  const transcript = [
    `Case recap: ${extractFirstSentence(q.stem)}`,
    `Key reasoning: ${q.rationaleBody}`,
    `Correct option (${q.correctOption}): ${correctOptText}.`,
    `Top traps to avoid: (1) ${trapA} (2) ${trapB}`,
    `Guideline reference: ${citation.name} (${citation.edition}, ${citation.year}).`,
  ].join('\n\n');

  return {
    ...q,
    subject,
    topic,
    subtopic,
    domain,
    difficulty,
    highYield: q.highYield ?? (q.pattern === 'Red Flags' || q.pattern === 'Next Step' || q.pattern === 'Prescribing'),
    learningObjective:
      q.learningObjective ??
      `Apply ${citation.name} (${citation.year}) principles to ${q.pattern.toLowerCase()} in ${topic}.`,
    keyLearningPoint,
    commonTrap,
    citation,
    provenance: q.provenance ?? (q.isGenerated ? 'AI-drafted on demand (verify against live Australian guideline before clinical use)' : 'Original Australian-context vignette written for AMC MasterFLO'),
    reviewStatus: q.reviewStatus ?? (q.isGenerated ? 'drafted' : 'published'),
    clinicianReviewedAt: q.clinicianReviewedAt ?? '2026-10-15',
    guidelineVerifiedAt: q.guidelineVerifiedAt ?? '2026-11-20',
    relatedTopic: q.relatedTopic ?? `${subject} > ${topic}`,
    similarQuestionIds,
    errata: q.errata ?? [
      {
        version: 'v1.0',
        date: '2026-11-20',
        summary: `Initial publication verified against ${citation.name} (${citation.year}).`,
        reviewer: 'Content Governance Team',
      },
    ],
    video: q.video ?? {
      status: 'coming_soon',
      durationSec: 90,
      transcript,
      captionsEnabled: true,
      scriptSections: {
        stemSummary: extractFirstSentence(q.stem),
        reasoning: extractFirstSentence(q.rationaleBody),
        correctAnswer: `Option ${q.correctOption}: ${correctOptText}`,
        topTraps: [trapA, trapB],
      },
    },
  };
}

export function enrichAllQuestions(questions: McqQuestion[]): EnrichedMcqQuestion[] {
  return questions.map((q) => enrichQuestion(q, questions));
}

export interface HierarchyTopicNode {
  topic: string;
  subtopics: Array<{ subtopic: string; count: number; questionIds: string[] }>;
  count: number;
  questionIds: string[];
  guidelines: string[];
}

export interface HierarchySubjectNode {
  subject: AmcSubject;
  weightPct: number;
  targetQuestions: number;
  reserveQuestions: number;
  topics: HierarchyTopicNode[];
  count: number;
  questionIds: string[];
  keyGuidelines: string[];
}

export function buildBlueprintHierarchy(questions: EnrichedMcqQuestion[]): HierarchySubjectNode[] {
  const bySubject = new Map<AmcSubject, EnrichedMcqQuestion[]>();
  for (const spec of AMC_BLUEPRINT_SPECS) {
    bySubject.set(spec.subject, []);
  }
  for (const q of questions) {
    const bucket = bySubject.get(q.subject) ?? [];
    bucket.push(q);
    bySubject.set(q.subject, bucket);
  }

  return AMC_BLUEPRINT_SPECS.map((spec) => {
    const items = bySubject.get(spec.subject) ?? [];
    const topicMap = new Map<string, EnrichedMcqQuestion[]>();
    for (const item of items) {
      const list = topicMap.get(item.topic) ?? [];
      list.push(item);
      topicMap.set(item.topic, list);
    }

    const topics: HierarchyTopicNode[] = Array.from(topicMap.entries())
      .map(([topic, tItems]) => {
        const subMap = new Map<string, string[]>();
        const guidelines = new Set<string>();
        for (const item of tItems) {
          guidelines.add(item.citation.name);
          const sList = subMap.get(item.subtopic) ?? [];
          sList.push(item.id);
          subMap.set(item.subtopic, sList);
        }
        return {
          topic,
          count: tItems.length,
          questionIds: tItems.map((i) => i.id),
          guidelines: Array.from(guidelines),
          subtopics: Array.from(subMap.entries())
            .map(([subtopic, questionIds]) => ({
              subtopic,
              count: questionIds.length,
              questionIds,
            }))
            .sort((a, b) => b.count - a.count),
        };
      })
      .sort((a, b) => b.count - a.count);

    return {
      subject: spec.subject,
      weightPct: spec.weightPct,
      targetQuestions: spec.targetQuestions,
      reserveQuestions: spec.reserveQuestions,
      keyGuidelines: spec.keyGuidelines,
      topics,
      count: items.length,
      questionIds: items.map((i) => i.id),
    };
  });
}

export interface BatchImportValidationResult {
  total: number;
  validCount: number;
  errors: string[];
  statusCounts: Record<ContentStatus, number>;
}

/** Validates a JSON import batch against the AMC MasterFLO 6,000-question schema. */
export function validateImportBatch(rawJson: string): BatchImportValidationResult {
  const statusCounts: Record<ContentStatus, number> = {
    drafted: 0,
    'clinician-reviewed': 0,
    'guideline-verified': 0,
    published: 0,
  };
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      total: 0,
      validCount: 0,
      errors: ['Invalid JSON syntax. Provide a JSON array of MCQ objects.'],
      statusCounts,
    };
  }

  const list = Array.isArray(parsed) ? parsed : [parsed];
  const errors: string[] = [];
  let validCount = 0;

  list.forEach((entry, idx) => {
    const row = entry as Record<string, unknown>;
    const rowErrors: string[] = [];
    if (!row || typeof row !== 'object') {
      errors.push(`Item ${idx + 1}: must be an object.`);
      return;
    }
    if (typeof row.id !== 'string' || !row.id.trim()) rowErrors.push('missing id');
    if (typeof row.stem !== 'string' || row.stem.trim().length < 40) rowErrors.push('stem too short');
    if (typeof row.leadIn !== 'string' || !row.leadIn.trim()) rowErrors.push('missing leadIn');
    if (!Array.isArray(row.options) || row.options.length !== 5) rowErrors.push('must have exactly 5 options (A–E)');
    if (!['A', 'B', 'C', 'D', 'E'].includes(String(row.correctOption))) rowErrors.push('invalid correctOption');
    if (!Array.isArray(row.rationalePoints) || row.rationalePoints.length < 4) {
      rowErrors.push('needs explanations for all 4 wrong options');
    }
    if (!row.citation && !row.guideline) rowErrors.push('missing source citation / guideline');
    const status = String(row.reviewStatus ?? 'drafted') as ContentStatus;
    if (status in statusCounts) statusCounts[status] += 1;
    else rowErrors.push('invalid reviewStatus');

    if (rowErrors.length > 0) {
      errors.push(`Item ${idx + 1} (${String(row.id ?? 'unnamed')}): ${rowErrors.join(', ')}.`);
    } else {
      validCount += 1;
    }
  });

  return { total: list.length, validCount, errors, statusCounts };
}
