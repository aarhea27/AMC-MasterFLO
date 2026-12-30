import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { OSCE_STATIONS } from '../data/osceStations';
import type { OsceStation } from '../types';

interface OsceCircuitPanelProps {
  onRateStation?: (
    stationId: string,
    rating: { globalScore: number; checkedCount: number; totalCount: number }
  ) => void;
  onCompleteStation: (stationId: string) => void;
}

type CircuitMode = 'full20' | 'mini4';
type SlotKind = 'assessed' | 'rest';

interface CircuitSlot {
  slotNumber: number;
  kind: SlotKind;
  station?: OsceStation;
  isPilot?: boolean;
}

interface SlotScore {
  globalScore: number; // 1-7
  checkedSteps: number;
  totalSteps: number;
}

function playBeep(freq = 660, durationMs = 220) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    window.setTimeout(() => {
      osc.stop();
      void ctx.close();
    }, durationMs);
  } catch {
    // Web Audio optional
  }
}

function formatClock(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function buildCircuit(mode: CircuitMode): CircuitSlot[] {
  const pool = [...OSCE_STATIONS].sort(() => Math.random() - 0.5);
  if (mode === 'mini4') {
    return pool.slice(0, 4).map((station, i) => ({
      slotNumber: i + 1,
      kind: 'assessed' as const,
      station,
      isPilot: false,
    }));
  }

  // Official AMC Part 2 layout: 20 stations = 16 assessed (14 scored + 2 hidden pilot) + 4 rest stations
  const assessedStations = pool.slice(0, 16);
  const pilotIdxA = Math.floor(Math.random() * 8) + 1;
  const pilotIdxB = Math.floor(Math.random() * 7) + 9;
  const restPositions = new Set([5, 10, 15, 20]);

  const slots: CircuitSlot[] = [];
  let assessedCursor = 0;
  for (let pos = 1; pos <= 20; pos++) {
    if (restPositions.has(pos)) {
      slots.push({ slotNumber: pos, kind: 'rest' });
    } else {
      slots.push({
        slotNumber: pos,
        kind: 'assessed',
        station: assessedStations[assessedCursor],
        isPilot: assessedCursor === pilotIdxA || assessedCursor === pilotIdxB,
      });
      assessedCursor += 1;
    }
  }
  return slots;
}

export function OsceCircuitPanel({ onRateStation, onCompleteStation }: OsceCircuitPanelProps) {
  const [circuitMode, setCircuitMode] = useState<CircuitMode>('full20');
  const [slots, setSlots] = useState<CircuitSlot[] | null>(null);
  const [slotIdx, setSlotIdx] = useState(0);
  const [phase, setPhase] = useState<'reading' | 'station' | 'scoring' | 'rest'>('reading');
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [running, setRunning] = useState(true);
  const [chimeOn, setChimeOn] = useState(true);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [draftScore, setDraftScore] = useState<number>(4);
  const [scores, setScores] = useState<Record<number, SlotScore>>({});
  const [finished, setFinished] = useState(false);

  const chimeRef = useRef(chimeOn);
  chimeRef.current = chimeOn;

  const currentSlot = slots?.[slotIdx] ?? null;

  const startCircuit = useCallback((mode: CircuitMode) => {
    const generated = buildCircuit(mode);
    setCircuitMode(mode);
    setSlots(generated);
    setSlotIdx(0);
    setScores({});
    setCheckedMap({});
    setDraftScore(4);
    setFinished(false);
    setPhase(generated[0]?.kind === 'rest' ? 'rest' : 'reading');
    setSecondsLeft(generated[0]?.kind === 'rest' ? 120 : 120);
    setRunning(true);
  }, []);

  useEffect(() => {
    if (!slots || finished || !running || phase === 'scoring') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (chimeRef.current) playBeep(phase === 'reading' ? 880 : 520, 260);
          if (phase === 'reading') {
            setPhase('station');
            return 480; // 8:00 consultation
          }
          if (phase === 'station') {
            setPhase('scoring');
            setRunning(false);
            return 0;
          }
          if (phase === 'rest') {
            setRunning(false);
            return 0;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finished, phase, running, slots]);

  const activeSteps = useMemo(() => {
    const st = currentSlot?.station;
    if (!st) return [];
    if (st.rubricChecklist?.length) return st.rubricChecklist;
    return [
      'Hand hygiene, polite introduction & consent confirmed',
      ...st.tasks,
      'Plain Australian language explanation & red-flag safety netting',
    ];
  }, [currentSlot]);

  const advanceToNextSlot = () => {
    if (!slots) return;
    const next = slotIdx + 1;
    if (next >= slots.length) {
      setFinished(true);
      setRunning(false);
      return;
    }
    const nextSlot = slots[next];
    setSlotIdx(next);
    setDraftScore(4);
    if (nextSlot.kind === 'rest') {
      setPhase('rest');
      setSecondsLeft(120); // quick 2-min rest break (official is 10 min; skippable anytime)
      setRunning(true);
    } else {
      setPhase('reading');
      setSecondsLeft(120); // 2-min reading time
      setRunning(true);
    }
  };

  const handleSaveStationAndNext = () => {
    if (!currentSlot?.station) {
      advanceToNextSlot();
      return;
    }
    const checkedCount = activeSteps.filter((_, i) => checkedMap[`${currentSlot.slotNumber}-${i}`]).length;
    setScores((prev) => ({
      ...prev,
      [currentSlot.slotNumber]: {
        globalScore: draftScore,
        checkedSteps: checkedCount,
        totalSteps: activeSteps.length,
      },
    }));
    onRateStation?.(currentSlot.station.id, {
      globalScore: draftScore,
      checkedCount,
      totalCount: activeSteps.length,
    });
    onCompleteStation(currentSlot.station.id);
    advanceToNextSlot();
  };

  // Setup View
  if (!slots) {
    return (
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-md">
        <div>
          <span className="font-mono text-[11px] text-light-primary uppercase tracking-wider">
            AMC Part 2 Clinical Exam Simulator
          </span>
          <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
            Timed OSCE Circuit Mode
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose mt-1">
            Practise uninterrupted door-prompt reading (<strong>2:00</strong>) followed by timed clinical execution (<strong>8:00</strong>) and <strong>7-point Global Rating</strong> marking sheets. In the official 20-station circuit, <strong>2 pilot stations are hidden</strong> until the final report card.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div className="p-gutter-md rounded-lg border border-light-primary/40 bg-light-surface-container-low flex flex-col gap-2">
            <h3 className="font-title text-title-md text-light-primary">Full Official 20-Station Circuit</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              14 scored + 2 hidden pilot + 4 rest stations. Pass mark: <strong>≥ 9 / 14</strong> scored stations with Global Rating ≥ 4/7.
            </p>
            <button
              type="button"
              onClick={() => startCircuit('full20')}
              className="mt-2 w-fit px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
            >
              Launch 20-Station Circuit
            </button>
          </div>

          <div className="p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
            <h3 className="font-title text-title-md text-light-on-surface">Quick 4-Station Sprint</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              4 back-to-back assessed stations (no pilots/rests, ~40 mins) for evening timed practice.
            </p>
            <button
              type="button"
              onClick={() => startCircuit('mini4')}
              className="mt-2 w-fit px-4 py-2 rounded border border-light-primary text-light-primary font-label text-label-md hover:bg-light-secondary-container/50"
            >
              Launch 4-Station Sprint
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Final Circuit Report Card
  if (finished) {
    const assessed = slots.filter((s) => s.kind === 'assessed');
    const scoredSlots = assessed.filter((s) => !s.isPilot);
    const passedScored = scoredSlots.filter((s) => (scores[s.slotNumber]?.globalScore ?? 0) >= 4).length;
    const passThreshold = circuitMode === 'full20' ? 9 : 3;
    const overallPass = passedScored >= passThreshold;

    return (
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-light-primary">
              Circuit Complete · Official Pilot Reveal
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface mt-1">
              {overallPass ? 'PASS — Exam Standard Met' : 'BELOW PASS — Keep Practising'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Scored stations passed (Global Rating ≥ 4/7): <strong>{passedScored} / {scoredSlots.length}</strong> (Pass threshold: {passThreshold}/{scoredSlots.length}).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSlots(null)}
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
          >
            New Circuit
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-light-outline-variant font-label text-light-on-surface-variant">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Station</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Global Rating</th>
                <th className="py-2">Checklist</th>
              </tr>
            </thead>
            <tbody>
              {assessed.map((s) => {
                const sc = scores[s.slotNumber];
                const g = sc?.globalScore ?? 0;
                return (
                  <tr key={s.slotNumber} className="border-b border-light-outline-variant/60">
                    <td className="py-2 pr-3 font-mono">{s.slotNumber}</td>
                    <td className="py-2 pr-3 font-semibold text-light-on-surface">
                      {s.station?.title}
                    </td>
                    <td className="py-2 pr-3">
                      {s.isPilot ? (
                        <span className="font-mono text-[11px] text-light-on-surface-variant">
                          PILOT (unscored)
                        </span>
                      ) : g >= 4 ? (
                        <span className="font-mono text-[11px] text-light-primary font-semibold">
                          PASS
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] text-light-error font-semibold">
                          FAIL
                        </span>
                      )}
                    </td>
                    <td className="py-2 pr-3 font-mono">{sc ? `${g}/7` : '—'}</td>
                    <td className="py-2 font-mono">{sc ? `${sc.checkedSteps}/${sc.totalSteps}` : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  // Active Rest Station
  if (currentSlot?.kind === 'rest' || phase === 'rest') {
    return (
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col items-center text-center gap-4">
        <span className="font-mono text-mono-sm text-light-primary">
          Station {currentSlot?.slotNumber} / {slots.length} · REST STATION
        </span>
        <h2 className="font-headline text-headline-md text-light-on-surface">
          Take a Breath &amp; Reset
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
          Reset your mind before the next door prompt. Hydrate, shake off the previous station, and move on whenever ready.
        </p>
        <p className="font-mono text-display-sm text-light-primary tabular-nums">{formatClock(secondsLeft)}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-sm"
          >
            {running ? 'Pause Rest' : 'Resume Rest'}
          </button>
          <button
            type="button"
            onClick={advanceToNextSlot}
            className="px-5 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
          >
            Skip to Next Station →
          </button>
        </div>
      </section>
    );
  }

  const st = currentSlot?.station;

  return (
    <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
      {/* Top Circuit Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant pb-3">
        <div className="flex flex-col">
          <span className="font-mono text-[11px] uppercase tracking-wider text-light-primary">
            Station {currentSlot?.slotNumber} of {slots.length} · {st?.discipline ?? 'Clinical'} ·{' '}
            {phase === 'reading' ? '2:00 Door Reading' : phase === 'station' ? '8:00 Consultation' : 'Self-Score Sheet'}
          </span>
          <h2 className="font-headline text-headline-sm text-light-on-surface mt-0.5">
            {st?.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {phase !== 'scoring' && (
            <span
              className={`px-3 py-1.5 rounded border font-mono text-mono-md tabular-nums ${
                secondsLeft <= 30
                  ? 'bg-light-error-container border-light-error text-light-on-error-container'
                  : 'bg-light-surface-container-low border-light-outline-variant text-light-primary'
              }`}
            >
              {formatClock(secondsLeft)}
            </span>
          )}
          <button
            type="button"
            onClick={() => setChimeOn((c) => !c)}
            className="px-2.5 py-1.5 rounded border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant"
          >
            {chimeOn ? 'Bell On' : 'Bell Off'}
          </button>
          <button
            type="button"
            onClick={() => setSlots(null)}
            className="px-2.5 py-1.5 rounded border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant"
          >
            Exit
          </button>
        </div>
      </div>

      {/* Door Stem / Candidate Instructions */}
      <div className="p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
        <p className="font-label text-label-sm text-light-primary uppercase tracking-wide">
          Door Prompt &amp; Candidate Brief
        </p>
        <p className="font-body text-body-md text-light-on-surface">{st?.brief}</p>
        {st?.vitals && (
          <p className="font-mono text-[12px] text-light-on-surface-variant">Vitals: {st.vitals}</p>
        )}
        <ul className="list-disc pl-5 flex flex-col gap-1 font-body text-body-sm text-light-on-surface mt-1">
          {st?.tasks.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>

      {phase === 'reading' && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-sm"
          >
            {running ? 'Pause Reading Timer' : 'Resume Timer'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (chimeOn) playBeep(880, 200);
              setPhase('station');
              setSecondsLeft(480);
              setRunning(true);
            }}
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
          >
            Enter Room Now (Start 8:00 Timer) →
          </button>
        </div>
      )}

      {phase === 'station' && (
        <div className="flex flex-col gap-3">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Deliver your full consultation aloud (role-play with a study partner or solo out loud!). Verbalise hand hygiene, consent, examination steps, Australian explanation, and red-flag safety netting.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-sm"
            >
              {running ? 'Pause 8:00 Timer' : 'Resume Timer'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPhase('scoring');
                setRunning(false);
              }}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              Finish Station &amp; Score Sheet →
            </button>
          </div>
        </div>
      )}

      {phase === 'scoring' && (
        <div className="flex flex-col gap-4 pt-1">
          <div>
            <p className="font-title text-title-sm text-light-primary mb-2">
              Examiner Key Steps Checklist
            </p>
            <div className="flex flex-col gap-1.5">
              {activeSteps.map((step, i) => {
                const key = `${currentSlot?.slotNumber}-${i}`;
                return (
                  <label key={key} className="flex items-start gap-2.5 p-2 rounded border border-light-outline-variant bg-light-surface-container-low cursor-pointer font-body text-body-sm text-light-on-surface">
                    <input
                      type="checkbox"
                      checked={Boolean(checkedMap[key])}
                      onChange={(e) => setCheckedMap((prev) => ({ ...prev, [key]: e.target.checked }))}
                      className="mt-0.5 accent-light-primary"
                    />
                    <span>{step}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-2">
            <p className="font-title text-title-sm text-light-on-surface">
              7-Point Global Rating (Pass ≥ 4 / 7)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setDraftScore(score)}
                  className={`w-10 h-10 rounded border font-mono text-mono-md font-semibold ${
                    draftScore === score
                      ? score >= 4
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-error text-light-on-error border-light-error'
                      : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface'
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              Model note: {st?.markingGuideBody}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveStationAndNext}
            className="w-fit px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md"
          >
            {slotIdx + 1 >= slots.length ? 'Submit Circuit & Reveal Pilots →' : 'Save Score & Next Station →'}
          </button>
        </div>
      )}
    </section>
  );
}
