import { useEffect, useMemo, useRef, useState } from 'react';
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

  const activeChapter = chapters[chapterIdx] ?? chapters[0];

  const speakChapter = useMemo(() => {
    return (chap: VideoChapter) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        if (!voiceEnabled) return;
        const utter = new SpeechSynthesisUtterance(`${chap.title}. ${chap.narration}`);
        utter.lang = 'en-AU';
        utter.rate = rate;
        utter.onend = () => {
          setChapterIdx((prev) => {
            if (prev + 1 < chapters.length) {
              setProgress(0);
              return prev + 1;
            }
            setPlaying(false);
            setProgress(1);
            return prev;
          });
        };
        window.speechSynthesis.speak(utter);
      } catch {
        // Browser speech synthesis optional
      }
    };
  }, [chapters.length, rate, voiceEnabled]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Redraw canvas frame continuously when playing or whenever chapter/caption changes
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

    if (!playing) return;
    const id = window.setInterval(() => {
      tickRef.current += 1;
      setProgress((prev) => {
        const next = prev + 0.012 * rate;
        if (next >= 1) {
          if (!voiceEnabled) {
            setChapterIdx((c) => {
              if (c + 1 < chapters.length) return c + 1;
              setPlaying(false);
              return c;
            });
            return 0;
          }
          return 1;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [activeChapter, captions, chapters.length, playing, progress, rate, subject, title, voiceEnabled]);

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    } else {
      setPlaying(true);
      if (activeChapter) speakChapter(activeChapter);
    }
  };

  const handleSelectChapter = (idx: number) => {
    setChapterIdx(idx);
    setProgress(0.1);
    if (playing && chapters[idx]) {
      speakChapter(chapters[idx]);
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
      {/* Canvas Video Viewport */}
      <div className="relative bg-[#0c1f21]">
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          className="w-full h-auto block aspect-video"
          aria-label={`AI Video Explanation: ${title}`}
        />
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={playing ? 'Pause video explanation' : 'Play video explanation'}
          className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm shadow hover:opacity-95"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {playing ? 'pause' : 'play_arrow'}
          </span>
          <span>{playing ? 'Pause' : 'Play Explainer'}</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="px-gutter-md py-gutter-sm border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2 bg-light-surface-container-lowest">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCaptions((c) => !c)}
            className={`px-2.5 py-1 rounded border font-label text-label-sm ${
              captions
                ? 'bg-light-secondary-container text-light-on-secondary-container border-light-primary'
                : 'border-light-outline-variant text-light-on-surface-variant'
            }`}
          >
            CC {captions ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`px-2.5 py-1 rounded border font-label text-label-sm ${
              voiceEnabled
                ? 'bg-light-secondary-container text-light-on-secondary-container border-light-primary'
                : 'border-light-outline-variant text-light-on-surface-variant'
            }`}
          >
            {voiceEnabled ? 'Voice AU On' : 'Muted'}
          </button>
          <select
            aria-label="Playback speed"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="px-2 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface"
          >
            <option value={0.85}>0.85×</option>
            <option value={1}>1×</option>
            <option value={1.25}>1.25×</option>
            <option value={1.5}>1.5×</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSaveCustomNote && (
            <button
              type="button"
              onClick={() => setShowNoteBox((o) => !o)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low"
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
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              download
            </span>
            <span>{exporting ? `Rendering ${exportPct}%` : 'Download Video'}</span>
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
            placeholder="Write a personal clinical pearl from this video explanation..."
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
