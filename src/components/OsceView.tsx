import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AMC_BLUEPRINT_SPECS } from '../data/blueprint';
import { VERIFIED_AMC_EXAM_FACTS } from '../data/blueprint';
import { AMC2_VIDEO_COURSE } from '../data/mocks';
import { OSCE_STATIONS } from '../data/osceStations';
import { checkAiHealth, postAiJson } from '../lib/aiClient';
import { buildOsceExplainerChapters } from '../lib/videoVault';
import type { AccountProgress, AmcSubject, CustomNote, OsceCategory, OsceMessage, RouteId } from '../types';
import { NoteEditor } from './NoteEditor';
import { OsceCircuitPanel } from './OsceCircuitPanel';
import { VideoExplainerPlayer } from './VideoExplainerPlayer';

interface OsceViewProps {
  account: AccountProgress;
  onNavigate: (route: RouteId) => void;
  onCompleteStation: (stationId: string) => void;
  onRateStation?: (
    stationId: string,
    rating: { globalScore: number; checkedCount: number; totalCount: number }
  ) => void;
  onSaveCustomNote?: (note: Omit<CustomNote, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;
type OsceTab = 'practice' | 'circuit' | 'course' | 'library';

const DEFAULT_PEER_CHECKS = [
  'Introduced themselves, confirmed patient identity & agenda clearly',
  'Used plain Australian clinical language free of jargon',
  'Addressed the patient’s primary worry and emotional state (ICE)',
  'Summarised key findings, safety-netted red flags & offered follow-up',
];

export function OsceView({
  account,
  onNavigate,
  onCompleteStation,
  onRateStation,
  onSaveCustomNote,
}: OsceViewProps) {
  const [activeTab, setActiveTab] = useState<OsceTab>('practice');
  const [disciplineFilter, setDisciplineFilter] = useState<'all' | AmcSubject>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | OsceCategory>('all');
  const [libraryQuery, setLibraryQuery] = useState('');
  const [stationIndex, setStationIndex] = useState(0);
  const [vivaAnswer, setVivaAnswer] = useState('');
  const [vivaFeedback, setVivaFeedback] = useState<{
    scoreOutOf7: number;
    passed: boolean;
    approach: number;
    communication: number;
    diagnosis: number;
    safety: number;
    management: number;
    missedErrors: string[];
  } | null>(null);
  const [showStationNote, setShowStationNote] = useState(false);
  const station = OSCE_STATIONS[stationIndex];

  const disciplineOptions = useMemo(() => {
    const counts = new Map<AmcSubject, number>();
    for (const s of OSCE_STATIONS) {
      if (s.discipline) {
        counts.set(s.discipline, (counts.get(s.discipline) ?? 0) + 1);
      }
    }
    return AMC_BLUEPRINT_SPECS.map((spec) => ({
      subject: spec.subject,
      shortLabel: spec.shortLabel,
      count: counts.get(spec.subject) ?? 0,
    })).filter((opt) => opt.count > 0);
  }, []);

  const filteredStationsWithIdx = useMemo(() => {
    const q = libraryQuery.trim().toLowerCase();
    return OSCE_STATIONS.map((s, idx) => ({ station: s, idx })).filter(({ station: s }) => {
      if (disciplineFilter !== 'all' && s.discipline !== disciplineFilter) return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (q) {
        const hay = `${s.title} ${s.subtitle} ${s.brief} ${s.patientName} ${s.discipline ?? ''} ${s.category ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, disciplineFilter, libraryQuery]);

  const practiceSelectList = useMemo(() => {
    return OSCE_STATIONS.map((s, idx) => ({ station: s, idx })).filter(
      ({ station: s }) => disciplineFilter === 'all' || s.discipline === disciplineFilter
    );
  }, [disciplineFilter]);

  const [phase, setPhase] = useState<'reading' | 'assess'>('reading');
  const [remaining, setRemaining] = useState(120);
  const [running, setRunning] = useState(false);
  const [showDebrief, setShowDebrief] = useState(false);
  const [debriefTab, setDebriefTab] = useState<'rubric' | 'examiner' | 'peer'>('rubric');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [peerChecked, setPeerChecked] = useState<Record<string, boolean>>({});
  const [globalScore, setGlobalScore] = useState<number>(4);
  const [ratingSaved, setRatingSaved] = useState(false);
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(AMC2_VIDEO_COURSE[0]?.id ?? null);
  const [captionsOn] = useState(account.preferences?.captionsEnabled ?? true);

  const [messages, setMessages] = useState<OsceMessage[]>([
    {
      id: `${station.id}-open`,
      role: 'patient',
      sender: station.patientName,
      text: station.openingLine,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [aiUnavailableReason, setAiUnavailableReason] = useState<string | null>(null);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [patientVoiceOn, setPatientVoiceOn] = useState(true);
  const [peerCopied, setPeerCopied] = useState(false);

  useEffect(() => {
    let active = true;
    void checkAiHealth().then((status) => {
      if (active && !status.available) {
        setAiUnavailableReason(status.reason ?? 'AI patient responses are currently offline.');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const isCompleted = account.completedStationIds.includes(station.id);
  const savedStationRating = account.stationRatings?.[station.id];

  const rubricItems = useMemo(() => {
    if (station.rubricChecklist && station.rubricChecklist.length > 0) {
      return station.rubricChecklist;
    }
    return [
      'Hand hygiene, polite introduction & consent confirmed',
      ...station.tasks.map((t) => `Addressed task: ${t}`),
      'Explained diagnosis and management in plain language',
      'Provided clear Australian red-flag return precautions / safety netting',
    ];
  }, [station]);

  const checkedCount = rubricItems.filter((_, i) => checkedItems[`${station.id}-r-${i}`]).length;
  const peerCount = DEFAULT_PEER_CHECKS.filter((_, i) => peerChecked[`${station.id}-p-${i}`]).length;

  const selectStation = (idx: number) => {
    const next = OSCE_STATIONS[idx];
    if (!next) return;
    setStationIndex(idx);
    setActiveTab('practice');
    setPhase('reading');
    setRemaining(120);
    setRunning(false);
    setShowDebrief(false);
    setRatingSaved(false);
    setGlobalScore(account.stationRatings?.[next.id]?.globalScore ?? 4);
    setChatError(null);
    setInput('');
    setMessages([
      {
        id: `${next.id}-open`,
        role: 'patient',
        sender: next.patientName,
        text: next.openingLine,
      },
    ]);
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handlePhaseChange = (nextPhase: 'reading' | 'assess') => {
    setRunning(false);
    setPhase(nextPhase);
    setRemaining(nextPhase === 'reading' ? 120 : 480);
  };

  const formattedTime = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(
    remaining % 60
  ).padStart(2, '0')}`;

  const timerLabel =
    remaining === 0
      ? 'Time Up'
      : running
        ? 'Pause Timer'
        : remaining === (phase === 'reading' ? 120 : 480)
          ? 'Start Timer'
          : 'Resume Timer';

  const handleToggleVoice = () => {
    setVoiceNote(null);
    if (voiceActive) {
      recognitionRef.current?.stop();
      setVoiceActive(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceNote('Voice dictation is not supported in this browser — type your question below.');
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'en-AU';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setVoiceActive(false);
        setVoiceNote('Microphone input stopped. Check browser microphone permissions.');
      };
      rec.onend = () => {
        setVoiceActive(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setVoiceActive(true);
    } catch {
      setVoiceActive(false);
      setVoiceNote('Unable to start microphone dictation.');
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setChatError(null);
    const candidateMsg: OsceMessage = {
      id: `c-${Date.now()}`,
      role: 'candidate',
      sender: 'Candidate (You)',
      text: trimmed,
    };

    const nextMessages = [...messages, candidateMsg];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const result = await postAiJson<{ reply?: string }>('/api/osce/chat', {
        stationId: station.id,
        messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
      });
      if (!result.ok || !result.data.reply) {
        const msg = !result.ok
          ? result.error
          : 'Unable to reach the simulated patient right now.';
        setChatError(msg);
        if (!result.ok && (result.status === 503 || result.status === 404)) {
          setAiUnavailableReason(msg);
        }
        return;
      }

      setAiUnavailableReason(null);
      const replyText = result.data.reply!;
      setMessages((prev) => [
        ...prev,
        {
          id: `p-${Date.now()}`,
          role: 'patient',
          sender: station.patientName,
          text: replyText,
        },
      ]);
      if (patientVoiceOn && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(replyText);
          const voices = window.speechSynthesis.getVoices();
          const auVoice =
            voices.find((v) => v.lang.toLowerCase() === 'en-au') ??
            voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ??
            voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
            null;
          if (auVoice) utter.voice = auVoice;
          utter.lang = auVoice?.lang || 'en-AU';
          window.speechSynthesis.speak(utter);
        } catch {
          // Speech synthesis optional
        }
      }
    } finally {
      setSending(false);
    }
  };

  const handleSaveStationRating = () => {
    onRateStation?.(station.id, {
      globalScore,
      checkedCount,
      totalCount: rubricItems.length,
    });
    if (!isCompleted) {
      onCompleteStation(station.id);
    }
    setRatingSaved(true);
  };

  const amc2Facts = VERIFIED_AMC_EXAM_FACTS.amc2;

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header & Verified AMC 2 Format Banner */}
      <header className="flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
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

          <div className="grid grid-cols-2 sm:grid-cols-4 p-1 rounded border border-light-outline-variant bg-light-surface-container-low w-full sm:w-auto">
            {(
              [
                { id: 'practice', label: 'Practice' },
                { id: 'circuit', label: 'Circuit (20)' },
                { id: 'course', label: 'Course (6)' },
                { id: 'library', label: `Library (${OSCE_STATIONS.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-sm font-label text-label-sm whitespace-nowrap text-center ${
                  activeTab === tab.id
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                    : 'text-light-on-surface-variant'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            <span className="font-label text-label-sm text-light-primary mr-2">
              Verified AMC Part 2 Format ({VERIFIED_AMC_EXAM_FACTS.verifiedAt}):
            </span>
            {amc2Facts.totalStations} stations ({amc2Facts.assessedStations} assessed: {amc2Facts.scoredStations} scored + {amc2Facts.pilotStations} pilot, {amc2Facts.restStations} rest) · {amc2Facts.readingMinutes}m read + {amc2Facts.assessmentMinutes}m assess · 1–7 global rating · Pass mark {amc2Facts.passMark}
          </p>
          <a
            href={VERIFIED_AMC_EXAM_FACTS.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="font-label text-label-sm text-light-secondary hover:underline whitespace-nowrap"
          >
            amc.org.au
          </a>
        </div>
      </header>

      {activeTab === 'circuit' && (
        <OsceCircuitPanel
          onRateStation={onRateStation}
          onCompleteStation={onCompleteStation}
        />
      )}

      {activeTab === 'course' && (
        <section className="flex flex-col gap-gutter-md" aria-label="AMC 2 Video Skill Course">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              AMC 2 Clinical Skill Video Course
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
              Six structured skill modules covering history, examination, communication, reasoning, consent, and psychiatric risk. Full transcripts and captions are bundled offline; streaming video releases in production.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {AMC2_VIDEO_COURSE.map((mod) => {
              const isOpen = expandedModuleId === mod.id;
              const linkedIdx = OSCE_STATIONS.findIndex((s) => s.id === mod.linkedStationId);
              return (
                <article
                  key={mod.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-sm text-light-secondary">
                      Module {mod.moduleNumber} · {mod.skill}
                    </span>
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      {mod.durationLabel} · AI Explainer Live
                    </span>
                  </div>
                  <h2 className="font-title text-title-md text-light-on-surface">{mod.title}</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{mod.summary}</p>
                  <ul className="pl-gutter-md list-disc font-body text-body-sm text-light-on-surface flex flex-col gap-1">
                    {mod.checklistHighlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>

                  <div className="pt-gutter-xs flex flex-wrap items-center justify-between gap-gutter-sm border-t border-light-outline-variant">
                    <button
                      type="button"
                      onClick={() => setExpandedModuleId(isOpen ? null : mod.id)}
                      className="font-label text-label-sm text-light-secondary hover:underline"
                    >
                      {isOpen ? 'Hide AI Video Debrief' : 'Watch AI Video Debrief'}
                    </button>
                    {linkedIdx >= 0 && (
                      <button
                        type="button"
                        onClick={() => selectStation(linkedIdx)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
                      >
                        <span>Practice Linked Station</span>
                        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                          arrow_forward
                        </span>
                      </button>
                    )}
                  </div>

                  {isOpen && linkedIdx >= 0 && (
                    <VideoExplainerPlayer
                      videoId={`vid-osce-mod-${mod.id}`}
                      title={`AMC 2 Module ${mod.moduleNumber}: ${mod.title}`}
                      subject={OSCE_STATIONS[linkedIdx].discipline ?? 'Medicine'}
                      sourceType="osce"
                      sourceId={OSCE_STATIONS[linkedIdx].id}
                      chapters={buildOsceExplainerChapters(OSCE_STATIONS[linkedIdx])}
                      defaultCaptions={captionsOn}
                      onSaveCustomNote={onSaveCustomNote}
                    />
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'library' && (
        <section className="flex flex-col gap-gutter-md" aria-label="OSCE Station Library">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                OSCE Station Library ({OSCE_STATIONS.length})
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Filter across all 11 AMC disciplines &amp; 6 station formats, run live AI consults, and track 1–7 global ratings.
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {(['all', 'History Taking', 'Physical Examination', 'Counselling & Management', 'Breaking Bad News', 'Emergency & Acute Care', 'Ethics & Cultural Safety'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-full font-label text-[11px] border ${
                      categoryFilter === cat
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'border-light-outline-variant text-light-on-surface-variant'
                    }`}
                  >
                    {cat === 'all' ? 'All Categories' : cat}
                  </button>
                ))}
              </div>
            </div>
            <label className="w-full sm:w-64">
              <span className="sr-only">Search stations</span>
              <input
                type="search"
                value={libraryQuery}
                onChange={(e) => setLibraryQuery(e.target.value)}
                placeholder="Search case, patient, skill..."
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setDisciplineFilter('all')}
              className={`shrink-0 px-3 py-1.5 rounded-full border font-label text-label-sm whitespace-nowrap ${
                disciplineFilter === 'all'
                  ? 'bg-light-primary border-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
              }`}
            >
              All ({OSCE_STATIONS.length})
            </button>
            {disciplineOptions.map((opt) => (
              <button
                key={opt.subject}
                type="button"
                onClick={() => setDisciplineFilter(opt.subject)}
                className={`shrink-0 px-3 py-1.5 rounded-full border font-label text-label-sm whitespace-nowrap ${
                  disciplineFilter === opt.subject
                    ? 'bg-light-primary border-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                {opt.shortLabel} ({opt.count})
              </button>
            ))}
          </div>

          {filteredStationsWithIdx.length === 0 ? (
            <p className="font-body text-body-md italic text-light-on-surface-variant py-gutter-lg">
              No stations match your filter. Try clearing the search box or switching to All disciplines.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              {filteredStationsWithIdx.map(({ station: s, idx }) => {
                const done = account.completedStationIds.includes(s.id);
                const rating = account.stationRatings?.[s.id];
                return (
                  <article
                    key={s.id}
                    className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-light-secondary">
                          Station {s.stationNumber}{s.discipline ? ` · ${s.discipline}` : ''}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">
                          {rating ? `${rating.globalScore}/7` : done ? 'Done' : 'New'}
                        </span>
                      </div>
                      <h2 className="font-title text-title-md text-light-on-surface leading-snug">{s.title}</h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-2">{s.brief}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectStation(idx)}
                      className="inline-flex items-center justify-center gap-1 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container w-full sm:w-fit"
                    >
                      <span>Open Station</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'practice' && (
        <>
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3 flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 min-w-0">
              <label className="sr-only" htmlFor="osce-discipline-select">Filter by discipline</label>
              <select
                id="osce-discipline-select"
                value={disciplineFilter}
                onChange={(e) => {
                  const nextFilter = e.target.value as 'all' | AmcSubject;
                  setDisciplineFilter(nextFilter);
                  const firstMatch = OSCE_STATIONS.findIndex(
                    (s) => nextFilter === 'all' || s.discipline === nextFilter
                  );
                  if (firstMatch >= 0 && firstMatch !== stationIndex) {
                    selectStation(firstMatch);
                  }
                }}
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-label text-label-sm text-light-on-surface shrink-0"
              >
                <option value="all">All Disciplines ({OSCE_STATIONS.length})</option>
                {disciplineOptions.map((opt) => (
                  <option key={opt.subject} value={opt.subject}>
                    {opt.shortLabel} ({opt.count})
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="osce-station-select">Select station</label>
              <select
                id="osce-station-select"
                value={stationIndex}
                onChange={(e) => selectStation(Number(e.target.value))}
                className="flex-1 min-w-0 rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-sm text-light-on-surface"
              >
                {practiceSelectList.map(({ station: s, idx }) => (
                  <option key={s.id} value={idx}>
                    Station {s.stationNumber}: {s.title}
                    {account.completedStationIds.includes(s.id) ? ' ✓' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => selectStation((stationIndex - 1 + OSCE_STATIONS.length) % OSCE_STATIONS.length)}
                className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface hover:bg-light-surface-container"
              >
                Prev
              </button>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {stationIndex + 1} / {OSCE_STATIONS.length}
              </span>
              <button
                type="button"
                onClick={() => selectStation((stationIndex + 1) % OSCE_STATIONS.length)}
                className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-on-surface hover:bg-light-surface-container"
              >
                Next
              </button>
            </div>
          </div>
          {savedStationRating && (
            <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
              Last self-rating: {savedStationRating.globalScore}/7 ({savedStationRating.checkedCount}/{savedStationRating.totalCount} checklist)
            </span>
          )}

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-md text-light-on-surface">
                {station.title}
              </h1>
              <p className="font-title text-body-md italic text-light-on-surface-variant">
                {station.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
              <div className="inline-flex rounded border border-light-outline-variant bg-light-surface-container-lowest p-0.5">
                <button
                  type="button"
                  onClick={() => handlePhaseChange('reading')}
                  className={`px-3 py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change whitespace-nowrap ${
                    phase === 'reading'
                      ? 'bg-light-secondary-container text-light-on-secondary-container'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  2m Reading
                </button>
                <button
                  type="button"
                  onClick={() => handlePhaseChange('assess')}
                  className={`px-3 py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change whitespace-nowrap ${
                    phase === 'assess'
                      ? 'bg-light-secondary-container text-light-on-secondary-container'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  8m Assessment
                </button>
              </div>

              <span className="px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-primary tabular-nums whitespace-nowrap">
                {formattedTime}
              </span>

              <button
                type="button"
                onClick={() => {
                  if (remaining === 0) {
                    setRemaining(phase === 'reading' ? 120 : 480);
                    setRunning(true);
                  } else {
                    setRunning((r) => !r);
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 px-gutter-md py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap"
              >
                <span>{timerLabel}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 items-start gap-gutter-lg">
            {/* Left Column: Candidate Brief & Structured Debrief */}
            <section className="lg:col-span-5 flex flex-col gap-gutter-md">
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
                  <h2 className="font-title text-title-md text-light-on-surface">
                    Candidate Instructions
                  </h2>
                  <span className="font-label text-label-sm text-light-secondary whitespace-nowrap">
                    {station.typeLabel}
                  </span>
                </header>

                {/* Simulated Australian Consultation Room Door Card & Vital Signs */}
                <div className="rounded border border-light-primary/30 bg-light-secondary-container/30 p-gutter-sm flex flex-col gap-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-[11px] text-light-primary uppercase tracking-wider">
                      Australian Clinic Room · {phase === 'reading' ? '2-Min Door Reading Card' : 'Live In-Room Assessment'}
                    </span>
                    <span className="font-mono text-[11px] text-light-on-surface">
                      {station.category ?? 'Clinical Assessment'}
                    </span>
                  </div>
                  <p className="font-mono text-[12px] text-light-on-surface bg-light-surface-container-lowest/80 px-2.5 py-1 rounded border border-light-outline-variant">
                    Vitals: {station.vitals ?? 'HR 80 · BP 126/78 · RR 16 · SpO2 98% RA · Temp 36.7°C'}
                  </p>
                  {station.doorInstructions && phase === 'reading' && (
                    <p className="font-body text-[12px] text-light-on-surface-variant">
                      {station.doorInstructions}
                    </p>
                  )}
                </div>

                <p className="font-body text-body-md text-light-on-surface text-pretty">
                  {station.brief}
                </p>

                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-label text-label-md text-light-on-surface">
                    Your tasks:
                  </h3>
                  <ul className="flex flex-col gap-gutter-xs pl-gutter-md list-disc font-body text-body-sm text-light-on-surface-variant">
                    {station.tasks.map((task) => (
                      <li key={task}>{task}</li>
                    ))}
                  </ul>
                </div>

                <footer className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setShowDebrief((prev) => !prev)}
                    className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container transition-colors duration-state-change"
                  >
                    <span
                      className="material-symbols-outlined text-title-md text-light-secondary"
                      aria-hidden="true"
                    >
                      fact_check
                    </span>
                    <span>{showDebrief ? 'Hide Rubric & Examiner Pack' : 'Rubric, Self-Score & Examiner Pack'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onCompleteStation(station.id)}
                    disabled={isCompleted}
                    className={`w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded font-label text-label-sm transition-colors duration-state-change ${
                      isCompleted
                        ? 'bg-success-container text-on-success-container cursor-default'
                        : 'bg-light-secondary-container text-light-on-secondary-container hover:bg-light-secondary hover:text-light-on-secondary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {isCompleted ? 'check_circle' : 'task_alt'}
                    </span>
                    <span>
                      {isCompleted ? 'Station Logged in Progress' : 'Log Station Completed (+25 XP)'}
                    </span>
                  </button>
                </footer>
              </article>

              {showDebrief && (
                <article className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="inline-flex p-0.5 rounded border border-light-outline-variant bg-light-surface-container-lowest w-fit">
                    {(
                      [
                        { id: 'rubric', label: 'Self Rubric' },
                        { id: 'examiner', label: 'Examiner Pack' },
                        { id: 'peer', label: 'Peer Checklist' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDebriefTab(t.id)}
                        className={`px-2.5 py-1 rounded-sm font-label text-label-sm whitespace-nowrap ${
                          debriefTab === t.id
                            ? 'bg-light-secondary-container text-light-on-secondary-container'
                            : 'text-light-on-surface-variant'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {debriefTab === 'rubric' && (
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-title text-title-sm text-light-primary">
                          Self-Assessment Rubric
                        </h3>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {checkedCount}/{rubricItems.length}
                        </span>
                      </div>
                      <ul className="flex flex-col gap-2">
                        {rubricItems.map((item, idx) => {
                          const key = `${station.id}-r-${idx}`;
                          return (
                            <li key={key}>
                              <label className="flex items-start gap-2 cursor-pointer font-body text-body-sm text-light-on-surface">
                                <input
                                  type="checkbox"
                                  checked={Boolean(checkedItems[key])}
                                  onChange={(e) => {
                                    setRatingSaved(false);
                                    setCheckedItems((prev) => ({
                                      ...prev,
                                      [key]: e.target.checked,
                                    }));
                                  }}
                                  className="mt-1 accent-light-secondary"
                                />
                                <span>{item}</span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>

                      <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-2">
                        <span className="font-label text-label-sm text-light-on-surface">
                          AMC Global Rating (1–7, ≥4 passes station)
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {[1, 2, 3, 4, 5, 6, 7].map((score) => (
                            <button
                              key={score}
                              type="button"
                              onClick={() => {
                                setRatingSaved(false);
                                setGlobalScore(score);
                              }}
                              className={`w-9 h-9 rounded border font-mono text-mono-sm tabular-nums ${
                                globalScore === score
                                  ? score >= 4
                                    ? 'bg-success-container border-light-secondary text-on-success-container font-semibold'
                                    : 'bg-light-error-container border-light-error text-light-on-error-container font-semibold'
                                  : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface'
                              }`}
                            >
                              {score}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={handleSaveStationRating}
                          className="mt-1 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container w-fit"
                        >
                          {ratingSaved ? 'Self-Rating Saved' : 'Save Self-Rating & Log Station'}
                        </button>
                      </div>
                    </div>
                  )}

                  {debriefTab === 'examiner' && (
                    <div className="flex flex-col gap-gutter-sm">
                      <h3 className="font-title text-title-sm text-light-primary">
                        {station.markingGuideTitle}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                        {station.examinerInstructions || station.markingGuideBody}
                      </p>
                      {station.modelConsultation && (
                        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-sm flex flex-col gap-1">
                          <span className="font-label text-label-sm text-light-secondary">
                            Model Consultation Outline
                          </span>
                          <p className="font-body text-body-sm text-light-on-surface">
                            {station.modelConsultation}
                          </p>
                        </div>
                      )}
                      {station.commonErrors && station.commonErrors.length > 0 && (
                        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-sm flex flex-col gap-1">
                          <span className="font-label text-label-sm text-light-error">
                            Common Candidate Errors
                          </span>
                          <ul className="pl-gutter-md list-disc font-body text-body-sm text-light-on-surface-variant">
                            {station.commonErrors.map((err) => (
                              <li key={err}>{err}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {debriefTab === 'peer' && (
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-title text-title-sm text-light-primary">
                          Study-Partner / Peer Feedback Checklist
                        </h3>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {peerCount}/{DEFAULT_PEER_CHECKS.length}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Use this structured sheet when practicing live with a study partner or mentor.
                      </p>
                      <ul className="flex flex-col gap-2">
                        {DEFAULT_PEER_CHECKS.map((item, idx) => {
                          const key = `${station.id}-p-${idx}`;
                          return (
                            <li key={key}>
                              <label className="flex items-start gap-2 cursor-pointer font-body text-body-sm text-light-on-surface">
                                <input
                                  type="checkbox"
                                  checked={Boolean(peerChecked[key])}
                                  onChange={(e) =>
                                    setPeerChecked((prev) => ({
                                      ...prev,
                                      [key]: e.target.checked,
                                    }))
                                  }
                                  className="mt-1 accent-light-secondary"
                                />
                                <span>{item}</span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                      <button
                        type="button"
                        onClick={() => {
                          const sheet = [
                            `AMC Part 2 Peer Examiner Sheet — Station ${station.stationNumber}: ${station.title}`,
                            `Patient: ${station.patientName}`,
                            'Key Tasks:',
                            ...station.tasks.map((t) => `- [ ] ${t}`),
                            'Communication & Safety Checks:',
                            ...DEFAULT_PEER_CHECKS.map((c) => `- [ ] ${c}`),
                            'Global Rating (Pass ≥ 4/7): ___ / 7',
                          ].join('\n');
                          void navigator.clipboard?.writeText(sheet).then(() => {
                            setPeerCopied(true);
                            window.setTimeout(() => setPeerCopied(false), 2200);
                          });
                        }}
                        className="mt-1 w-fit px-3 py-1.5 rounded border border-light-primary text-light-primary font-label text-label-sm hover:bg-light-secondary-container/40"
                      >
                        {peerCopied ? 'Checklist Copied ✓' : 'Copy Shared Peer Checklist'}
                      </button>
                    </div>
                  )}

                  {/* AI Examiner Viva Checkpoint & Rubric Grading Engine */}
                  <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-2">
                    <span className="font-label text-label-sm text-light-primary">
                      AI Examiner Viva Checkpoint &amp; Pass/Fail Grading
                    </span>
                    <ul className="pl-4 list-disc font-body text-[12px] text-light-on-surface-variant">
                      {(station.vivaPrompts ?? ['State your provisional diagnosis and urgent red flags.', 'Outline your safe Australian management plan.']).map((vp) => (
                        <li key={vp}>{vp}</li>
                      ))}
                    </ul>
                    <textarea
                      rows={3}
                      value={vivaAnswer}
                      onChange={(e) => setVivaAnswer(e.target.value)}
                      placeholder="Type (or dictate via mic) your provisional diagnosis, red flags & Australian management plan..."
                      className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const text = `${vivaAnswer} ${messages.filter((m) => m.role === 'candidate').map((m) => m.text).join(' ')}`.toLowerCase();
                        const hasWords = text.trim().length > 12;
                        const approach = Math.min(7, 3 + (messages.filter((m) => m.role === 'candidate').length >= 2 ? 2 : 0) + (hasWords ? 1 : 0));
                        const communication = Math.min(7, 3 + (text.includes('sorry') || text.includes('understand') || text.includes('worried') || text.includes('explain') ? 2 : 1) + (hasWords ? 1 : 0));
                        const diagnosis = Math.min(7, 3 + (station.title.toLowerCase().split(/\W+/).some((w) => w.length > 4 && text.includes(w)) ? 2 : 0) + (checkedCount > 0 ? 1 : 0));
                        const safety = Math.min(7, 2 + (text.includes('red flag') || text.includes('urgent') || text.includes('emergency') || text.includes('safety') || text.includes('000') || text.includes('ed') ? 3 : 1));
                        const management = Math.min(7, 3 + (text.includes('plan') || text.includes('refer') || text.includes('follow') || text.includes('etg') || text.includes('adrenaline') || text.includes('antibiotic') || text.includes('ecg') ? 2 : 1));
                        const avg = Math.round((approach + communication + diagnosis + safety + management) / 5);
                        setVivaFeedback({
                          scoreOutOf7: avg,
                          passed: avg >= 4,
                          approach,
                          communication,
                          diagnosis,
                          safety,
                          management,
                          missedErrors: station.commonErrors ?? ['Ensure explicit red-flag safety-netting & follow-up timeline.'],
                        });
                      }}
                      className="w-fit px-3.5 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
                    >
                      Grade My Performance
                    </button>

                    {vivaFeedback && (
                      <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-label text-label-sm ${vivaFeedback.passed ? 'text-light-primary' : 'text-light-error'}`}>
                            {vivaFeedback.passed ? 'PASS' : 'NEEDS REVIEW'} · {vivaFeedback.scoreOutOf7}/7 Global Estimate
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 font-mono text-[11px]">
                          <span className="p-1.5 rounded bg-light-surface-container-low">Approach: {vivaFeedback.approach}/7</span>
                          <span className="p-1.5 rounded bg-light-surface-container-low">Comm: {vivaFeedback.communication}/7</span>
                          <span className="p-1.5 rounded bg-light-surface-container-low">Dx: {vivaFeedback.diagnosis}/7</span>
                          <span className="p-1.5 rounded bg-light-surface-container-low">Safety: {vivaFeedback.safety}/7</span>
                          <span className="p-1.5 rounded bg-light-surface-container-low">Mgmt: {vivaFeedback.management}/7</span>
                        </div>
                        <p className="font-body text-[12px] text-light-on-surface-variant">
                          <strong>Watch out for:</strong> {vivaFeedback.missedErrors.join(' · ')}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Station AI Video Debrief Player */}
                  <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-2">
                    <span className="font-label text-label-sm text-light-primary">
                      AI Video Debrief (Offline Downloadable)
                    </span>
                    <VideoExplainerPlayer
                      videoId={`vid-osce-${station.id}`}
                      title={`Station ${station.stationNumber}: ${station.title}`}
                      subject={station.discipline ?? 'Medicine'}
                      sourceType="osce"
                      sourceId={station.id}
                      chapters={buildOsceExplainerChapters(station)}
                      defaultCaptions={captionsOn}
                      onSaveCustomNote={onSaveCustomNote}
                    />
                  </div>

                  {onSaveCustomNote && (
                    <div className="pt-gutter-xs flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setShowStationNote((o) => !o)}
                        className="w-fit font-label text-label-sm text-light-secondary hover:underline"
                      >
                        {showStationNote ? 'Hide Station Note Editor' : '+ Add Station Note to Revision Vault'}
                      </button>
                      {showStationNote && (
                        <NoteEditor
                          initialTitle={`OSCE Station ${station.stationNumber}: ${station.patientName}`}
                          initialSubject={station.discipline ?? 'Medicine'}
                          initialTags={['osce', (station.category ?? 'clinical').toLowerCase()]}
                          sourceType="osce"
                          sourceId={station.id}
                          onSave={(draft) => {
                            onSaveCustomNote(draft);
                            setShowStationNote(false);
                          }}
                          onCancel={() => setShowStationNote(false)}
                        />
                      )}
                    </div>
                  )}
                </article>
              )}
            </section>

            {/* Right Column: Voice + Text Consultation */}
            <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-title text-title-md text-light-on-surface">
                    {station.patientName} — Simulated Patient
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Voice + Text Consultation
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={patientVoiceOn}
                    onClick={() => {
                      const next = !patientVoiceOn;
                      setPatientVoiceOn(next);
                      if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                        try {
                          window.speechSynthesis.cancel();
                        } catch {
                          // ignore
                        }
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-full border font-label text-label-sm whitespace-nowrap ${
                      patientVoiceOn
                        ? 'bg-light-secondary-container border-light-primary text-light-on-secondary-container'
                        : 'border-light-outline-variant text-light-on-surface-variant'
                    }`}
                  >
                    {patientVoiceOn ? 'Patient Voice On' : 'Patient Muted'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={voiceActive}
                    onClick={handleToggleVoice}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-sm transition-colors duration-state-change whitespace-nowrap ${
                      voiceActive
                        ? 'bg-light-secondary text-light-on-secondary'
                        : 'bg-light-secondary-container text-light-on-secondary-container hover:bg-light-secondary hover:text-light-on-secondary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {voiceActive ? 'mic_off' : 'mic'}
                    </span>
                    <span>{voiceActive ? 'Listening...' : 'Voice Ready'}</span>
                  </button>
                </div>
              </header>

              {voiceNote && (
                <p className="font-body text-body-sm text-light-on-surface-variant bg-light-surface-container-low rounded px-gutter-md py-gutter-xs">
                  {voiceNote}
                </p>
              )}

              <div className="flex flex-col gap-gutter-sm min-h-64 max-h-96 overflow-y-auto pr-gutter-xs">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded p-gutter-md flex flex-col gap-gutter-xs ${
                      msg.role === 'candidate'
                        ? 'bg-light-surface-container-low ml-8'
                        : 'bg-light-secondary-container/40 mr-8'
                    }`}
                  >
                    <span
                      className={`font-label text-label-sm ${
                        msg.role === 'candidate' ? 'text-light-primary' : 'text-light-secondary'
                      }`}
                    >
                      {msg.sender}
                    </span>
                    <p
                      className={`font-body text-body-md text-light-on-surface ${
                        msg.role === 'patient' ? 'italic' : ''
                      }`}
                    >
                      {msg.text}
                    </p>
                  </div>
                ))}

                {sending && (
                  <div className="bg-light-surface-container-low rounded p-gutter-md mr-8 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-secondary">
                      {station.patientName}
                    </span>
                    <p className="font-body text-body-sm italic text-light-on-surface-variant">
                      Responding...
                    </p>
                  </div>
                )}
                <div ref={transcriptEndRef} />
              </div>

              {chatError ? (
                <p
                  role="alert"
                  className="font-body text-body-sm text-light-error bg-light-error-container/50 rounded px-gutter-md py-gutter-sm"
                >
                  {chatError}
                </p>
              ) : (
                aiUnavailableReason && (
                  <p className="font-body text-body-sm text-light-on-surface-variant bg-light-surface-container-low border border-light-outline-variant rounded px-gutter-md py-gutter-sm">
                    {aiUnavailableReason}
                  </p>
                )
              )}

              <form
                onSubmit={handleSend}
                className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant"
              >
                <label className="sr-only" htmlFor="osce-input">
                  Ask the patient a question
                </label>
                <input
                  id="osce-input"
                  type="text"
                  value={input}
                  disabled={sending}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={station.placeholder}
                  className="flex-1 rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-2 focus:ring-light-secondary/20 focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change shrink-0 disabled:opacity-50"
                >
                  <span>{sending ? 'Sending...' : 'Send'}</span>
                </button>
              </form>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
