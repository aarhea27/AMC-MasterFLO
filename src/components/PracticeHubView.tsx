import { useMemo, useState } from 'react';
import {
  AMC_BLUEPRINT_SPECS,
  buildBlueprintHierarchy,
  enrichAllQuestions,
  VERIFIED_AMC_EXAM_FACTS,
} from '../data/blueprint';
import { getCombinedBankQuestions } from '../data/expandedBank';
import { OFFICIAL_AMC_CAT_WEIGHTAGES, SUBJECT_WEIGHT_BADGE } from '../data/handbooksData';
import { getRecallBankQuestions } from '../data/recallsBank';
import {
  getMocksForSubject,
  HALF_MOCK_SPEC,
  MOCK_EXAMS,
  PRESET_COMBOS,
  SUBJECT_MOCK_EXAMS,
} from '../data/mocks';
import type {
  AccountProgress,
  AmcSubject,
  QBankLaunchConfig,
  QuestionDifficulty,
  RouteId,
} from '../types';

interface PracticeHubViewProps {
  account: AccountProgress;
  onNavigate: (route: RouteId) => void;
  onLaunchSession: (config: QBankLaunchConfig) => void;
}

type HubTab = 'subjects' | 'combos' | 'mocks';
type MockCategory = 'mixed' | 'subject';

