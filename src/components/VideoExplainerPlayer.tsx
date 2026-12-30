import { useCallback, useEffect, useRef, useState } from 'react';
import {
  drawSlideFrame,
  generateExplainerWebm,
  saveVideoToVault,
  triggerBlobDownload,
  type VideoChapter,
} from '../lib/videoVault';
import type { AmcSubject, NoteHighlightColor, SavedVideoMeta } from '../types';

interface VideoExplainerPlayerProps {
  videoId: string;
  title: string;
  subject: AmcSubject;
  sourceType: 'question' | 'osce';
  sourceId: string;
  chapters: VideoChapter[];
  defaultCaptions?: boolean;
  onSaveCustomNote?: (note: {
    title: string;
    subject: AmcSubject;
    sourceType: 'video';
    sourceId: string;
    tags: string[];
    color: NoteHighlightColor;
    body: string;
  }) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;

function pickAustralianVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-au') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
    null
  );
}

export function VideoExplainerPlayer({
  videoId,
  title,
  subject,
  sourceType,
  sourceId,
  chapters,
  defaultCaptions = true,
  onSaveCustomNote,
}: VideoExplainerPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0.25);
  const [captions, setCaptions] = useState(defaultCaptions);
  const [rate, setRate] = useState<number>(1);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [noteBody, setNoteBody] = useState('');

  const tickRef = useRef(0);
  const progressRef = useRef(0.25);
  const chapterIdxRef = useRef(0);
  const rateRef = useRef(1);
  const voiceEnabledRef = useRef(true);
  const playingRef = useRef(false);
  const utterIdRef = useRef(0);

  progressRef.current = progress;
  chapterIdxRef.current = chapterIdx;
  rateRef.current = rate;
  voiceEnabledRef.current = voiceEnabled;
  playingRef.current = playing;

  const activeChapter = chapters[chapterIdx] ?? chapters[0];

  const stopSpeech = useCallback(() => {
    utterIdRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cancellation errors
      }
    }
  }, []);

  const speakChapter = useCallback(
    (chap: VideoChapter, playbackRate: number, startFraction = 0) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        if (!voiceEnabledRef.current) return;

        const fullText = `${chap.title}. ${chap.narration}`;
        const words = fullText.split(/\s+/);
        const startIdx =
          startFraction > 0.05 && startFraction < 0.92
            ? Math.min(words.length - 1, Math.floor(words.length * startFraction))
            : 0;
        const textToSpeak = words.slice(startIdx).join(' ');
        if (!textToSpeak) return;

        const myUtterId = ++utterIdRef.current;
        const utter = new SpeechSynthesisUtterance(textToSpeak);
        const voice = pickAustralianVoice();
        if (voice) utter.voice = voice;
        utter.lang = voice?.lang || 'en-AU';
        utter.rate = playbackRate;

        utter.onend = () => {
          // Ignore stale callbacks from cancelled utterances (e.g., speed change)
          if (utterIdRef.current !== myUtterId || !playingRef.current) return;
          const nextIdx = chapterIdxRef.current + 1;
          if (nextIdx < chapters.length) {
            setChapterIdx(nextIdx);
            setProgress(0);
            const nextChap = chapters[nextIdx];
            if (nextChap) {
              speakChapter(nextChap, rateRef.current, 0);
            }
          } else {
            setPlaying(false);
            setProgress(1);
          }
        };

        window.speechSynthesis.speak(utter);
      } catch {
        // Browser speech synthesis is optional
      }
    },
    [chapters]
  );

  // Stop speech when unmounting or switching video
  useEffect(() => {
    setChapterIdx(0);
    setPlaying(false);
    setProgress(0.25);
    setStatusMsg(null);
    return () => {
      stopSpeech();
    };
  }, [stopSpeech, videoId]);

  // Draw current slide whenever state changes (no timer restart churn!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeChapter) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawSlideFrame(
      ctx,
      canvas.width,
      canvas.height,
      activeChapter,
      title,
      subject,
      progress,
      captions,
      tickRef.current
    );
  }, [activeChapter, captions, progress, subject, title]);

  // Smooth playback progress ticker keyed cleanly without depending on `progress`
  useEffect(() => {
    if (!playing) return;
    const speechAvailable =
      typeof window !== 'undefined' && 'speechSynthesis' in window && voiceEnabled;

    const id = window.setInterval(() => {
      tickRef.current += 1;
      setProgress((prev) => {
        // ~12s per chapter at 1x speed (scales cleanly with selected rate)
        const next = prev + 0.0085 * rateRef.current;
        if (next >= 1) {
          if (!speechAvailable) {
            const nextIdx = chapterIdxRef.current + 1;
            if (nextIdx < chapters.length) {
              setChapterIdx(nextIdx);
              return 0;
            }
            setPlaying(false);
            return 1;
          }
          return 0.99;
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(id);
  }, [chapters.length, playing, rate, voiceEnabled]);

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
      stopSpeech();
    } else {
      const startFraction = progressRef.current >= 0.98 ? 0 : progressRef.current;
      if (progressRef.current >= 0.98) {
        setChapterIdx(0);
        setProgress(0);
      }
      setPlaying(true);
      const targetChap = progressRef.current >= 0.98 ? chapters[0] : activeChapter;
      if (targetChap && voiceEnabledRef.current) {
        speakChapter(targetChap, rateRef.current, progressRef.current >= 0.98 ? 0 : startFraction);
      }
    }
  };

  const handleSelectChapter = (idx: number) => {
    setChapterIdx(idx);
    setProgress(0.05);
    if (playing && chapters[idx] && voiceEnabledRef.current) {
      speakChapter(chapters[idx], rateRef.current, 0);
    }
  };

  const handleSpeedChange = (nextRate: number) => {
    setRate(nextRate);
    rateRef.current = nextRate;
    setStatusMsg(`Playback speed set to ${nextRate}×.`);
    // Immediately restart in-flight SpeechSynthesisUtterance at the new speed from current position
    if (playingRef.current && voiceEnabledRef.current && activeChapter) {
      speakChapter(activeChapter, nextRate, progressRef.current);
    }
  };

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    voiceEnabledRef.current = next;
    if (!next) {
      stopSpeech();
      setStatusMsg('Narration muted — visual slides continue playing.');
    } else if (playingRef.current && activeChapter) {
      speakChapter(activeChapter, rateRef.current, progressRef.current);
      setStatusMsg('Australian narration resumed.');
    }
  };

  const handleDownloadAndSave = async () => {
    try {
      setExporting(true);
      setExportPct(0);
      setStatusMsg('Rendering 4-chapter explainer video...');
      const blob = await generateExplainerWebm(chapters, title, subject, setExportPct);
      const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
      triggerBlobDownload(blob, `${safeName}-amc-explainer.webm`);

      const meta: SavedVideoMeta = {
        id: videoId,
        title,
        subject,
        sourceType,
        sourceId,
        durationSec: 90,
        sizeBytes: blob.size,
        savedAt: new Date().toISOString(),
        chapters: chapters.map((c) => ({ title: c.title, summary: c.subtitle })),
      };
      await saveVideoToVault(meta, blob);
      setStatusMsg('Downloaded (.webm) & saved offline in Revision Vault.');
    } catch {
      setStatusMsg('Saved script ready — browser could not export .webm in this context.');
    } finally {
      setExporting(false);
    }
  };

  const handleQuickSaveNote = () => {
    if (!noteBody.trim() || !onSaveCustomNote) return;
    onSaveCustomNote({
      title: `Video Note: ${title}`,
      subject,
      sourceType: 'video',
      sourceId: videoId,
      tags: ['video-explainer', subject.toLowerCase()],
      color: 'teal',
      body: noteBody.trim(),
    });
    setNoteBody('');
    setShowNoteBox(false);
    setStatusMsg('Note saved to Revision Vault.');
  };

  return (
    <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md overflow-hidden flex flex-col">
      {/* Canvas Video Viewport — unobstructed so closed captions are always crisp and readable */}
      <div className="relative bg-[#0c1f21]">
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          onClick={handleTogglePlay}
          className="w-full h-auto block aspect-video cursor-pointer"
          aria-label={`Narrated Slide Explainer: ${title}. Click to ${playing ? 'pause' : 'play'}.`}
        />
        {!playing && (
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label="Play explainer"
            className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-light-primary/90 text-light-on-primary shadow-lg flex items-center justify-center hover:bg-light-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[34px] ml-0.5" aria-hidden="true">
              play_arrow
            </span>
          </button>
        )}
      </div>

      {/* Controls Bar — Play/Pause lives cleanly here instead of overlapping captions */}
      <div className="px-gutter-md py-gutter-sm border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2 bg-light-surface-container-lowest">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={playing ? 'Pause explainer' : 'Play explainer'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm hover:opacity-95 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {playing ? 'pause' : 'play_arrow'}
            </span>
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => setCaptions((c) => !c)}
            className={`px-2.5 py-1 rounded border font-label text-label-sm whitespace-nowrap ${
              captions
                ? 'bg-light-secondary-container text-light-on-secondary-container border-light-primary'
                : 'border-light-outline-variant text-light-on-surface-variant'
            }`}
          >
            CC {captions ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={handleToggleVoice}
            className={`px-2.5 py-1 rounded border font-label text-label-sm whitespace-nowrap ${
              voiceEnabled
                ? 'bg-light-secondary-container text-light-on-secondary-container border-light-primary'
                : 'border-light-outline-variant text-light-on-surface-variant'
            }`}
          >
            {voiceEnabled ? 'Voice AU On' : 'Muted'}
          </button>
          <label className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant">
            <span className="sr-only">Playback speed</span>
            <select
              aria-label="Playback speed"
              value={rate}
              onChange={(e) => handleSpeedChange(Number(e.target.value))}
              className="px-2 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface"
            >
              {SPEED_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}×
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 pr-1">
          {onSaveCustomNote && (
            <button
              type="button"
              onClick={() => setShowNoteBox((o) => !o)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                edit_note
              </span>
              <span>Make Note</span>
            </button>
          )}
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleDownloadAndSave()}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-60 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              download
            </span>
            <span>{exporting ? `Rendering ${exportPct}%` : 'Download WebM'}</span>
          </button>
        </div>
      </div>

      {/* Chapter Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 p-gutter-sm bg-light-surface-container-low">
        {chapters.map((chap, idx) => (
          <button
            key={chap.title}
            type="button"
            onClick={() => handleSelectChapter(idx)}
            className={`text-left px-2.5 py-2 rounded border transition-colors ${
              chapterIdx === idx
                ? 'bg-light-surface-container-lowest border-light-primary text-light-primary'
                : 'border-transparent hover:bg-light-surface-container-lowest text-light-on-surface-variant'
            }`}
          >
            <p className="font-label text-label-sm truncate">{chap.title}</p>
            <p className="font-body text-[11px] truncate opacity-80">{chap.subtitle}</p>
          </button>
        ))}
      </div>

      {showNoteBox && onSaveCustomNote && (
        <div className="px-gutter-md py-gutter-sm border-t border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-2">
          <textarea
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            rows={2}
            placeholder="Write a personal clinical pearl from this narrated explainer..."
            className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low font-body text-body-sm text-light-on-surface"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNoteBox(false)}
              className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleQuickSaveNote}
              className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              Save to Vault
            </button>
          </div>
        </div>
      )}

      {statusMsg && (
        <p className="px-gutter-md py-2 font-body text-body-sm text-light-primary bg-light-surface-container-lowest border-t border-light-outline-variant">
          {statusMsg}
        </p>
      )}
    </div>
  );
}
