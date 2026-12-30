import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { checkAiHealth, postAiJson } from '../lib/aiClient';
import { getAmc1ScoreMeta } from '../lib/storage';
import type { AccountProgress, CustomNote, RouteId, TutorMessage } from '../types';

interface TutorViewProps {
  account: AccountProgress;
  onNavigate: (route: RouteId) => void;
  onSaveTutorHistory: (messages: TutorMessage[]) => void;
  onSaveCustomNote?: (note: Omit<CustomNote, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

const AUTO_NOTES_KEY = 'amc_tutor_auto_crisp_notes';

const STARTER_PROMPTS = [
  'Apply Murtagh 9th Edn Safe Diagnostic Model & 7 Masquerades (plus flag guideline overrides).',
  'NLCSP lung cancer screening eligibility & LDCT suitability (RACGP Red Book 10th Edn).',
  'Guideline-first breakdown: NBCSP bowel & NCSP cervical screening ages (RACGP Red Book 10th Edn).',
  'How do I manage suspected domestic violence using the RACGP White Book LIVES framework?',
  'Urinary incontinence DIPPERS workup & PBS OAB options (RACGP Silver Book 5th Edn).',
  'Flag key US Kaplan Paediatrics / Step 2 CK → Australian NIP & RCH guideline conversions.',
];

function extractCrispNote(text: string): string {
  const marker = /⚡\s*Crisp Summary Note\s*:?/i;
  const idx = text.search(marker);
  if (idx !== -1) {
    const snippet = text.slice(idx).trim();
    return snippet.slice(0, 900);
  }
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return `⚡ Crisp Summary Note:\n${lines.slice(0, 6).join('\n')}`.slice(0, 900);
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
  return tokens.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-light-on-surface">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="px-1 py-0.5 rounded bg-light-surface-container-mid font-mono text-[0.86em] text-light-primary"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

function TutorMarkdown({ text }: { text: string }) {
  const crispMarker = /⚡\s*Crisp Summary Note\s*:?/i;
  const crispIdx = text.search(crispMarker);
  const mainPart = crispIdx !== -1 ? text.slice(0, crispIdx).trim() : text;
  const crispPart =
    crispIdx !== -1 ? text.slice(crispIdx).replace(crispMarker, '').trim() : '';

  const renderBlocks = (source: string) => {
    const lines = source.split('\n');
    const nodes: ReactNode[] = [];
    let listBuffer: { ordered: boolean; items: string[] } | null = null;

    const flushList = (keySeed: number) => {
      if (!listBuffer) return;
      if (listBuffer.ordered) {
        nodes.push(
          <ol key={`ol-${keySeed}`} className="list-decimal pl-5 flex flex-col gap-1">
            {listBuffer.items.map((item, idx) => (
              <li key={idx} className="font-body text-body-md text-light-on-surface">
                {renderInlineMarkdown(item)}
              </li>
            ))}
          </ol>
        );
      } else {
        nodes.push(
          <ul key={`ul-${keySeed}`} className="list-disc pl-5 flex flex-col gap-1">
            {listBuffer.items.map((item, idx) => (
              <li key={idx} className="font-body text-body-md text-light-on-surface">
                {renderInlineMarkdown(item)}
              </li>
            ))}
          </ul>
        );
      }
      listBuffer = null;
    };

    lines.forEach((rawLine, idx) => {
      const line = rawLine.trim();
      if (!line) {
        flushList(idx);
        return;
      }

      const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
      if (headingMatch) {
        flushList(idx);
        nodes.push(
          <h4 key={`h-${idx}`} className="font-title text-title-sm font-semibold text-light-primary pt-1">
            {renderInlineMarkdown(headingMatch[1])}
          </h4>
        );
        return;
      }

      const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
      if (bulletMatch) {
        if (!listBuffer || listBuffer.ordered) {
          flushList(idx);
          listBuffer = { ordered: false, items: [] };
        }
        listBuffer.items.push(bulletMatch[1]);
        return;
      }

      const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/);
      if (orderedMatch) {
        if (!listBuffer || !listBuffer.ordered) {
          flushList(idx);
          listBuffer = { ordered: true, items: [] };
        }
        listBuffer.items.push(orderedMatch[1]);
        return;
      }

      flushList(idx);
      nodes.push(
        <p key={`p-${idx}`} className="font-body text-body-md text-light-on-surface text-pretty">
          {renderInlineMarkdown(line)}
        </p>
      );
    });

    flushList(lines.length);
    return nodes;
  };

  return (
    <div className="flex flex-col gap-2">
      {renderBlocks(mainPart)}
      {crispPart && (
        <div className="mt-1 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-3 flex flex-col gap-1.5">
          <p className="font-label text-label-sm text-light-primary">
            Crisp Summary Note
          </p>
          {renderBlocks(crispPart)}
        </div>
      )}
    </div>
  );
}

export function TutorView({ account, onNavigate, onSaveTutorHistory, onSaveCustomNote }: TutorViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [aiUnavailable, setAiUnavailable] = useState<string | null>(null);
  const [tutorMode, setTutorMode] = useState<'expert' | 'socratic' | 'debrief' | 'plan'>('expert');
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [autoSaveCrisp, setAutoSaveCrisp] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(AUTO_NOTES_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const endRef = useRef<HTMLDivElement | null>(null);

  const toggleAutoSave = () => {
    setAutoSaveCrisp((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(AUTO_NOTES_KEY, String(next));
      } catch {
        // Ignore storage quota/privacy errors
      }
      setToast(next ? 'Auto-add crisp notes enabled — replies save to Revision Vault.' : 'Auto-add crisp notes paused.');
      window.setTimeout(() => setToast(null), 3000);
      return next;
    });
  };

  const messages: TutorMessage[] =
    account.tutorHistory && account.tutorHistory.length > 0
      ? account.tutorHistory
      : [
          {
            id: 'tutor-welcome',
            role: 'tutor',
            createdAt: new Date().toISOString(),
            text: 'I am your Guideline-First AMC MasterFLO AI Tutor. Ask about any topic, question, or concept — I check primary Australian guidelines FIRST (eTG Complete, AMH, RACGP Red Book 10th Edn, White Book DFV, Silver Book, RANZCOG, RCH, ANZCOR), flag US→AU exam traps, and end with a compact Crisp Summary Note you can auto-save to your Revision Vault.\n\n⚡ Crisp Summary Note:\n- Toggle "Auto-Add Crisp Notes" above to save every high-yield summary automatically.\n- Use Expert mode for full guideline-first breakdowns, or Socratic mode for step-by-step coaching.',
            citations: ['eTG Complete', 'AMH', 'RACGP Red Book 10th Edn', 'White Book', 'Silver Book', 'RANZCOG'],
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

  const saveCrispNote = (msg: TutorMessage, topicTitle?: string) => {
    if (!onSaveCustomNote) return;
    const crispBody = extractCrispNote(msg.text);
    const cleanTitle = (topicTitle || msg.text.split('\n')[0] || 'AI Tutor Summary')
      .replace(/[#*⚡]/g, '')
      .trim()
      .slice(0, 56);
    onSaveCustomNote({
      title: `Crisp Note: ${cleanTitle}`,
      subject: 'Medicine',
      sourceType: 'tutor',
      sourceId: msg.id,
      tags: ['ai-tutor', 'crisp-note', tutorMode, 'au-guideline'],
      color: 'teal',
      body: crispBody,
    });
    setSavedIds((prev) => ({ ...prev, [msg.id]: true }));
  };

  const sendMessage = async (textToSend: string, opts?: { isRetry?: boolean }) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;
    setError(null);
    setLastFailedPrompt(null);

    let nextHistory = messages;
    if (!opts?.isRetry) {
      const userMsg: TutorMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        createdAt: new Date().toISOString(),
      };
      nextHistory = [...messages, userMsg];
      onSaveTutorHistory(nextHistory);
      setInput('');
    }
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
        setLastFailedPrompt(trimmed);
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

      if (autoSaveCrisp && onSaveCustomNote) {
        saveCrispNote(replyMsg, trimmed);
        setToast('Crisp summary note saved to your Revision Vault.');
        window.setTimeout(() => setToast(null), 3200);
      }
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="max-w-4xl mx-auto w-full flex flex-col gap-gutter-lg pb-24 sm:pb-28">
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

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Guideline-First AI Tutor
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              References Australian guidelines first (eTG, AMH, Red/White/Silver Books, RANZCOG, RCH) &amp; distills crisp study notes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onSaveCustomNote && (
              <button
                type="button"
                role="switch"
                aria-checked={autoSaveCrisp}
                onClick={toggleAutoSave}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border font-label text-label-sm transition-colors ${
                  autoSaveCrisp
                    ? 'bg-light-secondary text-light-on-secondary border-light-secondary'
                    : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-light-secondary'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {autoSaveCrisp ? 'bolt' : 'note_add'}
                </span>
                <span>Auto-Add Crisp Notes: {autoSaveCrisp ? 'ON' : 'OFF'}</span>
              </button>
            )}

            <div className="inline-flex p-1 rounded-full border border-light-outline-variant bg-light-surface-container-low shrink-0">
              {(
                [
                  { id: 'expert', label: 'Expert' },
                  { id: 'socratic', label: 'Socratic' },
                  { id: 'debrief', label: 'Debrief' },
                  { id: 'plan', label: 'Plan' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTutorMode(m.id)}
                  className={`px-3 py-1 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${
                    tutorMode === m.id
                      ? 'bg-light-primary text-light-on-primary shadow-xs'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {toast && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 px-4 py-2 rounded-full bg-success-container text-on-success-container font-label text-label-sm w-fit"
        >
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check_circle</span>
            {toast}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('vault')}
            className="underline font-semibold ml-1"
          >
            Open Vault
          </button>
        </div>
      )}

      {/* Horizontal Scrollable Starter Prompts (EatClub-style chips) */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => void sendMessage(prompt)}
            className="shrink-0 max-w-xs sm:max-w-sm text-left px-3.5 py-2 rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-body text-body-sm hover:border-light-secondary hover:text-light-on-surface disabled:opacity-50 transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Transcript */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-2xl p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md shadow-xs">
        <div className="flex flex-col gap-gutter-sm min-h-72 max-h-[30rem] overflow-y-auto pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl p-gutter-md flex flex-col gap-1.5 ${
                msg.role === 'user'
                  ? 'bg-light-surface-container-low ml-6 sm:ml-14'
                  : 'bg-light-secondary-container/35 border border-light-secondary/20 mr-6 sm:mr-14'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-label text-label-sm ${
                    msg.role === 'user' ? 'text-light-primary' : 'text-light-secondary'
                  }`}
                >
                  {msg.role === 'user' ? 'You' : 'AMC MasterFLO Expert Tutor'}
                </span>
              </div>
              <TutorMarkdown text={msg.text} />
              {msg.citations && msg.citations.length > 0 && (
                <p className="pt-1 font-body text-[12px] text-light-on-surface-variant">
                  {msg.citations.slice(0, 6).join(' · ')}
                </p>
              )}
              {msg.role === 'tutor' && onSaveCustomNote && (
                <div className="pt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => saveCrispNote(msg)}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border font-label text-[11px] transition-colors ${
                      savedIds[msg.id]
                        ? 'bg-success-container text-on-success-container border-success/40'
                        : 'bg-light-surface-container-lowest text-light-primary border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      {savedIds[msg.id] ? 'check' : 'bolt'}
                    </span>
                    <span>{savedIds[msg.id] ? 'Saved Crisp Note ✓' : 'Add Crisp Note'}</span>
                  </button>
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className="bg-light-surface-container-low rounded-2xl p-gutter-md mr-12">
              <p className="font-body text-body-sm italic text-light-on-surface-variant">
                Checking Australian guidelines (eTG, AMH, Red/White/Silver Books, RANZCOG)...
              </p>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {(error || aiUnavailable) && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 font-body text-body-sm text-light-on-error-container bg-light-error-container rounded-xl px-gutter-md py-gutter-sm"
          >
            <span>{error || aiUnavailable}</span>
            {lastFailedPrompt && (
              <button
                type="button"
                disabled={sending}
                onClick={() => void sendMessage(lastFailedPrompt, { isRetry: true })}
                className="px-3 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container disabled:opacity-50 whitespace-nowrap"
              >
                Retry
              </button>
            )}
          </div>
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
            placeholder="Ask any AMC topic — e.g. DKA protocol, Red Book screening, ECG..."
            className="flex-1 rounded-full border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-50 whitespace-nowrap"
          >
            {sending ? 'Thinking...' : 'Ask'}
          </button>
        </form>
      </section>
    </div>
  );
}
