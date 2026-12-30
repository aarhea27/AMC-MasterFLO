import { useMemo, useState } from 'react';
import type { EnrichedMcqQuestion, OptionLetter } from '../types';

interface CatAdaptivePanelProps {
  questions: EnrichedMcqQuestion[];
  onAnswerQuestion: (
    questionId: string,
    trackId: string,
    specialty: string,
    selected: OptionLetter,
    correct: boolean
  ) => void;
  onExit: () => void;
}

interface CatHistoryItem {
  q: EnrichedMcqQuestion;
  b: number;
  selected: OptionLetter;
  correct: boolean;
  isPilot: boolean;
  thetaAfter: number;
}

function difficultyToB(diff: EnrichedMcqQuestion['difficulty']): number {
  if (diff === 'Foundation') return -1.1;
  if (diff === 'Advanced') return 1.1;
  return 0.0;
}

// 1PL Rasch EAP-style step update with bounded Fisher step
function updateTheta(theta: number, b: number, correct: boolean, stepNumber: number): number {
  const p = 1 / (1 + Math.exp(-(theta - b)));
  const info = Math.max(0.08, p * (1 - p));
  const learningRate = Math.max(0.32, Math.min(0.85, 1.35 / Math.sqrt(stepNumber + 1)));
  const delta = learningRate * (correct ? 1 - p : -p) / Math.max(0.35, info * 2.5);
  return Math.max(-3, Math.min(3, theta + delta));
}

function thetaToScaledScore(theta: number): number {
  // Pass cutpoint theta = 0.0 maps to AMC 250 / 500
  const scaled = Math.round(250 + theta * 82);
  return Math.max(0, Math.min(500, scaled));
}

function pickNextAdaptiveQuestion(
  pool: EnrichedMcqQuestion[],
  usedIds: Set<string>,
  targetTheta: number,
  recentSpecs: Set<string>
): EnrichedMcqQuestion | null {
  let best: EnrichedMcqQuestion | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  const sampleCap = Math.min(pool.length, 400);
  const stride = Math.max(1, Math.floor(pool.length / sampleCap));

  for (let i = 0; i < pool.length; i += stride) {
    const q = pool[i];
    if (usedIds.has(q.id)) continue;
    const b = difficultyToB(q.difficulty);
    const diffPenalty = Math.abs(b - targetTheta);
    const repeatSpecPenalty = recentSpecs.has(q.specialty) ? 0.45 : 0;
    const jitter = Math.random() * 0.15;
    const score = diffPenalty + repeatSpecPenalty + jitter;
    if (score < bestScore) {
      bestScore = score;
      best = q;
    }
  }
  return best;
}

