import { useMemo } from 'react';
import { buildBlueprintHierarchy, enrichAllQuestions } from '../data/blueprint';
import { getCombinedBankQuestions } from '../data/expandedBank';
import { FLASHCARDS } from '../data/flashcards';
import { OSCE_STATIONS } from '../data/osceStations';
import { getAmc1ScoreMeta, getDueSrsItems, getWeekdayIndex } from '../lib/storage';
import type { AccountProgress, ErrorType, RouteId } from '../types';

interface DashboardViewProps {
  account: AccountProgress;
  streakNotice?: string | null;
  onNavigate: (route: RouteId) => void;
  onStartDaily20: () => void;
  onStartDiagnostic?: () => void;
  onOpenOnboarding?: () => void;
  onOpenSpecialty: (specialty: string) => void;
  onToggleTodayGoal: () => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const ERROR_LABELS: Record<ErrorType, string> = {
  knowledge_gap: 'Knowledge gap',
  misread_stem: 'Misread stem',
  guideline_outdated: 'Guideline outdated',
  careless: 'Careless',
};

export function DashboardView({
  account,
  streakNotice = null,
  onNavigate,
  onStartDaily20,
  onStartDiagnostic,
  onOpenOnboarding,
  onOpenSpecialty,
  onToggleTodayGoal,
}: DashboardViewProps) {
  const dailyGoalPct = Math.min(100, Math.round((account.todayXp / 50) * 100));
  const goalComplete = account.todayXp >= 50;
  const remainingGoalXp = Math.max(0, 50 - account.todayXp);
  const todayWeekdayIdx = getWeekdayIndex();
  const displayStreak = account.streak || 0;
  const scoreMeta = getAmc1ScoreMeta(account);
  const projectedAmc1 = scoreMeta.score;
  const amc1Pct = Math.min(100, Math.round((projectedAmc1 / 500) * 100));
  const rangeLow = Math.max(0, projectedAmc1 - (scoreMeta.isCalibrated ? 22 : 45));
  const rangeHigh = Math.min(500, projectedAmc1 + (scoreMeta.isCalibrated ? 22 : 45));

  const completedStations = account.completedStationIds.length;
  const totalStations = OSCE_STATIONS.length;
  const amc2Pct = totalStations > 0 ? Math.min(100, Math.round((completedStations / totalStations) * 100)) : 0;
  const srsDueItems = getDueSrsItems(account);
  const srsDueCount = srsDueItems.length;
  const srsTotalScheduled = account.srsQueue.length;

  const weakTopics = Object.values(account.topicStats)
    .map((stat) => ({
      ...stat,
      accuracy: stat.attempted > 0 ? Math.round((stat.correct / stat.attempted) * 100) : 100,
    }))
    .filter((stat) => stat.attempted > 0 && stat.accuracy < 60)
    .sort((a, b) => a.accuracy - b.accuracy);

  const enrichedAll = useMemo(() => {
    const generated = Array.isArray(account.generatedQuestions) ? account.generatedQuestions : [];
    return enrichAllQuestions(getCombinedBankQuestions(generated));
  }, [account.generatedQuestions]);

  const subjectHeatmap = useMemo(() => {
    const nodes = buildBlueprintHierarchy(enrichedAll);
    return nodes.map((node) => {
      let attempted = 0;
      let correct = 0;
      for (const topic of node.topics) {
        for (const sub of topic.subtopics) {
          for (const qid of sub.questionIds) {
            const rec = account.answeredMap[qid];
            if (rec) {
              attempted += 1;
              if (rec.correct) correct += 1;
            }
          }
        }
      }
      const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : null;
      return {
        subject: node.subject,
        weightPct: node.weightPct,
        liveCount: node.count,
        attempted,
        correct,
        accuracy,
      };
    });
  }, [enrichedAll, account.answeredMap]);

  const confidenceAnalytics = useMemo(() => {
    let luckyGuesses = 0;
    let confidentWrongs = 0;
    let unratedAnswers = 0;
    const errorCounts: Record<ErrorType, number> = {
      knowledge_gap: 0,
      misread_stem: 0,
      guideline_outdated: 0,
      careless: 0,
    };

    for (const rec of Object.values(account.answeredMap)) {
      if (!rec.confidence) unratedAnswers += 1;
      if (rec.correct && rec.confidence === 'guessed') luckyGuesses += 1;
      if (!rec.correct && rec.confidence === 'sure') confidentWrongs += 1;
      if (!rec.correct && rec.errorType) errorCounts[rec.errorType] += 1;
    }

    return { luckyGuesses, confidentWrongs, unratedAnswers, errorCounts };
  }, [account.answeredMap]);

  const onboarding = account.onboarding;
  const daysUntilExam = useMemo(() => {
    if (!onboarding?.examDate) return null;
    const target = new Date(onboarding.examDate).getTime();
    if (Number.isNaN(target)) return null;
    const diff = Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24));
    return diff;
  }, [onboarding?.examDate]);

  const weeklyPlan = useMemo(() => {
    const hrs = Math.max(2, onboarding?.hoursPerWeek || 10);
    const perSessionMins = Math.round((hrs * 60) / 5);
    const focusSubject =
      subjectHeatmap
        .filter((s) => s.accuracy !== null)
        .sort((a, b) => (a.accuracy ?? 100) - (b.accuracy ?? 100))[0]?.subject ?? 'Medicine';

    const goalLabel =
      onboarding?.examGoal === 'amc2'
        ? 'AMC 2 Clinical focus'
        : onboarding?.examGoal === 'both'
          ? 'AMC 1 + AMC 2 dual track'
          : 'AMC 1 MCQ focus';

    return {
      hrs,
      goalLabel,
      blocks: [
        { day: 'Mon', task: `Daily 20 Mix + ${focusSubject} review`, mins: perSessionMins },
        { day: 'Tue', task: 'SRS Flashcards + Prescribing drill', mins: perSessionMins },
        { day: 'Wed', task: onboarding?.examGoal === 'amc2' ? 'OSCE Station Practice (2m+8m)' : 'Mini-test combo (20 Q timed)', mins: perSessionMins },
        { day: 'Thu', task: 'Error log debrief with AI Tutor', mins: Math.max(30, Math.round(perSessionMins * 0.8)) },
        { day: 'Sat', task: onboarding?.examGoal === 'amc2' ? 'Peer-scored OSCE pair' : 'Half/Full Mock simulation', mins: Math.max(60, Math.round(perSessionMins * 1.4)) },
      ],
    };
  }, [onboarding, subjectHeatmap]);

  const totalErrorsLogged = Object.values(confidenceAnalytics.errorCounts).reduce((a, b) => a + b, 0);

  return (
    <section className="flex flex-col gap-gutter-lg pb-6">
      {/* EatClub-Inspired Bold Hero Banner */}
      <header className="rounded-2xl bg-light-primary text-light-on-primary p-5 sm:p-7 flex flex-col gap-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-on-primary/15 text-light-on-primary font-mono text-[11px] font-semibold w-fit">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">bolt</span>
              {enrichedAll.length.toLocaleString()} MCQs · 5,200 Recalls · {totalStations} OSCE Live
            </span>
            <h1 className="font-headline text-headline-lg sm:text-[2rem] leading-tight">
              Ready for your AMC win today?
            </h1>
            <p className="font-body text-body-md text-light-on-primary/80">
              {onboarding?.completed
                ? `${weeklyPlan.goalLabel} · ${weeklyPlan.hrs} hrs/wk${
                    daysUntilExam !== null && daysUntilExam > 0 ? ` · ${daysUntilExam} days to exam` : ''
                  }`
                : 'Personalised Australian-guideline prep for AMC Part 1 & AMC Part 2.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onStartDaily20}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-light-on-primary text-light-primary font-label text-label-md hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                play_arrow
              </span>
              <span>Start Daily 20</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tutor')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-light-on-primary/15 border border-light-on-primary/30 text-light-on-primary font-label text-label-md hover:bg-light-on-primary/25 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                psychology
              </span>
              <span>AI Tutor</span>
            </button>
            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-full text-light-on-primary/85 font-label text-label-sm hover:bg-light-on-primary/10 whitespace-nowrap"
              >
                <span>{onboarding?.completed ? 'Edit Goal' : 'Set Goal'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* EatClub-Style Horizontal Scrollable Category Shortcut Pills */}
      <nav aria-label="Quick study modes" className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { icon: 'grid_view', label: 'Subjects (11)', route: 'practice' as RouteId },
          { icon: 'history_edu', label: '2-Yr Recalls (5,200)', route: 'practice' as RouteId },
          { icon: 'stethoscope', label: `OSCE Room (${totalStations})`, route: 'amc2' as RouteId },
          { icon: 'style', label: `Flashcards (${FLASHCARDS.length})`, route: 'flashcards' as RouteId },
          { icon: 'menu_book', label: 'Handbooks & AU Map', route: 'books' as RouteId },
          { icon: 'inventory_2', label: 'Revision Vault', route: 'vault' as RouteId },
          { icon: 'calendar_month', label: 'Smart Timetable', route: 'timetable' as RouteId },
        ].map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => onNavigate(chip.route)}
            className="inline-flex items-center gap-1.5 shrink-0 px-4 py-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:border-light-secondary hover:bg-light-secondary-container/30 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] text-light-secondary" aria-hidden="true">
              {chip.icon}
            </span>
            <span>{chip.label}</span>
          </button>
        ))}
      </nav>

      {/* EatClub-Style Punchy Quick-Pick Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            badge: `${enrichedAll.length.toLocaleString()}+ Qs`,
            badgeCls: 'bg-light-secondary-container text-light-on-secondary-container',
            title: 'Standard QBank',
            sub: '11 subjects · 55 mocks + 30 mixed',
            cta: 'Practice Now',
            action: () => onNavigate('practice'),
          },
          {
            badge: '5,200 LIVE',
            badgeCls: 'bg-streak-container text-on-streak-container',
            title: '2-Year Recalls',
            sub: 'Tagged by month & repeat frequency',
            cta: 'Open Recalls',
            action: () => onNavigate('practice'),
          },
          {
            badge: `${totalStations} STATIONS`,
            badgeCls: 'bg-success-container text-on-success-container',
            title: 'AMC 2 Exam Room',
            sub: 'Real-time AI examiner & rubric',
            cta: 'Enter Room',
            action: () => onNavigate('amc2'),
          },
          {
            badge: 'AUTO NOTES',
            badgeCls: 'bg-light-surface-container-high text-light-on-surface',
            title: 'Revision Vault',
            sub: 'Mistakes, crisp notes & flashcards',
            cta: 'Review Notes',
            action: () => onNavigate('vault'),
          },
        ].map((card) => (
          <button
            key={card.title}
            type="button"
            onClick={card.action}
            className="text-left rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col justify-between gap-3 hover:border-light-secondary transition-colors shadow-xs"
          >
            <div className="flex flex-col gap-1.5">
              <span className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold w-fit ${card.badgeCls}`}>
                {card.badge}
              </span>
              <h2 className="font-title text-title-md text-light-on-surface leading-snug">
                {card.title}
              </h2>
              <p className="font-body text-[12px] text-light-on-surface-variant leading-snug">
                {card.sub}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary">
              {card.cta}
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">arrow_forward</span>
            </span>
          </button>
        ))}
      </div>

      {/* Diagnostic Prompt if new user */}
      {scoreMeta.answeredCount < 5 && onStartDiagnostic && (
        <article className="bg-light-secondary-container/40 border border-light-secondary/40 rounded-md p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h2 className="font-title text-title-md text-light-primary">
              Start with your 40-Question Baseline Diagnostic
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant max-w-prose">
              Quickly map your strengths across all 11 AMC subjects ({enrichedAll.length.toLocaleString()} MCQs live · {FLASHCARDS.length} flashcards · {totalStations} OSCE stations) so your Daily 20 and weekly plan adapt immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartDiagnostic}
            className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container shrink-0 whitespace-nowrap"
          >
            Launch Diagnostic
          </button>
        </article>
      )}

      {/* Streak & Daily XP Card */}
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div className="w-12 h-12 rounded-md bg-streak-container flex items-center justify-center shrink-0">
              <span
                className="material-symbols-outlined material-symbols-filled text-headline-lg text-streak"
                aria-hidden="true"
              >
                local_fire_department
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h2 className="font-title text-title-lg text-light-on-surface tabular-nums">
                  {displayStreak} Day Streak
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm whitespace-nowrap">
                  {account.freezes} Freezes Ready
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Miss a day? A freeze saves your streak automatically — otherwise it resets · Earn 50 XP daily
              </p>
              {streakNotice && (
                <p className="font-label text-label-sm text-streak">{streakNotice}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={goalComplete}
            onClick={onToggleTodayGoal}
            className={`inline-flex items-center justify-center gap-1.5 px-gutter-md py-2 rounded font-label text-label-md transition-opacity duration-state-change shrink-0 whitespace-nowrap ${
              goalComplete
                ? 'bg-success-container text-on-success-container cursor-default'
                : 'bg-streak-container text-on-streak-container hover:opacity-90'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {goalComplete ? 'check_circle' : 'bolt'}
            </span>
            <span>
              {goalComplete
                ? 'Daily Goal Completed'
                : `Log Today's Goal (+${remainingGoalXp} XP)`}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-lg pt-gutter-sm border-t border-light-outline-variant">
          <div
            className="lg:col-span-7 flex items-center justify-between gap-gutter-sm"
            aria-label="Weekly streak tracker"
          >
            {WEEKDAYS.map((day, i) => {
              const isToday = i === todayWeekdayIdx;
              const done = account.completedDays.includes(i) || (isToday && goalComplete);
              return (
                <div key={day} className="flex flex-col items-center gap-1">
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center ${
                      done
                        ? 'bg-streak text-on-streak'
                        : isToday
                          ? 'bg-light-surface-container-low border-2 border-streak text-streak'
                          : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-title-md ${
                        isToday && done ? 'material-symbols-filled' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {isToday ? 'local_fire_department' : done ? 'check' : 'remove'}
                    </span>
                  </span>
                  <span
                    className={`font-label text-label-sm ${
                      isToday ? 'text-streak' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {isToday ? 'Today' : day}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5 flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Daily XP Goal
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                {account.todayXp} / 50 XP
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
              <div
                className="h-full bg-streak rounded-full transition-all duration-surface-enter"
                style={{ width: `${dailyGoalPct}%` }}
              />
            </div>
          </div>
        </div>
      </article>

      {/* Readiness Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 items-stretch gap-gutter-md">
        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              AMC 1 Estimated Score Range
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Pass 250/500
            </span>
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <p className="font-mono text-mono-lg text-light-primary tabular-nums">
                {scoreMeta.answeredCount === 0 ? '—' : `${rangeLow}–${rangeHigh}`}
                <span className="text-body-sm text-light-on-surface-variant"> /500</span>
              </p>
              <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                {scoreMeta.answeredCount === 0
                  ? 'No MCQs yet'
                  : scoreMeta.isCalibrated
                    ? `${scoreMeta.accuracyPct}% (${scoreMeta.correctCount}/${scoreMeta.answeredCount})`
                    : `Provisional · ${scoreMeta.answeredCount}/10 MCQs`}
              </span>
            </div>
            <div className="relative w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-surface-enter ${
                  scoreMeta.answeredCount > 0 && !scoreMeta.passed ? 'bg-streak' : 'bg-light-primary'
                }`}
                style={{ width: `${Math.max(projectedAmc1 > 0 ? 4 : 1, amc1Pct)}%` }}
              />
              <span
                className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-light-outline"
                aria-hidden="true"
                title="250/500 pass mark"
              />
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Study estimate only — not a guarantee of your official AMC exam score. Peer percentile comparison is hidden until a statistically valid anonymised cohort is available.
            </p>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              AMC 2 Clinical Progress
            </h2>
            <span className="font-label text-label-sm text-light-secondary">
              {totalStations} live · Exam pass 9/14
            </span>
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-mono text-mono-lg text-light-primary tabular-nums">
              {completedStations}/{totalStations}
            </p>
            <div className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
              <div
                className="h-full bg-light-secondary rounded-full transition-all duration-surface-enter"
                style={{ width: `${Math.max(completedStations > 0 ? 6 : 1, amc2Pct)}%` }}
              />
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {Object.keys(account.stationRatings ?? {}).length} station(s) self-rated on the 1–7 global scale · {srsDueCount} flashcards due ({srsTotalScheduled} scheduled).
            </p>
          </div>
        </article>
      </div>

      {/* Subject Mastery Heatmap */}
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              11-Subject Mastery Heatmap
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {enrichedAll.length.toLocaleString()} live MCQs across all 11 subjects — tap any card to drill in QBank.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('practice')}
            className="font-label text-label-sm text-light-secondary hover:underline"
          >
            Browse Subjects &amp; Mocks
          </button>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-gutter-sm">
          {subjectHeatmap.map((item) => {
            const tone =
              item.accuracy === null
                ? 'bg-light-surface-container-low border-light-outline-variant'
                : item.accuracy >= 75
                  ? 'bg-success-container/50 border-light-secondary/40'
                  : item.accuracy >= 55
                    ? 'bg-streak-container/45 border-streak/40'
                    : 'bg-light-error-container/50 border-light-error/40';
            return (
              <button
                key={item.subject}
                type="button"
                onClick={() => onOpenSpecialty(item.subject)}
                className={`text-left rounded border p-gutter-md flex flex-col gap-1 transition-opacity hover:opacity-90 ${tone}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                    {item.weightPct}% weight
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                    {item.accuracy === null ? '—' : `${item.accuracy}%`}
                  </span>
                </div>
                <span className="font-title text-title-sm text-light-on-surface">
                  {item.subject}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {item.attempted}/{item.liveCount} live attempted
                </span>
              </button>
            );
          })}
        </div>
      </article>

      {/* Confidence Calibration & Error Log + Weekly Personalised Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 items-stretch gap-gutter-md">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-light-on-surface">
            Confidence &amp; Error Log Summary
          </h2>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="rounded bg-streak-container/40 border border-light-outline-variant p-gutter-md flex flex-col gap-0.5">
              <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                {confidenceAnalytics.luckyGuesses}
              </span>
              <span className="font-label text-label-sm text-light-on-surface">Lucky Guesses</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Correct while marked “guessed”
              </span>
            </div>
            <div className="rounded bg-light-error-container/45 border border-light-outline-variant p-gutter-md flex flex-col gap-0.5">
              <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                {confidenceAnalytics.confidentWrongs}
              </span>
              <span className="font-label text-label-sm text-light-on-surface">Confident Wrongs</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Incorrect while marked “sure”
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-gutter-xs border-t border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Classified Error Breakdown ({totalErrorsLogged} tagged)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(ERROR_LABELS) as ErrorType[]).map((key) => (
                <div
                  key={key}
                  className="flex items-center justify-between px-3 py-1.5 rounded bg-light-surface-container-low font-body text-body-sm"
                >
                  <span className="text-light-on-surface-variant">{ERROR_LABELS[key]}</span>
                  <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                    {confidenceAnalytics.errorCounts[key]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-light-on-surface">
              Weekly Personalised Plan
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('details')}
              className="font-label text-label-sm text-light-secondary hover:underline whitespace-nowrap"
            >
              Exam Specs &amp; About
            </button>
          </div>
          <ul className="flex flex-col divide-y divide-light-outline-variant">
            {weeklyPlan.blocks.map((block) => (
              <li
                key={block.day}
                className="py-2 flex items-center justify-between gap-gutter-sm font-body text-body-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-mono-sm text-light-secondary w-9 shrink-0">
                    {block.day}
                  </span>
                  <span className="text-light-on-surface truncate">{block.task}</span>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">
                  {block.mins}m
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
            <button
              type="button"
              onClick={() => onNavigate('flashcards')}
              className="font-label text-label-sm text-light-secondary hover:underline"
            >
              Review {srsDueCount} due flashcards
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tutor')}
              className="font-label text-label-sm text-light-secondary hover:underline"
            >
              Ask AI Tutor to adjust plan
            </button>
          </div>
        </article>
      </div>

      {/* Weak Topics Section */}
      <article className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
        <h2 className="font-title text-title-md text-light-on-surface">
          Weak Topics (&lt;60%)
        </h2>
        {weakTopics.length === 0 ? (
          <p className="font-body text-body-md italic text-light-on-surface-variant">
            No weak topics flagged yet — complete your first Daily 20 or baseline diagnostic to calibrate topic mastery.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-light-outline-variant">
            {weakTopics.map((topic) => (
              <div
                key={topic.specialty}
                className="py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col">
                  <span className="font-label text-label-lg text-light-on-surface">
                    {topic.specialty}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    {topic.correct} / {topic.attempted} correct
                  </span>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <span className="px-2.5 py-1 rounded-full bg-light-error-container text-light-on-error-container font-mono text-mono-sm tabular-nums">
                    {topic.accuracy}%
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenSpecialty(topic.specialty)}
                    className="font-label text-label-md text-light-secondary hover:underline"
                  >
                    Practice
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* Master Upgrade Quick Launch Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm" aria-label="Quick study tools">
        <button
          type="button"
          onClick={() => onNavigate('practice')}
          className="text-left p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:border-streak transition-colors"
        >
          <p className="font-label text-[11px] text-on-streak-container bg-streak-container px-2 py-0.5 rounded w-fit">
            5,200 Qs
          </p>
          <p className="font-title text-title-sm text-light-on-surface mt-2">Past 2-Year Recalls</p>
          <p className="font-body text-[12px] text-light-on-surface-variant">High-yield repeat themes</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('amc2')}
          className="text-left p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary transition-colors"
        >
          <p className="font-label text-[11px] text-light-primary bg-light-secondary-container px-2 py-0.5 rounded w-fit">
            {totalStations} Stations
          </p>
          <p className="font-title text-title-sm text-light-on-surface mt-2">AMC 2 AI Exam Room</p>
          <p className="font-body text-[12px] text-light-on-surface-variant">Viva + Rubric + Video</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('vault')}
          className="text-left p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary transition-colors"
        >
          <p className="font-label text-[11px] text-light-primary bg-light-secondary-container px-2 py-0.5 rounded w-fit">
            {(account.mistakeNotes?.length ?? 0) + (account.customNotes?.length ?? 0)} Notes
          </p>
          <p className="font-title text-title-sm text-light-on-surface mt-2">Revision Vault</p>
          <p className="font-body text-[12px] text-light-on-surface-variant">Mistakes, SRS &amp; Videos</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('timetable')}
          className="text-left p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary transition-colors"
        >
          <p className="font-label text-[11px] text-light-primary bg-light-secondary-container px-2 py-0.5 rounded w-fit">
            Adaptive
          </p>
          <p className="font-title text-title-sm text-light-on-surface mt-2">Smart Timetable</p>
          <p className="font-body text-[12px] text-light-on-surface-variant">Day-by-day study plan</p>
        </button>
      </section>
    </section>
  );
}
