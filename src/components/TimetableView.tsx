import { useMemo, useState } from 'react';
import { AMC_BLUEPRINT_SPECS, AMC_SUBJECTS } from '../data/blueprint';
import { getLocalDateKey } from '../lib/storage';
import type {
  AccountProgress,
  AmcSubject,
  RouteId,
  StudyTimetable,
  TimetableConfig,
  TimetableDay,
  TimetableTask,
} from '../types';

interface TimetableViewProps {
  account: AccountProgress;
  onNavigate: (route: RouteId) => void;
  onSaveTimetable: (tt: StudyTimetable | null) => void;
}

function buildAdaptiveTimetable(config: TimetableConfig): StudyTimetable {
  const today = new Date();
  const targetMs = config.examDate ? Date.parse(config.examDate) : NaN;
  const rawDays = Number.isFinite(targetMs)
    ? Math.max(7, Math.min(84, Math.ceil((targetMs - today.getTime()) / 86400000)))
    : 28;
  const totalDays = Math.min(rawDays, 56);

  // Weight subjects higher when marked weak and lower when marked strong
  const weightedPool: AmcSubject[] = [];
  for (const spec of AMC_BLUEPRINT_SPECS) {
    let copies = Math.max(1, Math.round(spec.weightPct / 6));
    if (config.weakestSubjects.includes(spec.subject)) copies += 2;
    if (config.strongestSubjects.includes(spec.subject)) copies = Math.max(1, copies - 1);
    for (let c = 0; c < copies; c++) weightedPool.push(spec.subject);
  }

  const days: TimetableDay[] = [];
  for (let d = 0; d < totalDays; d++) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
    const dateKey = getLocalDateKey(dt);
    const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;
    const availMin = Math.round((isWeekend ? config.weekendHours : config.weekdayHours) * 60);
    const primarySubj = weightedPool[d % weightedPool.length];
    const secondarySubj = weightedPool[(d * 3 + 2) % weightedPool.length];

    const tasks: TimetableTask[] = [];
    const baseId = `tt-${d}-${dateKey}`;

    if (isWeekend && (d % 7 === 6 || d === totalDays - 1) && config.targetExam !== 'amc2') {
      tasks.push({
        id: `${baseId}-mock`,
        title: d === totalDays - 1 ? 'Final Taper Review & Light Recall' : 'Timed Proportional Full Mock (150 Qs)',
        detail: d === totalDays - 1
          ? 'Review Revision Vault pearls & sleep early.'
          : 'All 11 subjects + 6 official AMC CAT weighting buckets.',
        subject: primarySubj,
        category: 'mock',
        durationMinutes: Math.min(availMin, 210),
        completed: false,
        targetRoute: 'practice',
      });
    } else {
      const qShare = config.studyMode === 'qbank' ? 0.55 : config.studyMode === 'video' ? 0.3 : 0.42;
      const vShare = config.studyMode === 'video' ? 0.35 : config.studyMode === 'qbank' ? 0.12 : 0.2;

      if (config.targetExam !== 'amc2') {
        tasks.push({
          id: `${baseId}-qbank`,
          title: `${primarySubj} Targeted QBank Block`,
          detail: config.stage === 'beginner'
            ? 'Tutor mode with full guideline rationale & custom notes.'
            : 'Timed exam-style drill focusing on first-line Australian steps.',
          subject: primarySubj,
          category: 'qbank',
          durationMinutes: Math.max(25, Math.round(availMin * qShare)),
          completed: false,
          targetRoute: 'practice',
        });
        tasks.push({
          id: `${baseId}-recall`,
          title: `Past 2-Year High-Yield Recalls (${secondarySubj})`,
          detail: 'Switch QBank toggle to High-Yield Recalls and flag repeats.',
          subject: secondarySubj,
          category: 'recalls',
          durationMinutes: Math.max(20, Math.round(availMin * 0.2)),
          completed: false,
          targetRoute: 'practice',
        });
      }

      if (config.studyMode !== 'qbank' || config.stage === 'beginner') {
        tasks.push({
          id: `${baseId}-vid`,
          title: `AI Video Explainer & Core Handbooks`,
          detail: `Watch 4-chapter explainer & review Blue Book / Talley & O'Connor pearls.`,
          subject: primarySubj,
          category: 'video',
          durationMinutes: Math.max(15, Math.round(availMin * vShare)),
          completed: false,
          targetRoute: 'books',
        });
      }

      if (config.targetExam === 'amc2' || config.targetExam === 'both') {
        tasks.push({
          id: `${baseId}-osce`,
          title: `AMC 2 Live AI Station Practice (${primarySubj})`,
          detail: '2 min reading + 8 min consult + viva prompts + rubric debrief.',
          subject: primarySubj,
          category: 'osce',
          durationMinutes: Math.max(20, Math.round(availMin * (config.targetExam === 'amc2' ? 0.55 : 0.18))),
          completed: false,
          targetRoute: 'amc2',
        });
      }

      tasks.push({
        id: `${baseId}-srs`,
        title: 'Flashcards & Revision Vault Sweep',
        detail: 'Clear due SRS cards & review auto-generated Mistake Notes.',
        subject: secondarySubj,
        category: 'flashcards',
        durationMinutes: Math.max(15, Math.round(availMin * 0.12)),
        completed: false,
        targetRoute: 'vault',
      });
    }

    const totalMinutes = tasks.reduce((sum, t) => sum + t.durationMinutes, 0);
    days.push({
      dateKey,
      dayNumber: d + 1,
      label: dt.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }),
      isWeekend,
      totalMinutes,
      tasks,
    });
  }

  const now = new Date().toISOString();
  return { config, createdAt: now, updatedAt: now, days };
}

