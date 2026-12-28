import { useMemo, useState } from 'react';
import {
  buildBlueprintHierarchy,
  enrichAllQuestions,
  VERIFIED_AMC_EXAM_FACTS,
} from '../data/blueprint';
import { HALF_MOCK_SPEC, MOCK_EXAMS, PRESET_COMBOS } from '../data/mocks';
import { MCQ_QUESTIONS } from '../data/questions';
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

type HubTab = 'hierarchy' | 'combos' | 'mocks';

function ProgressRing({ pct, label }: { pct: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 18;
  const circ = 2 * Math.PI * r;
  const dash = circ * (1 - clamped / 100);
  return (
    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center" aria-label={`${label}: ${clamped}%`}>
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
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
  const [tab, setTab] = useState<HubTab>('hierarchy');
  const [expandedSubject, setExpandedSubject] = useState<AmcSubject | null>('Medicine');
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Custom Combo Builder state
  const [selectedSubjects, setSelectedSubjects] = useState<AmcSubject[]>(['Medicine', 'Surgery']);
  const [comboCount, setComboCount] = useState<number>(20);
  const [comboMode, setComboMode] = useState<'tutor' | 'exam' | 'cat'>('exam');
  const [comboStatus, setComboStatus] = useState<'all' | 'unseen' | 'incorrect' | 'flagged'>('unseen');
  const [comboDifficulty, setComboDifficulty] = useState<'all' | QuestionDifficulty>('all');
  const [comboDurationMin, setComboDurationMin] = useState<number>(28);

  // Mock settings
  const [mockMode, setMockMode] = useState<'cat' | 'review'>('cat');

  const allEnriched = useMemo(() => {
    const generated = Array.isArray(account.generatedQuestions) ? account.generatedQuestions : [];
    const seen = new Set<string>();
    const merged = [];
    for (const q of [...MCQ_QUESTIONS, ...generated]) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        merged.push(q);
      }
    }
    return enrichAllQuestions(merged);
  }, [account.generatedQuestions]);

  const hierarchy = useMemo(() => buildBlueprintHierarchy(allEnriched), [allEnriched]);

  const filteredHierarchy = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return hierarchy;
    return hierarchy
      .map((s) => {
        const subjectMatches = s.subject.toLowerCase().includes(q);
        const matchingTopics = s.topics.filter(
          (t) =>
            subjectMatches ||
            t.topic.toLowerCase().includes(q) ||
            t.subtopics.some((sub) => sub.subtopic.toLowerCase().includes(q)) ||
            t.guidelines.some((g) => g.toLowerCase().includes(q))
        );
        if (!subjectMatches && matchingTopics.length === 0) return null;
        return { ...s, topics: matchingTopics };
      })
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [hierarchy, search]);

  const weakestTopicIds = useMemo(() => {
    const stats = allEnriched.reduce<Map<string, { attempted: number; correct: number; ids: string[] }>>(
      (acc, q) => {
        const entry = acc.get(q.topic) ?? { attempted: 0, correct: 0, ids: [] };
        entry.ids.push(q.id);
        const ans = account.answeredMap[q.id];
        if (ans) {
          entry.attempted += 1;
          if (ans.correct) entry.correct += 1;
        }
        acc.set(q.topic, entry);
        return acc;
      },
      new Map()
    );
    return Array.from(stats.entries())
      .map(([topic, data]) => ({
        topic,
        accuracy: data.attempted > 0 ? data.correct / data.attempted : 0.5,
        attempted: data.attempted,
        ids: data.ids,
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 3)
      .flatMap((t) => t.ids);
  }, [allEnriched, account.answeredMap]);

  const toggleComboSubject = (subject: AmcSubject) => {
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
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
      title: `Custom Combo — ${activeSubjects ? activeSubjects.join(' + ') : 'All Subjects'}`,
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

  const handleLaunchMock = (mockId: string, title: string, targetQuestions: number, durationMinutes: number) => {
    // Deterministic seeded order per mock so each mock produces a distinct blueprint-weighted sequence
    let seed = 0;
    for (let i = 0; i < mockId.length; i++) {
      seed = (Math.imul(seed, 31) + mockId.charCodeAt(i)) >>> 0;
    }
    const ordered = [...allEnriched]
      .map((q) => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return { q, k: seed };
      })
      .sort((a, b) => a.k - b.k)
      .map((x) => x.q);

    const chosen = ordered.slice(0, Math.min(targetQuestions, ordered.length));
    const proportionalDurationSec = Math.round(
      chosen.length * VERIFIED_AMC_EXAM_FACTS.amc1.secondsPerQuestion
    );
    onLaunchSession({
      id: `mock-run-${mockId}-${Date.now()}`,
      title,
      mockId,
      questionIds: chosen.map((q) => q.id),
      questionCount: chosen.length,
      durationSec:
        chosen.length === targetQuestions ? durationMinutes * 60 : proportionalDurationSec,
      mode: mockMode === 'cat' ? 'cat' : 'exam',
      autoStartExam: true,
    });
  };

  const completedMockIds = useMemo(
    () => new Set((account.mockHistory ?? []).map((m) => m.mockId)),
    [account.mockHistory]
  );

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="flex flex-col gap-gutter-sm">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-secondary hover:underline w-fit"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Dashboard</span>
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Practice Hub &amp; Mock Exams
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
              Browse the 3-level AMC blueprint hierarchy, build custom mini-tests in under 3 taps, or sit
              proportional mocks ({allEnriched.length} live curated/AI MCQs loaded today).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() =>
                onLaunchSession({
                  id: `weakness-${Date.now()}`,
                  title: 'Weakness Combo — Lowest-Scoring Topics',
                  questionIds: weakestTopicIds,
                  questionCount: Math.min(20, weakestTopicIds.length),
                  durationSec: Math.min(20, weakestTopicIds.length) * 84,
                  mode: 'tutor',
                })
              }
              className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-90 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                target
              </span>
              <span>Weakness Combo</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onLaunchSession({
                  id: `diagnostic-${Date.now()}`,
                  title: '40-Question Baseline Diagnostic',
                  questionIds: allEnriched.slice(0, Math.min(40, allEnriched.length)).map((q) => q.id),
                  questionCount: Math.min(40, allEnriched.length),
                  durationSec: Math.min(40, allEnriched.length) * 84,
                  mode: 'exam',
                  isDiagnostic: true,
                  autoStartExam: true,
                })
              }
              className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low whitespace-nowrap"
            >
              <span>Baseline Diagnostic</span>
            </button>
          </div>
        </div>

        {/* Segmented Hub Tabs */}
        <div
          className="inline-flex flex-wrap gap-1 p-1 rounded border border-light-outline-variant bg-light-surface-container-low w-fit"
          role="tablist"
          aria-label="Practice Hub sections"
        >
          {(
            [
              { id: 'hierarchy', label: 'Subject & Topic Hierarchy' },
              { id: 'combos', label: 'Mini-Test Combos' },
              { id: 'mocks', label: 'Mock Exams (30)' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`px-gutter-md py-2 rounded-sm font-label text-label-sm transition-colors duration-state-change whitespace-nowrap ${
                tab === t.id
                  ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* ==================== HIERARCHY TAB ==================== */}
      {tab === 'hierarchy' && (
        <section className="flex flex-col gap-gutter-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <label className="relative flex items-center w-full sm:w-80">
              <span className="sr-only">Search subjects, topics, subtopics, or guidelines</span>
              <span
                className="material-symbols-outlined text-title-lg text-light-on-surface-variant absolute left-3 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search subject, topic, or guideline..."
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:outline-none"
              />
            </label>
            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {allEnriched.length} published &amp; active items · 7 official AMC blueprint subjects
            </p>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {filteredHierarchy.map((node) => {
              const attempted = node.questionIds.filter((id) => Boolean(account.answeredMap[id])).length;
              const correct = node.questionIds.filter((id) => account.answeredMap[id]?.correct).length;
              const pct = node.count > 0 ? Math.round((attempted / node.count) * 100) : 0;
              const mastery = attempted > 0 ? Math.round((correct / attempted) * 100) : null;
              const isOpen = expandedSubject === node.subject;

              return (
                <article
                  key={node.subject}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden"
                >
                  <div className="p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedSubject(isOpen ? null : node.subject)}
                      className="flex items-center gap-gutter-md text-left flex-1 min-w-0"
                    >
                      <ProgressRing pct={pct} label={`${node.subject} completion`} />
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <h2 className="font-title text-title-lg text-light-on-surface">
                          {node.subject}
                        </h2>
                        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                          {node.weightPct}% blueprint weight · {node.count} live published ·{' '}
                          {attempted}/{node.count} done
                          {mastery !== null ? ` · ${mastery}% mastery` : ''} · Target {node.targetQuestions} (+{node.reserveQuestions} reserve)
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-gutter-sm shrink-0">
                      <button
                        type="button"
                        disabled={node.count === 0}
                        onClick={() =>
                          onLaunchSession({
                            id: `subj-${node.subject}-${Date.now()}`,
                            title: `${node.subject} — Subject Practice`,
                            subjectFilters: [node.subject],
                            questionIds: node.questionIds,
                            mode: 'tutor',
                          })
                        }
                        className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container disabled:opacity-40 whitespace-nowrap"
                      >
                        Practise Subject
                      </button>
                      <button
                        type="button"
                        aria-label={isOpen ? `Collapse ${node.subject}` : `Expand ${node.subject}`}
                        onClick={() => setExpandedSubject(isOpen ? null : node.subject)}
                        className="p-2 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          {isOpen ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-light-outline-variant bg-light-surface-container-low/60 px-gutter-lg py-gutter-md flex flex-col gap-gutter-sm">
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Core guidelines: {node.keyGuidelines.join(' · ')}
                      </p>
                      {node.topics.length === 0 ? (
                        <p className="font-body text-body-sm italic text-light-on-surface-variant">
                          No matching topics loaded in this filter yet.
                        </p>
                      ) : (
                        <div className="flex flex-col divide-y divide-light-outline-variant">
                          {node.topics.map((t) => {
                            const tAttempted = t.questionIds.filter((id) => Boolean(account.answeredMap[id])).length;
                            const tCorrect = t.questionIds.filter((id) => account.answeredMap[id]?.correct).length;
                            const tMastery = tAttempted > 0 ? Math.round((tCorrect / tAttempted) * 100) : null;
                            const tKey = `${node.subject}::${t.topic}`;
                            const tOpen = expandedTopic === tKey;
                            return (
                              <div key={tKey} className="py-gutter-sm flex flex-col gap-gutter-xs">
                                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedTopic(tOpen ? null : tKey)}
                                    className="text-left flex flex-col gap-0.5 flex-1 min-w-0"
                                  >
                                    <span className="font-label text-label-lg text-light-on-surface">
                                      {t.topic}
                                    </span>
                                    <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                                      {t.count} published · {tAttempted}/{t.count} attempted
                                      {tMastery !== null ? ` · ${tMastery}% mastery` : ''} ·{' '}
                                      {t.guidelines.slice(0, 2).join(', ')}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onLaunchSession({
                                        id: `topic-${t.topic}-${Date.now()}`,
                                        title: `${node.subject} > ${t.topic}`,
                                        subjectFilters: [node.subject],
                                        topicFilters: [t.topic],
                                        questionIds: t.questionIds,
                                        mode: 'tutor',
                                      })
                                    }
                                    className="px-3 py-1.5 rounded border border-light-secondary text-light-secondary font-label text-label-sm hover:bg-light-secondary-container whitespace-nowrap"
                                  >
                                    Start Topic
                                  </button>
                                </div>

                                {tOpen && (
                                  <div className="pl-gutter-md pt-gutter-xs flex flex-col gap-1">
                                    {t.subtopics.map((sub) => (
                                      <div
                                        key={sub.subtopic}
                                        className="flex items-center justify-between gap-gutter-sm py-1 text-body-sm"
                                      >
                                        <span className="text-light-on-surface-variant">
                                          {sub.subtopic}{' '}
                                          <span className="font-mono text-mono-sm tabular-nums">
                                            ({sub.count})
                                          </span>
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onLaunchSession({
                                              id: `sub-${sub.subtopic}-${Date.now()}`,
                                              title: `${t.topic} > ${sub.subtopic}`,
                                              questionIds: sub.questionIds,
                                              mode: 'tutor',
                                            })
                                          }
                                          className="font-label text-label-sm text-light-primary hover:underline whitespace-nowrap"
                                        >
                                          Drill
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== COMBOS TAB ==================== */}
      {tab === 'combos' && (
        <section className="flex flex-col gap-gutter-lg">
          {/* Curated Presets */}
          <div className="flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Curated Preset Mini-Tests
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              {PRESET_COMBOS.map((preset) => {
                const matching = allEnriched.filter((q) => {
                  if (preset.subjects && !preset.subjects.includes(q.subject)) return false;
                  if (preset.domains && !preset.domains.includes(q.domain)) return false;
                  if (preset.highYieldOnly && !q.highYield) return false;
                  return true;
                });
                const unseen = matching.filter((q) => !account.answeredMap[q.id]);
                const ordered = [...unseen, ...matching.filter((q) => Boolean(account.answeredMap[q.id]))];
                const chosen = ordered.slice(0, preset.questionCount);
                return (
                  <article
                    key={preset.id}
                    className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                        {chosen.length} Q · {Math.ceil((chosen.length * 84) / 60)} min · {unseen.length} unseen
                      </span>
                      <h3 className="font-title text-title-md text-light-on-surface">
                        {preset.title}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {preset.subtitle}
                      </p>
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
          </div>

          {/* Custom Combo Builder */}
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Custom Combo Builder
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Combine any subjects, difficulty, status filter, and duration. Unseen items are
                always prioritised so combos never repeat until you exhaust the pool.
              </p>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface">
                1. Select Subjects
              </span>
              <div className="flex flex-wrap gap-gutter-xs">
                {hierarchy.map((h) => {
                  const active = selectedSubjects.includes(h.subject);
                  return (
                    <button
                      key={h.subject}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleComboSubject(h.subject)}
                      className={`px-3 py-1.5 rounded border font-label text-label-sm transition-colors duration-state-change whitespace-nowrap ${
                        active
                          ? 'bg-light-secondary-container border-light-secondary text-light-on-secondary-container'
                          : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      {h.subject} ({h.count})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Questions</span>
                <select
                  value={comboCount}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setComboCount(n);
                    setComboDurationMin(Math.ceil((n * 84) / 60));
                  }}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
                >
                  {[5, 10, 20, 30, 50, 75].map((n) => (
                    <option key={n} value={n}>
                      {n} questions
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Duration (min)</span>
                <input
                  type="number"
                  min={5}
                  max={210}
                  value={comboDurationMin}
                  onChange={(e) => setComboDurationMin(Math.max(5, Math.min(210, Number(e.target.value) || 15)))}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-body-md text-light-on-surface tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Status</span>
                <select
                  value={comboStatus}
                  onChange={(e) => setComboStatus(e.target.value as typeof comboStatus)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
                >
                  <option value="unseen">Unseen first</option>
                  <option value="incorrect">Incorrect only</option>
                  <option value="flagged">Flagged only</option>
                  <option value="all">All statuses</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Difficulty</span>
                <select
                  value={comboDifficulty}
                  onChange={(e) => setComboDifficulty(e.target.value as typeof comboDifficulty)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
                >
                  <option value="all">All difficulties</option>
                  <option value="Foundation">Foundation</option>
                  <option value="Core">Core</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Mode</span>
                <select
                  value={comboMode}
                  onChange={(e) => setComboMode(e.target.value as typeof comboMode)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface"
                >
                  <option value="exam">Timed (Review &amp; Flag)</option>
                  <option value="cat">Strict CAT (No back)</option>
                  <option value="tutor">Tutor (Instant feedback)</option>
                </select>
              </label>
            </div>

            <div className="pt-gutter-xs">
              <button
                type="button"
                onClick={handleLaunchCustomCombo}
                className="inline-flex items-center gap-gutter-sm px-gutter-xl py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
              >
                <span>Launch Custom Combo</span>
              </button>
            </div>
          </article>
        </section>
      )}

      {/* ==================== MOCK EXAMS TAB ==================== */}
      {tab === 'mocks' && (
        <section className="flex flex-col gap-gutter-lg">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-0.5 max-w-prose">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Verified AMC 1 Exam Simulator
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Official format (amc.org.au): 150 single-best-answer MCQs, 210 minutes (84 s/Q),
                  0–500 scale (250 pass). Currently draws from all {allEnriched.length} live curated
                  items proportionally while the 6,000-question bank expands in reviewed batches.
                </p>
              </div>
              <div className="inline-flex p-1 rounded border border-light-outline-variant bg-light-surface-container-low shrink-0">
                <button
                  type="button"
                  onClick={() => setMockMode('cat')}
                  className={`px-3 py-1.5 rounded-sm font-label text-label-sm whitespace-nowrap ${
                    mockMode === 'cat'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant'
                  }`}
                >
                  Strict CAT (No Back)
                </button>
                <button
                  type="button"
                  onClick={() => setMockMode('review')}
                  className={`px-3 py-1.5 rounded-sm font-label text-label-sm whitespace-nowrap ${
                    mockMode === 'review'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant'
                  }`}
                >
                  Review &amp; Flag
                </button>
              </div>
            </div>

            <div className="border-t border-light-outline-variant pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h3 className="font-title text-title-md text-light-on-surface">
                  {HALF_MOCK_SPEC.title}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {HALF_MOCK_SPEC.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleLaunchMock(
                    HALF_MOCK_SPEC.id,
                    HALF_MOCK_SPEC.title,
                    HALF_MOCK_SPEC.targetQuestions,
                    HALF_MOCK_SPEC.durationMinutes
                  )
                }
                className="px-gutter-lg py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-90 whitespace-nowrap"
              >
                Start Half Mock
              </button>
            </div>
          </article>

          {/* Mock History Summary */}
          {(account.mockHistory ?? []).length > 0 && (
            <article className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                Completed Mock History ({account.mockHistory.length})
              </h2>
              <div className="flex flex-col divide-y divide-light-outline-variant">
                {account.mockHistory.slice(0, 6).map((m) => (
                  <div
                    key={m.id}
                    className="py-2 flex flex-wrap items-center justify-between gap-gutter-sm text-body-sm"
                  >
                    <div>
                      <span className="font-label text-label-md text-light-on-surface">
                        {m.title}
                      </span>{' '}
                      <span className="text-light-on-surface-variant">
                        · {new Date(m.completedAt).toLocaleDateString('en-AU')} · {m.mode.toUpperCase()} · {m.guessedCount} guessed
                      </span>
                    </div>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        m.passed ? 'text-success' : 'text-light-error'
                      }`}
                    >
                      {m.correct}/{m.totalQuestions} · {m.scaledScore}/500 ({m.passed ? 'Pass' : 'Below Pass'})
                    </span>
                  </div>
                ))}
              </div>
            </article>
          )}

          {/* 30 Mock Exam Blueprints */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {MOCK_EXAMS.map((mock) => {
              const done = completedMockIds.has(mock.id);
              const runSize = Math.min(mock.targetQuestions, allEnriched.length);
              return (
                <article
                  key={mock.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      Target {mock.targetQuestions} Q / {mock.durationMinutes}m ·{' '}
                      {done ? 'Completed' : 'Ready'}
                    </span>
                    <h3 className="font-title text-title-md text-light-on-surface">{mock.title}</h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {mock.focusLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleLaunchMock(mock.id, mock.title, mock.targetQuestions, mock.durationMinutes)
                    }
                    className={`w-full py-2 rounded font-label text-label-sm transition-colors duration-state-change ${
                      done
                        ? 'border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container'
                        : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                    }`}
                  >
                    {done
                      ? `Retake (${runSize} live Q)`
                      : `Start Mock (${runSize} live Q)`}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