function ProgressRing({ pct, label, size = 48 }: { pct: number; label: string; size?: number }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 18;
  const circ = 2 * Math.PI * r;
  const dash = circ * (1 - clamped / 100);
  return (
    <div
      className="relative shrink-0 flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`${label}: ${clamped}%`}
    >
      <svg className="w-full h-full -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          className="text-light-surface-container-high"
        />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeDasharray={circ}
          strokeDashoffset={dash}
          strokeLinecap="round"
          className="text-light-secondary transition-all duration-surface-enter"
        />
      </svg>
      <span className="absolute font-mono text-[11px] font-semibold text-light-on-surface tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}

export function PracticeHubView({
  account,
  onNavigate,
  onLaunchSession,
}: PracticeHubViewProps) {
  const [tab, setTab] = useState<HubTab>('subjects');
  const [activeSubjectDetail, setActiveSubjectDetail] = useState<AmcSubject | null>(null);
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Custom Combo Builder state
  const [selectedSubjects, setSelectedSubjects] = useState<AmcSubject[]>([
    'Medicine',
    'Surgery',
    'Obstetrics & Gynaecology',
  ]);
  const [comboCount, setComboCount] = useState<number>(20);
  const [comboMode, setComboMode] = useState<'tutor' | 'exam' | 'cat'>('exam');
  const [comboStatus, setComboStatus] = useState<'all' | 'unseen' | 'incorrect' | 'flagged'>('unseen');
  const [comboDifficulty, setComboDifficulty] = useState<'all' | QuestionDifficulty>('all');
  const [comboDurationMin, setComboDurationMin] = useState<number>(28);

  // Mock Exam filters
  const [mockMode, setMockMode] = useState<'cat' | 'review'>('cat');
  const [mockCategory, setMockCategory] = useState<MockCategory>('subject');
  const [mockSubjectFilter, setMockSubjectFilter] = useState<'ALL' | AmcSubject>('ALL');

  const [bankMode, setBankMode] = useState<'standard' | 'recalls'>('standard');

  const allEnriched = useMemo(() => {
    if (bankMode === 'recalls') {
      return getRecallBankQuestions();
    }
    const combined = getCombinedBankQuestions(account.generatedQuestions ?? []);
    return enrichAllQuestions(combined);
  }, [account.generatedQuestions, bankMode]);

  const hierarchy = useMemo(() => buildBlueprintHierarchy(allEnriched), [allEnriched]);

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return hierarchy;
    return hierarchy.filter(
      (s) =>
        s.subject.toLowerCase().includes(q) ||
        s.shortLabel.toLowerCase().includes(q) ||
        s.topics.some((t) => t.topic.toLowerCase().includes(q)) ||
        s.keyGuidelines.some((g) => g.toLowerCase().includes(q))
    );
  }, [hierarchy, search]);

  const activeSubjectNode = useMemo(
    () => (activeSubjectDetail ? hierarchy.find((n) => n.subject === activeSubjectDetail) ?? null : null),
    [activeSubjectDetail, hierarchy]
  );

  const weakestTopicIds = useMemo(() => {
    const stats = new Map<string, { attempted: number; correct: number; ids: string[] }>();
    for (const q of allEnriched) {
      let entry = stats.get(q.topic);
      if (!entry) {
        entry = { attempted: 0, correct: 0, ids: [] };
        stats.set(q.topic, entry);
      }
      if (entry.ids.length < 30) entry.ids.push(q.id);
      const ans = account.answeredMap[q.id];
      if (ans) {
        entry.attempted += 1;
        if (ans.correct) entry.correct += 1;
      }
    }
    return Array.from(stats.values())
      .map((data) => ({
        accuracy: data.attempted > 0 ? data.correct / data.attempted : 0.5,
        ids: data.ids,
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 3)
      .flatMap((t) => t.ids)
      .slice(0, 30);
  }, [allEnriched, account.answeredMap]);

  const completedMockIds = useMemo(
    () => new Set((account.mockHistory ?? []).map((m) => m.mockId)),
    [account.mockHistory]
  );

  const launchSeededMock = (
    mockId: string,
    title: string,
    targetQuestions: number,
    durationMinutes: number,
    subjectFilter?: AmcSubject
  ) => {
    const basePool = subjectFilter
      ? allEnriched.filter((q) => q.subject === subjectFilter)
      : allEnriched;

    let seed = 0;
    for (let i = 0; i < mockId.length; i++) {
      seed = (Math.imul(seed, 31) + mockId.charCodeAt(i)) >>> 0;
    }

    // For Mixed Bag mocks, sample proportionally across ALL 11 subjects!
    let chosen: typeof allEnriched = [];
    if (!subjectFilter) {
      const perSubject = Math.max(1, Math.ceil(targetQuestions / AMC_BLUEPRINT_SPECS.length));
      for (const spec of AMC_BLUEPRINT_SPECS) {
        const subPool = basePool.filter((q) => q.subject === spec.subject);
        const start = seed % Math.max(1, subPool.length);
        const slice: typeof allEnriched = [];
        for (let k = 0; k < Math.min(perSubject, subPool.length); k++) {
          slice.push(subPool[(start + k * 7) % subPool.length]);
        }
        chosen.push(...slice);
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      }
      chosen = chosen.slice(0, targetQuestions);
    } else {
      const start = seed % Math.max(1, basePool.length);
      for (let k = 0; k < Math.min(targetQuestions, basePool.length); k++) {
        chosen.push(basePool[(start + k * 5) % basePool.length]);
      }
    }

    const proportionalDurationSec = Math.round(
      chosen.length * VERIFIED_AMC_EXAM_FACTS.amc1.secondsPerQuestion
    );
    onLaunchSession({
      id: `mock-run-${mockId}-${Date.now()}`,
      title,
      mockId,
      subjectFilters: subjectFilter ? [subjectFilter] : undefined,
      questionIds: chosen.map((q) => q.id),
      questionCount: chosen.length,
      durationSec: chosen.length === targetQuestions ? durationMinutes * 60 : proportionalDurationSec,
      mode: mockMode === 'cat' ? 'cat' : 'exam',
      autoStartExam: true,
    });
  };

  const launchMixedBagQuick = () => {
    launchSeededMock(
      `mixed-bag-live-${Date.now()}`,
      'Mixed Bag — All 11 Subjects (40 Q)',
      40,
      56
    );
  };

  const handleLaunchCustomCombo = () => {
    const activeSubjects = selectedSubjects.length > 0 ? selectedSubjects : undefined;
    const pool = allEnriched.filter((q) => {
      if (activeSubjects && !activeSubjects.includes(q.subject)) return false;
      if (comboDifficulty !== 'all' && q.difficulty !== comboDifficulty) return false;
      const ans = account.answeredMap[q.id];
      if (comboStatus === 'unseen' && ans) return false;
      if (comboStatus === 'incorrect' && (!ans || ans.correct)) return false;
      if (comboStatus === 'flagged' && !account.flaggedIds.includes(q.id)) return false;
      return true;
    });
    const fallbackPool =
      pool.length > 0
        ? pool
        : allEnriched.filter((q) => !activeSubjects || activeSubjects.includes(q.subject));
    const chosen = fallbackPool.slice(0, comboCount);
    onLaunchSession({
      id: `combo-custom-${Date.now()}`,
      title: `Custom Combo — ${activeSubjects ? `${activeSubjects.length} Subject(s)` : 'All 11 Subjects'}`,
      subjectFilters: activeSubjects,
      questionIds: chosen.map((q) => q.id),
      questionCount: chosen.length,
      durationSec: comboDurationMin * 60,
      mode: comboMode,
      statusFilter: pool.length > 0 ? comboStatus : 'all',
      difficultyFilter: comboDifficulty,
      autoStartExam: comboMode !== 'tutor',
    });
  };

  const toggleComboSubject = (subject: AmcSubject) => {
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const visibleSubjectMocks =
    mockSubjectFilter === 'ALL'
      ? SUBJECT_MOCK_EXAMS
      : SUBJECT_MOCK_EXAMS.filter((m) => m.subject === mockSubjectFilter);

  // ==================== DEDICATED SUBJECT DETAIL PAGE ====================
  if (activeSubjectNode) {
    const attempted = activeSubjectNode.questionIds.filter((id) => Boolean(account.answeredMap[id])).length;
    const correct = activeSubjectNode.questionIds.filter((id) => account.answeredMap[id]?.correct).length;
    const pct = activeSubjectNode.count > 0 ? Math.round((attempted / activeSubjectNode.count) * 100) : 0;
    const mastery = attempted > 0 ? Math.round((correct / attempted) * 100) : null;
    const subjMocks = getMocksForSubject(activeSubjectNode.subject);

    return (
      <div className="flex flex-col gap-gutter-lg min-w-0">
        <button
          type="button"
          onClick={() => {
            setActiveSubjectDetail(null);
            setExpandedTopic(null);
          }}
          className="inline-flex items-center gap-1.5 font-label text-label-md text-light-secondary hover:underline w-fit"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>All 11 Subjects</span>
        </button>

        {/* Clean Subject Hero Banner */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md min-w-0">
              <ProgressRing pct={pct} label={`${activeSubjectNode.subject} completion`} size={64} />
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                    {activeSubjectNode.weightPct}% Weight
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {activeSubjectNode.count.toLocaleString()} MCQs
                  </span>
                </div>
                <h1 className="font-headline text-headline-md text-light-on-surface">
                  {activeSubjectNode.subject}
                </h1>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {attempted}/{activeSubjectNode.count} attempted
                  {mastery !== null ? ` · ${mastery}% accuracy` : ''} · +{activeSubjectNode.reserveQuestions} reserve capacity
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onLaunchSession({
                    id: `subj-${activeSubjectNode.subject}-${Date.now()}`,
                    title: `${activeSubjectNode.subject} — Tutor Practice`,
                    subjectFilters: [activeSubjectNode.subject],
                    questionIds: activeSubjectNode.questionIds.slice(0, 50),
                    mode: 'tutor',
                  })
                }
                className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container whitespace-nowrap"
              >
                Start Tutor Drill (50 Q)
              </button>
              <button
                type="button"
                onClick={() =>
                  launchSeededMock(
                    subjMocks[0].id,
                    subjMocks[0].title,
                    subjMocks[0].targetQuestions,
                    subjMocks[0].durationMinutes,
                    activeSubjectNode.subject
                  )
                }
                className="px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-md hover:bg-light-surface-container whitespace-nowrap"
              >
                Quick Mock (50 Q)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-gutter-sm border-t border-light-outline-variant">
            {activeSubjectNode.keyGuidelines.map((g) => (
              <span
                key={g}
                className="px-2.5 py-1 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant"
              >
                {g}
              </span>
            ))}
          </div>
        </article>

        {/* 5 Dedicated Subject-Wise Mocks */}
        <section className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-title text-title-lg text-light-on-surface">
              {activeSubjectNode.shortLabel} Subject Mocks (5)
            </h2>
            <div className="inline-flex p-0.5 rounded border border-light-outline-variant bg-light-surface-container-low">
              <button
                type="button"
                onClick={() => setMockMode('cat')}
                className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                  mockMode === 'cat' ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant'
                }`}
              >
                Strict CAT
              </button>
              <button
                type="button"
                onClick={() => setMockMode('review')}
                className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                  mockMode === 'review' ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant'
                }`}
              >
                Review &amp; Flag
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {subjMocks.map((mock) => {
              const done = completedMockIds.has(mock.id);
              return (
                <article
                  key={mock.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                        {mock.targetQuestions} Q · {mock.durationMinutes}m
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {done ? 'Completed' : 'Ready'}
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-light-on-surface">{mock.title}</h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {mock.focusLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      launchSeededMock(
                        mock.id,
                        mock.title,
                        mock.targetQuestions,
                        mock.durationMinutes,
                        activeSubjectNode.subject
                      )
                    }
                    className={`w-full py-2 rounded font-label text-label-sm ${
                      done
                        ? 'border border-light-outline-variant bg-light-surface-container-low text-light-on-surface'
                        : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                    }`}
                  >
                    {done ? 'Retake Mock' : 'Start Mock'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* Topics & Subtopics inside Subject */}
        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-lg text-light-on-surface">
            Topics &amp; Subtopics ({activeSubjectNode.topics.length})
          </h2>
          <div className="flex flex-col gap-gutter-sm">
            {activeSubjectNode.topics.map((t) => {
              const tAttempted = t.questionIds.filter((id) => Boolean(account.answeredMap[id])).length;
              const tCorrect = t.questionIds.filter((id) => account.answeredMap[id]?.correct).length;
              const tMastery = tAttempted > 0 ? Math.round((tCorrect / tAttempted) * 100) : null;
              const tOpen = expandedTopic === t.topic;
              return (
                <article
                  key={t.topic}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setExpandedTopic(tOpen ? null : t.topic)}
                      className="text-left flex flex-col gap-0.5 min-w-0"
                    >
                      <span className="font-title text-title-md text-light-on-surface">{t.topic}</span>
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {t.count} MCQs · {tAttempted}/{t.count} attempted
                        {tMastery !== null ? ` · ${tMastery}% mastery` : ''}
                      </span>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchSession({
                            id: `topic-${t.topic}-${Date.now()}`,
                            title: `${activeSubjectNode.shortLabel} > ${t.topic}`,
                            subjectFilters: [activeSubjectNode.subject],
                            topicFilters: [t.topic],
                            questionIds: t.questionIds.slice(0, 40),
                            mode: 'tutor',
                            bankMode,
                          })
                        }
                        className="px-3 py-1.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm hover:bg-light-secondary hover:text-light-on-secondary whitespace-nowrap"
                      >
                        Practice Topic
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedTopic(tOpen ? null : t.topic)}
                        aria-label={`Toggle ${t.topic} subtopics`}
                        className="p-1.5 rounded border border-light-outline-variant text-light-on-surface-variant"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          {tOpen ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>
                    </div>
                  </div>
                  {tOpen && (
                    <div className="border-t border-light-outline-variant pt-2 flex flex-col gap-1.5">
                      {t.subtopics.map((sub) => (
                        <div
                          key={sub.subtopic}
                          className="flex items-center justify-between gap-2 text-body-sm py-1"
                        >
                          <span className="text-light-on-surface-variant min-w-0 truncate">
                            {sub.subtopic}{' '}
                            <span className="font-mono text-mono-sm tabular-nums">({sub.count})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onLaunchSession({
                                id: `sub-${sub.subtopic}-${Date.now()}`,
                                title: `${t.topic} > ${sub.subtopic}`,
                                questionIds: sub.questionIds.slice(0, 30),
                                mode: 'tutor',
                              })
                            }
                            className="font-label text-label-sm text-light-primary hover:underline shrink-0"
                          >
                            Drill
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ==================== MAIN PRACTICE HUB ====================
  return (
    <div className="flex flex-col gap-gutter-lg min-w-0">
      <header className="flex flex-col gap-gutter-sm">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-1.5 font-label text-label-md text-light-secondary hover:underline w-fit"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Dashboard</span>
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Practice Hub &amp; Mock Exams
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
              <strong className="text-light-primary font-semibold tabular-nums">
                {allEnriched.length.toLocaleString()} {bankMode === 'recalls' ? 'High-Yield Recall MCQs' : 'Standard MCQs'}
              </strong>{' '}
              across 11 AMC subjects · 55 subject mocks + 30 mixed-bag full mocks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={launchMixedBagQuick}
              className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                shuffle
              </span>
              <span>Mixed Bag (All 11)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onLaunchSession({
                  id: `weakness-${Date.now()}`,
                  title: 'Weakness Combo — Lowest-Scoring Topics',
                  questionIds: weakestTopicIds,
                  questionCount: weakestTopicIds.length,
                  durationSec: weakestTopicIds.length * 84,
                  mode: 'tutor',
                })
              }
              className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-sm hover:opacity-90 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                target
              </span>
              <span>Weakness</span>
            </button>
            <button
              type="button"
              onClick={() =>
                launchSeededMock(
                  `diagnostic-${Date.now()}`,
                  '40-Question Baseline Diagnostic (All 11)',
                  40,
                  56
                )
              }
              className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low whitespace-nowrap"
            >
              <span>Diagnostic</span>
            </button>
          </div>
        </div>

        {/* Prominent Standard Q-Bank vs Past 2-Year High-Yield Recalls Toggle */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 rounded-2xl border border-light-outline-variant bg-light-surface-container-low w-full max-w-2xl"
          role="group"
          aria-label="Question bank mode"
        >
          <button
            type="button"
            aria-pressed={bankMode === 'standard'}
            onClick={() => setBankMode('standard')}
            className={`px-3 py-2.5 rounded-xl font-label text-label-sm text-center transition-colors ${
              bankMode === 'standard'
                ? 'bg-light-primary text-light-on-primary shadow-xs font-semibold'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Standard Q-Bank (6,208+)
          </button>
          <button
            type="button"
            aria-pressed={bankMode === 'recalls'}
            onClick={() => setBankMode('recalls')}
            className={`px-3 py-2.5 rounded-xl font-label text-label-sm text-center transition-colors ${
              bankMode === 'recalls'
                ? 'bg-streak text-on-streak shadow-xs font-semibold'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Past 2-Year High-Yield Recalls (5,200 Qs)
          </button>
        </div>

        {/* Clean Single-Row 3-Column Tabs — Never wraps awkwardly */}
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded border border-light-outline-variant bg-light-surface-container-low w-full max-w-lg"
          role="tablist"
          aria-label="Practice Hub sections"
        >
          {(
            [
              { id: 'subjects', label: 'Subjects (11)' },
              { id: 'combos', label: 'Mixed & Combos' },
              { id: 'mocks', label: 'Mocks (85)' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`px-2 py-2 rounded-sm font-label text-label-sm text-center transition-colors whitespace-nowrap truncate ${
                tab === t.id
                  ? 'bg-light-surface-container-lowest text-light-primary shadow-xs font-semibold'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* ==================== SUBJECTS GRID (11 SUBJECTS) ==================== */}
      {tab === 'subjects' && (
        <section className="flex flex-col gap-gutter-md">
          <label className="relative flex items-center w-full sm:max-w-sm">
            <span className="sr-only">Search subjects or topics</span>
            <span
              className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, topic, or guideline..."
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:outline-none"
            />
          </label>

          {/* Official AMC CAT Blueprint Weightage Strip */}
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-primary">
                Official AMC CAT Historical Blueprint Weightages
              </span>
              <span className="font-body text-[12px] text-light-on-surface-variant">
                {bankMode === 'recalls'
                  ? 'Showing original recall-theme items tagged by Exam Month & Repeat Count'
                  : 'Proportional across all 11 subjects & 6 core buckets'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {OFFICIAL_AMC_CAT_WEIGHTAGES.map((b) => (
                <div key={b.id} className="rounded border border-light-outline-variant/70 bg-light-surface-container-low px-2.5 py-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-label text-[11px] text-light-on-surface truncate">{b.label.split(' / ')[0]}</span>
                    <span className="font-mono text-[11px] text-light-primary font-semibold">{b.weightPct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-light-surface-container-high mt-1.5 overflow-hidden">
                    <div className={`h-full ${b.colorClass}`} style={{ width: `${Math.min(100, b.weightPct * 2.5)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Clean Responsive Card Grid — Zero squished 1-word columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {filteredSubjects.map((node) => {
              const attempted = node.questionIds.filter((id) => Boolean(account.answeredMap[id])).length;
              const pct = node.count > 0 ? Math.round((attempted / node.count) * 100) : 0;
              const wt = SUBJECT_WEIGHT_BADGE[node.subject];
              return (
                <article
                  key={node.subject}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-md shadow-xs hover:border-light-secondary transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setActiveSubjectDetail(node.subject)}
                    className="flex flex-col sm:flex-row sm:items-start gap-gutter-md text-left w-full"
                  >
                    <ProgressRing pct={pct} label={`${node.shortLabel} completion`} size={48} />
                    <div className="flex flex-col gap-1 min-w-0 flex-1 w-full">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="font-title text-title-md text-light-on-surface font-semibold">
                          {node.shortLabel}
                        </h2>
                        <span className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold whitespace-nowrap ${wt.highYield ? 'bg-streak-container text-on-streak-container' : 'bg-light-surface-container-low text-light-on-surface-variant'}`}>
                          {wt.highYield ? `HIGH YIELD · ${wt.pct}%` : `${wt.pct}% WEIGHT`}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-1">
                        {node.subject}
                      </p>
                      <p className="font-mono text-mono-sm text-light-secondary tabular-nums">
                        {node.count.toLocaleString()} Q · 5 Mocks · {node.weightPct}%
                      </p>
                      <div className="h-1.5 w-full rounded-full bg-light-surface-container-low overflow-hidden mt-1">
                        <div className="h-full bg-light-primary transition-all" style={{ width: `${Math.max(4, pct)}%` }} />
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 pt-gutter-sm border-t border-light-outline-variant">
                    <button
                      type="button"
                      onClick={() => setActiveSubjectDetail(node.subject)}
                      className="flex-1 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container whitespace-nowrap"
                    >
                      Open Subject
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchSession({
                          id: `quick-${bankMode}-${node.subject}-${Date.now()}`,
                          title: `${node.shortLabel} — ${bankMode === 'recalls' ? '2-Yr Recalls' : 'Quick Drill'}`,
                          subjectFilters: [node.subject],
                          questionIds: node.questionIds.slice(0, 30),
                          mode: 'tutor',
                          bankMode,
                        })
                      }
                      className="px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm hover:bg-light-surface-container whitespace-nowrap"
                    >
                      Practice
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== MIXED BAG & COMBOS TAB ==================== */}
      {tab === 'combos' && (
        <section className="flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {PRESET_COMBOS.map((preset) => {
              const matching = allEnriched.filter((q) => {
                if (preset.subjects && !preset.subjects.includes(q.subject)) return false;
                if (preset.highYieldOnly && !q.highYield) return false;
                return true;
              });
              const unseen = matching.filter((q) => !account.answeredMap[q.id]);
              const chosen = (unseen.length > 0 ? unseen : matching).slice(0, preset.questionCount);
              return (
                <article
                  key={preset.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                      {chosen.length} Q · {Math.ceil((chosen.length * 84) / 60)} min · {matching.length.toLocaleString()} pool
                    </span>
                    <h3 className="font-title text-title-md text-light-on-surface">{preset.title}</h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{preset.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    disabled={chosen.length === 0}
                    onClick={() =>
                      onLaunchSession({
                        id: `${preset.id}-${Date.now()}`,
                        title: preset.title,
                        questionIds: chosen.map((q) => q.id),
                        questionCount: chosen.length,
                        durationSec: chosen.length * 84,
                        mode: 'exam',
                        autoStartExam: true,
                      })
                    }
                    className="w-full py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container disabled:opacity-40"
                  >
                    Start Timed Mini-Test
                  </button>
                </article>
              );
            })}
          </div>

          {/* Custom Combo Builder */}
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Custom Combo Builder (11 Subjects)
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Mix any combination of the 11 subjects with custom size, status, difficulty, and mode.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {hierarchy.map((h) => {
                const active = selectedSubjects.includes(h.subject);
                return (
                  <button
                    key={h.subject}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleComboSubject(h.subject)}
                    className={`px-3 py-1.5 rounded border font-label text-label-sm whitespace-nowrap ${
                      active
                        ? 'bg-light-secondary-container border-light-secondary text-light-on-secondary-container'
                        : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'
                    }`}
                  >
                    {h.shortLabel} ({h.count})
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Questions</span>
                <select
                  value={comboCount}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setComboCount(n);
                    setComboDurationMin(Math.ceil((n * 84) / 60));
                  }}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface"
                >
                  {[10, 20, 30, 50, 75, 100, 150].map((n) => (
                    <option key={n} value={n}>
                      {n} Q
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Minutes</span>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={comboDurationMin}
                  onChange={(e) => setComboDurationMin(Math.max(5, Math.min(240, Number(e.target.value) || 15)))}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-body-sm text-light-on-surface tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Status</span>
                <select
                  value={comboStatus}
                  onChange={(e) => setComboStatus(e.target.value as typeof comboStatus)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface"
                >
                  <option value="unseen">Unseen first</option>
                  <option value="incorrect">Incorrect only</option>
                  <option value="flagged">Flagged only</option>
                  <option value="all">All</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Difficulty</span>
                <select
                  value={comboDifficulty}
                  onChange={(e) => setComboDifficulty(e.target.value as typeof comboDifficulty)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface"
                >
                  <option value="all">All</option>
                  <option value="Foundation">Foundation</option>
                  <option value="Core">Core</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 col-span-2 sm:col-span-1">
                <span className="font-label text-label-sm text-light-on-surface">Mode</span>
                <select
                  value={comboMode}
                  onChange={(e) => setComboMode(e.target.value as typeof comboMode)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface"
                >
                  <option value="exam">Timed Review</option>
                  <option value="cat">Strict CAT</option>
                  <option value="tutor">Tutor</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              onClick={handleLaunchCustomCombo}
              className="px-gutter-xl py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container w-fit"
            >
              Launch Custom Combo
            </button>
          </article>
        </section>
      )}

      {/* ==================== MOCK EXAMS TAB (55 SUBJECT + 30 MIXED BAG) ==================== */}
      {tab === 'mocks' && (
        <section className="flex flex-col gap-gutter-md">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  AMC 1 Mock Simulator (85 Total)
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  55 subject-wise mocks (5 per subject) + 30 mixed-bag full mocks (150 Q / 210 min).
                </p>
              </div>
              <div className="inline-flex p-1 rounded border border-light-outline-variant bg-light-surface-container-low w-fit shrink-0">
                <button
                  type="button"
                  onClick={() => setMockMode('cat')}
                  className={`px-3 py-1.5 rounded-sm font-label text-label-sm whitespace-nowrap ${
                    mockMode === 'cat' ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant'
                  }`}
                >
                  Strict CAT
                </button>
                <button
                  type="button"
                  onClick={() => setMockMode('review')}
                  className={`px-3 py-1.5 rounded-sm font-label text-label-sm whitespace-nowrap ${
                    mockMode === 'review' ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant'
                  }`}
                >
                  Review &amp; Flag
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <div className="inline-flex p-1 rounded border border-light-outline-variant bg-light-surface-container-low">
                <button
                  type="button"
                  onClick={() => setMockCategory('subject')}
                  className={`px-3 py-1.5 rounded-sm font-label text-label-sm whitespace-nowrap ${
                    mockCategory === 'subject'
                      ? 'bg-light-surface-container-lowest text-light-primary shadow-xs font-semibold'
                      : 'text-light-on-surface-variant'
                  }`}
                >
                  Subject-Wise Mocks (55)
                </button>
                <button
                  type="button"
                  onClick={() => setMockCategory('mixed')}
                  className={`px-3 py-1.5 rounded-sm font-label text-label-sm whitespace-nowrap ${
                    mockCategory === 'mixed'
                      ? 'bg-light-surface-container-lowest text-light-primary shadow-xs font-semibold'
                      : 'text-light-on-surface-variant'
                  }`}
                >
                  Mixed Bag Full (30)
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  launchSeededMock(
                    HALF_MOCK_SPEC.id,
                    HALF_MOCK_SPEC.title,
                    HALF_MOCK_SPEC.targetQuestions,
                    HALF_MOCK_SPEC.durationMinutes
                  )
                }
                className="px-gutter-md py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-sm whitespace-nowrap"
              >
                Start Half Mock (75 Q)
              </button>
            </div>
          </article>

          {mockCategory === 'subject' && (
            <>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setMockSubjectFilter('ALL')}
                  className={`px-3 py-1.5 rounded-full font-label text-label-sm border whitespace-nowrap ${
                    mockSubjectFilter === 'ALL'
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  All 11 (55)
                </button>
                {AMC_BLUEPRINT_SPECS.map((spec) => (
                  <button
                    key={spec.subject}
                    type="button"
                    onClick={() => setMockSubjectFilter(spec.subject)}
                    className={`px-3 py-1.5 rounded-full font-label text-label-sm border whitespace-nowrap ${
                      mockSubjectFilter === spec.subject
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                    }`}
                  >
                    {spec.shortLabel} (5)
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                {visibleSubjectMocks.map((mock) => {
                  const done = completedMockIds.has(mock.id);
                  return (
                    <article
                      key={mock.id}
                      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                          {mock.targetQuestions} Q / {mock.durationMinutes}m · {done ? 'Completed' : 'Ready'}
                        </span>
                        <h3 className="font-title text-title-md text-light-on-surface">{mock.title}</h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">{mock.focusLabel}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          launchSeededMock(
                            mock.id,
                            mock.title,
                            mock.targetQuestions,
                            mock.durationMinutes,
                            mock.subject
                          )
                        }
                        className={`w-full py-2 rounded font-label text-label-sm ${
                          done
                            ? 'border border-light-outline-variant bg-light-surface-container-low text-light-on-surface'
                            : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                        }`}
                      >
                        {done ? 'Retake Mock' : 'Start Mock'}
                      </button>
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {mockCategory === 'mixed' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              {MOCK_EXAMS.map((mock) => {
                const done = completedMockIds.has(mock.id);
                return (
                  <article
                    key={mock.id}
                    className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {mock.targetQuestions} Q / {mock.durationMinutes}m · {done ? 'Completed' : 'Ready'}
                      </span>
                      <h3 className="font-title text-title-md text-light-on-surface">{mock.title}</h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{mock.focusLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        launchSeededMock(
                          mock.id,
                          mock.title,
                          mock.targetQuestions,
                          mock.durationMinutes
                        )
                      }
                      className={`w-full py-2 rounded font-label text-label-sm ${
                        done
                          ? 'border border-light-outline-variant bg-light-surface-container-low text-light-on-surface'
                          : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                      }`}
                    >
                      {done ? 'Retake (150 Q)' : 'Start Mock (150 Q)'}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