export function TimetableView({ account, onNavigate, onSaveTimetable }: TimetableViewProps) {
  const existing = account.timetable ?? null;
  const defaultDate = useMemo(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 28);
    return getLocalDateKey(dt);
  }, []);

  const [editing, setEditing] = useState(!existing);
  const [targetExam, setTargetExam] = useState<TimetableConfig['targetExam']>(existing?.config.targetExam ?? 'both');
  const [examDate, setExamDate] = useState(existing?.config.examDate || defaultDate);
  const [weekdayHours, setWeekdayHours] = useState(existing?.config.weekdayHours ?? 3);
  const [weekendHours, setWeekendHours] = useState(existing?.config.weekendHours ?? 6);
  const [stage, setStage] = useState<TimetableConfig['stage']>(existing?.config.stage ?? 'intermediate');
  const [studyMode, setStudyMode] = useState<TimetableConfig['studyMode']>(existing?.config.studyMode ?? 'balanced');
  const [weakest, setWeakest] = useState<AmcSubject[]>(existing?.config.weakestSubjects ?? ['Obstetrics & Gynaecology', 'Paediatrics']);
  const [strongest, setStrongest] = useState<AmcSubject[]>(existing?.config.strongestSubjects ?? ['Medicine']);
  const [weekIdx, setWeekIdx] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const toggleWeak = (subj: AmcSubject) => {
    setWeakest((prev) => (prev.includes(subj) ? prev.filter((s) => s !== subj) : [...prev, subj].slice(0, 4)));
    setStrongest((prev) => prev.filter((s) => s !== subj));
  };

  const toggleStrong = (subj: AmcSubject) => {
    setStrongest((prev) => (prev.includes(subj) ? prev.filter((s) => s !== subj) : [...prev, subj].slice(0, 3)));
    setWeakest((prev) => prev.filter((s) => s !== subj));
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const tt = buildAdaptiveTimetable({
      targetExam,
      examDate,
      weekdayHours,
      weekendHours,
      stage,
      weakestSubjects: weakest,
      strongestSubjects: strongest,
      studyMode,
    });
    onSaveTimetable(tt);
    setEditing(false);
    setWeekIdx(0);
    setNotice(`Generated ${tt.days.length}-day adaptive AMC study schedule.`);
  };

  const handleToggleTask = (dateKey: string, taskId: string) => {
    if (!existing) return;
    const nextDays = existing.days.map((day) => {
      if (day.dateKey !== dateKey) return day;
      return {
        ...day,
        tasks: day.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
      };
    });
    onSaveTimetable({ ...existing, days: nextDays, updatedAt: new Date().toISOString() });
  };

  const handleAutoRescheduleMissed = () => {
    if (!existing) return;
    const todayKey = getLocalDateKey();
    const missedTasks: TimetableTask[] = [];
    const cleanedDays = existing.days.map((day) => {
      if (day.dateKey < todayKey) {
        const unfinished = day.tasks.filter((t) => !t.completed);
        if (unfinished.length > 0) {
          missedTasks.push(...unfinished);
          return { ...day, missed: true, tasks: day.tasks.filter((t) => t.completed) };
        }
      }
      return day;
    });

    const todayIdx = cleanedDays.findIndex((d) => d.dateKey >= todayKey);
    if (missedTasks.length === 0) {
      // Shift one upcoming unfinished task lightly forward to demonstrate clean rescheduling
      setNotice('All caught up! Zero missed tasks before today.');
      return;
    }

    const startIdx = todayIdx >= 0 ? todayIdx : 0;
    missedTasks.forEach((task, i) => {
      const targetDayIdx = Math.min(cleanedDays.length - 1, startIdx + i);
      cleanedDays[targetDayIdx] = {
        ...cleanedDays[targetDayIdx],
        tasks: [
          ...cleanedDays[targetDayIdx].tasks,
          { ...task, id: `${task.id}-re-${Date.now()}`, title: `[Rescheduled] ${task.title}` },
        ],
      };
      cleanedDays[targetDayIdx].totalMinutes = cleanedDays[targetDayIdx].tasks.reduce(
        (s, x) => s + x.durationMinutes,
        0
      );
    });

    onSaveTimetable({ ...existing, days: cleanedDays, updatedAt: new Date().toISOString() });
    setNotice(`Auto-rescheduled ${missedTasks.length} missed task(s) across your upcoming study days.`);
  };

  const totalTasks = existing ? existing.days.reduce((s, d) => s + d.tasks.length, 0) : 0;
  const doneTasks = existing
    ? existing.days.reduce((s, d) => s + d.tasks.filter((t) => t.completed).length, 0)
    : 0;
  const weeksCount = existing ? Math.ceil(existing.days.length / 7) : 0;
  const visibleDays = existing ? existing.days.slice(weekIdx * 7, weekIdx * 7 + 7) : [];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Smart Personalized Timetable
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Adaptive day-by-day &amp; week-by-week plan weighted to the AMC blueprint, your weak subjects, recalls, and OSCE practice.
          </p>
        </div>
        {existing && !editing && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAutoRescheduleMissed}
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm hover:border-light-primary"
            >
              Auto-Reschedule Missed
            </button>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="px-3.5 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              Reconfigure Plan
            </button>
          </div>
        )}
      </header>

      {notice && (
        <div className="px-4 py-2.5 rounded border border-light-primary/40 bg-light-secondary-container/40 font-body text-body-sm text-light-on-surface">
          {notice}
        </div>
      )}

      {editing ? (
        <form
          onSubmit={handleGenerate}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">Target Exam</span>
              <select
                value={targetExam}
                onChange={(e) => setTargetExam(e.target.value as TimetableConfig['targetExam'])}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low font-body text-body-sm"
              >
                <option value="both">Both AMC Part 1 (MCQ) &amp; Part 2 (Clinical)</option>
                <option value="amc1">AMC CAT MCQ (Part 1) Only</option>
                <option value="amc2">AMC Clinical OSCE (Part 2) Only</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">Exact Exam Date</span>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                required
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low font-body text-body-sm"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">
                Weekday Study Hours ({weekdayHours}h/day)
              </span>
              <input
                type="range"
                min={1}
                max={8}
                step={0.5}
                value={weekdayHours}
                onChange={(e) => setWeekdayHours(Number(e.target.value))}
                className="accent-light-primary"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">
                Weekend Study Hours ({weekendHours}h/day)
              </span>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={weekendHours}
                onChange={(e) => setWeekendHours(Number(e.target.value))}
                className="accent-light-primary"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">Current Prep Stage</span>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as TimetableConfig['stage'])}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low font-body text-body-sm"
              >
                <option value="beginner">Beginner / First Read</option>
                <option value="intermediate">Intermediate / Active QBank</option>
                <option value="revision">Final Revision / Timed Mocks</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">Preferred Study Mode</span>
              <select
                value={studyMode}
                onChange={(e) => setStudyMode(e.target.value as TimetableConfig['studyMode'])}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low font-body text-body-sm"
              >
                <option value="balanced">Balanced (QBank + Video + Recalls + OSCE)</option>
                <option value="qbank">QBank-Heavy (Timed Drills First)</option>
                <option value="video">Video-Heavy (Explainers + Handbooks)</option>
              </select>
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-on-surface">
              Select Weakest Subjects (gets extra priority blocks, max 4)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {AMC_SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => toggleWeak(subj)}
                  className={`px-2.5 py-1 rounded-full font-label text-label-sm border transition-colors ${
                    weakest.includes(subj)
                      ? 'bg-light-error-container border-light-error text-light-error'
                      : 'border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-on-surface">
              Select Strongest Subjects (lighter maintenance rotation, max 3)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {AMC_SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => toggleStrong(subj)}
                  className={`px-2.5 py-1 rounded-full font-label text-label-sm border transition-colors ${
                    strongest.includes(subj)
                      ? 'bg-light-secondary-container border-light-primary text-light-primary'
                      : 'border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            {existing && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              Generate Adaptive Timetable
            </button>
          </div>
        </form>
      ) : (
        existing && (
          <div className="flex flex-col gap-gutter-md">
            {/* Overall Progress Bar */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-title text-title-sm text-light-on-surface">
                  Target: {existing.config.targetExam.toUpperCase()} · Exam {existing.config.examDate}
                </p>
                <p className="font-mono text-mono-sm text-light-primary tabular-nums">
                  {doneTasks} / {totalTasks} tasks complete ({totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0}%)
                </p>
              </div>
              <div className="h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                <div
                  className="h-full bg-light-primary transition-all"
                  style={{ width: `${totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0}%` }}
                />
              </div>
            </div>

            {/* Week Selector */}
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: weeksCount }, (_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setWeekIdx(idx)}
                  className={`px-3 py-1.5 rounded font-label text-label-sm border ${
                    weekIdx === idx
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant'
                  }`}
                >
                  Week {idx + 1}
                </button>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
              {visibleDays.map((day) => {
                const isToday = day.dateKey === getLocalDateKey();
                return (
                  <article
                    key={day.dateKey}
                    className={`bg-light-surface-container-lowest border rounded-md p-gutter-md flex flex-col gap-3 ${
                      isToday ? 'border-light-primary ring-1 ring-light-primary/30' : 'border-light-outline-variant'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-title text-title-sm text-light-on-surface">
                          Day {day.dayNumber} · {day.label} {isToday ? '(Today)' : ''}
                        </p>
                        <p className="font-label text-[11px] text-light-on-surface-variant">
                          {day.isWeekend ? 'Weekend Deep Block' : 'Weekday Focus'} · {(day.totalMinutes / 60).toFixed(1)}h planned
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      {day.tasks.map((task) => (
                        <div
                          key={task.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded border border-light-outline-variant ${
                            task.completed ? 'opacity-65 bg-light-surface-container-low' : 'bg-light-surface-container-lowest'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => handleToggleTask(day.dateKey, task.id)}
                            aria-label={`Mark ${task.title} complete`}
                            className="mt-1 accent-light-primary"
                          />
                          <div className="flex-1 min-w-0">
                            <p className={`font-label text-label-sm ${task.completed ? 'line-through text-light-on-surface-variant' : 'text-light-on-surface'}`}>
                              {task.title}
                            </p>
                            <p className="font-body text-[12px] text-light-on-surface-variant">
                              {task.durationMinutes} min · {task.detail}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate(task.targetRoute)}
                            className="px-2 py-1 rounded border border-light-outline-variant font-label text-[11px] text-light-primary shrink-0"
                          >
                            Go
                          </button>
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )
      )}
    </div>
  );
}
