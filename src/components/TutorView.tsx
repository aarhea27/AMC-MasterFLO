import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { checkAiHealth, postAiJson } from '../lib/aiClient';
import { getAmc1ScoreMeta } from '../lib/storage';
import type { AccountProgress, RouteId, TutorMessage } from '../types';

interface TutorViewProps {
  account: AccountProgress;
  onNavigate: (route: RouteId) => void;
  onSaveTutorHistory: (messages: TutorMessage[]) => void;
}

const STARTER_PROMPTS = [
  'Build me a 7-day AMC 1 study plan using my weak topics and hours per week.',
  'Quiz me Socratically on acute chest pain triage per Australian guidelines.',
  'Walk me through a 5-question Murtagh differential for a patient with persistent fatigue.',
  'When is a PBS Authority Required prescription needed for DOACs in Australia?',
];

export function TutorView({ account, onNavigate, onSaveTutorHistory }: TutorViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiUnavailable, setAiUnavailable] = useState<string | null>(null);
  const [tutorMode, setTutorMode] = useState<'socratic' | 'plan' | 'debrief'>('socratic');
  const endRef = useRef<HTMLDivElement | null>(null);

  const messages: TutorMessage[] =
    account.tutorHistory && account.tutorHistory.length > 0
      ? account.tutorHistory
      : [
          {
            id: 'tutor-welcome',
            role: 'tutor',
            createdAt: new Date().toISOString(),
            text: 'I am your AMC MasterFLO Socratic tutor. Share a question, a concept you missed, or ask for a weekly plan. I will ask you to reason through Australian guidelines (eTG, AMH, RACGP Red Book, RCH, Murtagh) before revealing the final answer. For exam preparation only — not clinical advice.',
            citations: ['eTG Complete', 'AMH', 'RACGP Red Book', 'RCH CPG'],
          },
        ];

  const scoreMeta = useMemo(() => getAmc1ScoreMeta(account), [account]);
  const weakTopics = useMemo(
    () =>
      Object.values(account.topicStats)
        .filter((s) => s.attempted > 0 && s.correct / s.attempted < 0.65)
        .sort((a, b) => a.correct / a.attempted - b.correct / b.attempted)
        .map((s) => `${s.specialty} (${Math.round((s.correct / s.attempted) * 100)}%)`),
    [account.topicStats]
  );

  useEffect(() => {
    let active = true;
    void checkAiHealth().then((status) => {
      if (active && !status.available) {
        setAiUnavailable(status.reason ?? 'AI Tutor is currently offline.');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;
    setError(null);

    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    onSaveTutorHistory(nextHistory);
    setInput('');
    setSending(true);

    try {
      const result = await postAiJson<{ reply?: string; citations?: string[] }>(
        '/api/tutor/chat',
        {
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          studyContext: {
            weakTopics,
            answeredCount: scoreMeta.answeredCount,
            accuracyPct: scoreMeta.accuracyPct,
            hoursPerWeek: account.onboarding.hoursPerWeek,
            examGoal: account.onboarding.examGoal,
            examDate: account.onboarding.examDate || 'unspecified',
            mode: tutorMode,
          },
        }
      );

      if (!result.ok || !result.data.reply) {
        const msg = !result.ok
          ? result.error
          : 'Unable to reach the AI tutor right now. Please try again.';
        setError(msg);
        if (!result.ok && (result.status === 503 || result.status === 404)) {
          setAiUnavailable(msg);
        }
        return;
      }

      setAiUnavailable(null);
      const replyMsg: TutorMessage = {
        id: `t-${Date.now()}`,
        role: 'tutor',
        text: result.data.reply,
        createdAt: new Date().toISOString(),
        citations: result.data.citations,
      };
      onSaveTutorHistory([...nextHistory, replyMsg].slice(-40));
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="max-w-4xl mx-auto w-full flex flex-col gap-gutter-lg">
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

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              AMC Socratic AI Tutor
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Educational coaching grounded in Australian guidelines only. Never gives individual
              patient treatment advice.
            </p>
          </div>
          <div className="inline-flex p-1 rounded border border-light-outline-variant bg-light-surface-container-low shrink-0">
            {(
              [
                { id: 'socratic', label: 'Socratic' },
                { id: 'debrief', label: 'Error Debrief' },
                { id: 'plan', label: 'Study Plan' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setTutorMode(m.id)}
                className={`px-3 py-1 rounded-sm font-label text-label-sm whitespace-nowrap ${
                  tutorMode === m.id
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                    : 'text-light-on-surface-variant'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Starter Prompts */}
      <div className="flex flex-wrap gap-gutter-xs">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => void sendMessage(prompt)}
            className="text-left px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-body text-body-sm hover:bg-light-surface-container-low hover:text-light-on-surface disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Transcript */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-sm min-h-72 max-h-[28rem] overflow-y-auto pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded p-gutter-md flex flex-col gap-1 ${
                msg.role === 'user'
                  ? 'bg-light-surface-container-low ml-8 sm:ml-16'
                  : 'bg-light-secondary-container/40 mr-8 sm:mr-16'
              }`}
            >
              <span
                className={`font-label text-label-sm ${
                  msg.role === 'user' ? 'text-light-primary' : 'text-light-secondary'
                }`}
              >
                {msg.role === 'user' ? 'You' : 'AMC MasterFLO Tutor'}
              </span>
              <p className="font-body text-body-md text-light-on-surface whitespace-pre-wrap text-pretty">
                {msg.text}
              </p>
              {msg.citations && msg.citations.length > 0 && (
                <p className="font-body text-body-sm text-light-on-surface-variant pt-1">
                  Sources: {msg.citations.join(' · ')}
                </p>
              )}
            </div>
          ))}
          {sending && (
            <div className="bg-light-surface-container-low rounded p-gutter-md mr-12">
              <p className="font-body text-body-sm italic text-light-on-surface-variant">
                Reviewing Australian guideline context...
              </p>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {(error || aiUnavailable) && (
          <p
            role="alert"
            className="font-body text-body-sm text-light-error bg-light-error-container/50 rounded px-gutter-md py-gutter-sm"
          >
            {error || aiUnavailable}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
          <label className="sr-only" htmlFor="tutor-chat-input">
            Ask your AMC tutor
          </label>
          <input
            id="tutor-chat-input"
            type="text"
            value={input}
            disabled={sending}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe a clinical scenario or ask for a concept breakdown..."
            className="flex-1 rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-50 whitespace-nowrap"
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </section>
    </div>
  );
}