export function CatAdaptivePanel({ questions, onAnswerQuestion, onExit }: CatAdaptivePanelProps) {
  const [blockLen, setBlockLen] = useState<20 | 40 | 150>(20);
  const [started, setStarted] = useState(false);
  const [theta, setTheta] = useState(0);
  const [history, setHistory] = useState<CatHistoryItem[]>([]);
  const [currentQ, setCurrentQ] = useState<EnrichedMcqQuestion | null>(null);
  const [picked, setPicked] = useState<OptionLetter | null>(null);
  const [pilotSet, setPilotSet] = useState<Set<number>>(new Set());
  const [finished, setFinished] = useState(false);

  const scoredCountTarget = blockLen === 150 ? 120 : blockLen;
  const pilotCountTarget = blockLen === 150 ? 30 : 0;

  const seEstimate = useMemo(() => {
    const scoredAnswered = history.filter((h) => !h.isPilot).length;
    if (scoredAnswered === 0) return 1.2;
    return Number(Math.max(0.18, 1.15 / Math.sqrt(scoredAnswered + 1)).toFixed(2));
  }, [history]);

  const startSession = (len: 20 | 40 | 150) => {
    setBlockLen(len);
    const pilots = new Set<number>();
    if (len === 150) {
      while (pilots.size < 30) {
        pilots.add(Math.floor(Math.random() * 150));
      }
    }
    setPilotSet(pilots);
    setTheta(0);
    setHistory([]);
    setPicked(null);
    setFinished(false);
    const first = pickNextAdaptiveQuestion(questions, new Set(), 0, new Set());
    setCurrentQ(first);
    setStarted(true);
  };

  const handleSubmitAndNext = () => {
    if (!currentQ || !picked) return;
    const itemIdx = history.length;
    const isPilot = pilotSet.has(itemIdx);
    const b = difficultyToB(currentQ.difficulty);
    const correct = picked === currentQ.correctOption;

    onAnswerQuestion(currentQ.id, currentQ.trackId, currentQ.specialty, picked, correct);

    const nextTheta = isPilot
      ? theta
      : updateTheta(theta, b, correct, history.filter((h) => !h.isPilot).length + 1);

    const nextHistory = [
      ...history,
      { q: currentQ, b, selected: picked, correct, isPilot, thetaAfter: nextTheta },
    ];
    setHistory(nextHistory);
    setTheta(nextTheta);
    setPicked(null);

    if (nextHistory.length >= blockLen) {
      setFinished(true);
      setCurrentQ(null);
      return;
    }

    const usedIds = new Set(nextHistory.map((h) => h.q.id));
    const recentSpecs = new Set(nextHistory.slice(-3).map((h) => h.q.specialty));
    const nextQ = pickNextAdaptiveQuestion(questions, usedIds, nextTheta, recentSpecs);
    if (!nextQ) {
      setFinished(true);
      setCurrentQ(null);
      return;
    }
    setCurrentQ(nextQ);
  };

  if (!started) {
    return (
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-light-primary">
              IRT / Rasch Adaptive Engine
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
              True Computer-Adaptive (CAT) Mode
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose mt-1">
              Unlike linear mock exams, this engine dynamically estimates your ability (<strong>θ</strong>) after every answer and serves the next item closest to your current level, mapping to the AMC <strong>0–500 scaled score (Pass = 250)</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded border border-light-outline-variant font-label text-label-sm"
          >
            Back to QBank
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm">
          {(
            [
              { len: 20 as const, title: '20-Item Quick CAT', desc: 'Fast adaptive readiness check (~28 mins).' },
              { len: 40 as const, title: '40-Item Standard CAT', desc: 'Tighter standard error across specialties.' },
              { len: 150 as const, title: 'Full 150-Item AMC CAT', desc: '120 scored + 30 invisible pilot items (authentic blueprint).' },
            ]
          ).map((opt) => (
            <button
              key={opt.len}
              type="button"
              onClick={() => startSession(opt.len)}
              className="text-left p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary transition-colors flex flex-col gap-1"
            >
              <p className="font-title text-title-sm text-light-primary">{opt.title}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">{opt.desc}</p>
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (finished) {
    const scored = history.filter((h) => !h.isPilot);
    const pilots = history.filter((h) => h.isPilot);
    const correctScored = scored.filter((h) => h.correct).length;
    const scaled = thetaToScaledScore(theta);
    const pass = scaled >= 250;

    return (
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-light-primary">
              CAT Diagnostic Complete
            </span>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">
              {scaled} / 500 — {pass ? 'Projected PASS (≥ 250)' : 'Below Pass Threshold (< 250)'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Ability θ = <strong>{theta.toFixed(2)}</strong> (± SE {seEstimate}) · Scored items correct: <strong>{correctScored} / {scored.length}</strong>
              {pilots.length > 0 ? ` · ${pilots.length} hidden pilot items revealed (excluded from score)` : ''}.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => startSession(blockLen)}
              className="px-4 py-2 rounded border border-light-primary text-light-primary font-label text-label-md"
            >
              Run Again
            </button>
            <button
              type="button"
              onClick={onExit}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              Return to QBank
            </button>
          </div>
        </div>

        {/* Simple SVG Theta Trajectory */}
        <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low">
          <p className="font-label text-label-sm text-light-primary mb-2">
            Ability Trajectory (θ) — Dashed Line = AMC 250 Pass Mark (θ = 0.0)
          </p>
          <svg viewBox="0 0 600 120" className="w-full h-28" role="img" aria-label="IRT ability trajectory chart">
            <line x1="0" y1="60" x2="600" y2="60" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="5 5" />
            <polyline
              fill="none"
              stroke="currentColor"
              className="text-light-primary"
              strokeWidth="2.5"
              points={history
                .map((h, i) => {
                  const x = history.length > 1 ? (i / (history.length - 1)) * 590 + 5 : 300;
                  const y = 60 - (h.thetaAfter / 3) * 52;
                  return `${x},${y}`;
                })
                .join(' ')}
            />
          </svg>
        </div>

        <p className="font-body text-[12px] text-light-on-surface-variant italic">
          Cohort percentile tracking activates automatically once sufficient verified multi-candidate submissions accrue — no synthetic peer percentages are displayed.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[12px] text-light-on-surface-variant">
          <span className="text-light-primary font-semibold">
            Item {history.length + 1} / {blockLen}
          </span>
          <span>θ = {theta.toFixed(2)}</span>
          <span>SE ≈ {seEstimate}</span>
          <span>Est. {thetaToScaledScore(theta)}/500</span>
          {pilotCountTarget > 0 && (
            <span className="italic">({scoredCountTarget} scored + {pilotCountTarget} hidden pilot)</span>
          )}
        </div>
        <button
          type="button"
          onClick={onExit}
          className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm"
        >
          Exit CAT
        </button>
      </div>

      {currentQ && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-[12px] font-mono text-light-on-surface-variant">
            <span className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant">
              {currentQ.specialty}
            </span>
            <span className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant">
              {currentQ.difficulty} (b={difficultyToB(currentQ.difficulty).toFixed(1)})
            </span>
          </div>

          <p className="font-body text-body-lg text-light-on-surface text-pretty max-w-prose">
            {currentQ.stem}
          </p>

          {currentQ.image && (
            <img
              src={currentQ.image}
              alt={currentQ.imageAlt ?? 'Clinical investigation exhibit'}
              className="max-h-72 w-auto rounded border border-light-outline-variant bg-black/5"
            />
          )}

          <p className="font-title text-title-md text-light-primary text-pretty max-w-prose">
            {currentQ.leadIn}
          </p>

          <div className="flex flex-col gap-2">
            {currentQ.options.map((opt) => (
              <button
                key={opt.letter}
                type="button"
                onClick={() => setPicked(opt.letter)}
                className={`text-left flex items-start gap-3 p-3.5 rounded border transition-colors ${
                  picked === opt.letter
                    ? 'border-light-primary bg-light-secondary-container/45'
                    : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low'
                }`}
              >
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-light-surface-container-low shrink-0">
                  {opt.letter}
                </span>
                <span className="font-body text-body-md text-light-on-surface">{opt.text}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
            <span className="font-body text-[12px] text-light-on-surface-variant">
              Forward-only CAT navigation (difficulty adapts immediately after submission)
            </span>
            <button
              type="button"
              disabled={!picked}
              onClick={handleSubmitAndNext}
              className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-40"
            >
              {history.length + 1 >= blockLen ? 'Finish & Score CAT →' : 'Lock Answer & Next →'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
