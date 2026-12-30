import type { AmcSubject, EnrichedMcqQuestion, OsceStation, SavedVideoMeta } from '../types';

export interface VideoChapter {
  index: number;
  title: string;
  subtitle: string;
  narration: string;
  bullets: string[];
  accent: string;
}

const DB_NAME = 'amc_masterflo_video_vault_v1';
const STORE_VIDEOS = 'videos';
const STORE_META = 'meta';

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        db.createObjectStore(STORE_VIDEOS);
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open Video Vault'));
  });
}

export async function saveVideoToVault(meta: SavedVideoMeta, blob: Blob): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_VIDEOS, STORE_META], 'readwrite');
    tx.objectStore(STORE_VIDEOS).put(blob, meta.id);
    tx.objectStore(STORE_META).put(meta);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save video'));
  });
}

export async function listSavedVideos(): Promise<SavedVideoMeta[]> {
  try {
    const db = await openVaultDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).getAll();
      req.onsuccess = () => {
        const list = (req.result as SavedVideoMeta[]) ?? [];
        list.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
        resolve(list);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read saved videos'));
    });
  } catch {
    return [];
  }
}

export async function getSavedVideoBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openVaultDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_VIDEOS).get(id);
      req.onsuccess = () => resolve((req.result as Blob) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Failed to read video blob'));
    });
  } catch {
    return null;
  }
}

export async function deleteSavedVideo(id: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_VIDEOS, STORE_META], 'readwrite');
    tx.objectStore(STORE_VIDEOS).delete(id);
    tx.objectStore(STORE_META).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete video'));
  });
}

export function buildMcqExplainerChapters(q: EnrichedMcqQuestion): VideoChapter[] {
  const correctOpt = q.options.find((o) => o.letter === q.correctOption);
  const distractors = q.rationalePoints.slice(0, 4);
  const answerSummary = correctOpt?.text ?? `Option ${q.correctOption}`;
  const shortTitle = q.rationaleTitle || `${q.specialty} — ${q.pattern}`;

  return [
    {
      index: 0,
      title: `1. Why Option ${q.correctOption} Is Right`,
      subtitle: `${q.citation.name} (${q.citation.year || '2025/26'})`,
      narration: `The correct answer is Option ${q.correctOption}: ${answerSummary}. Here is the exact reason: ${q.rationaleBody}`,
      bullets: [
        `BEST ANSWER: Option ${q.correctOption} — ${answerSummary}`,
        shortTitle,
        q.rationaleBody.slice(0, 155) + (q.rationaleBody.length > 155 ? '…' : ''),
      ],
      accent: '#166534',
    },
    {
      index: 1,
      title: '2. Core Concept & Clinical Reasoning',
      subtitle: `${q.subject} · ${q.specialty} · High-Yield Rule`,
      narration: `The core concept being tested is: ${q.learningObjective}. Always remember: ${q.keyLearningPoint}. Watch out for the classic exam trap: ${q.commonTrap}.`,
      bullets: [
        `Concept: ${q.learningObjective}`,
        `Key rule: ${q.keyLearningPoint}`,
        `Exam trap to avoid: ${q.commonTrap.slice(0, 135)}`,
      ],
      accent: '#006b5f',
    },
    {
      index: 2,
      title: '3. Why the Other Options Fail',
      subtitle: 'Fast Distractor Elimination',
      narration:
        distractors.length > 0
          ? `Let's rule out each wrong option directly. ${distractors
              .map((d) => `${d.drugOrOption} is wrong because it ${d.explanation}`)
              .join(' ')}`
          : `The other choices are wrong because they delay first-line Australian management, miss urgent red flags, or reflect outdated overseas pathways instead of ${q.citation.name}.`,
      bullets:
        distractors.length > 0
          ? distractors.map((d) => `✗ ${d.drugOrOption}: ${d.explanation.slice(0, 110)}`)
          : [
              '✗ Delays urgent first-line diagnosis or stabilisation.',
              `✗ Contradicts current ${q.citation.name} pathway.`,
            ],
      accent: '#9f1239',
    },
    {
      index: 3,
      title: '4. Exam-Day Takeaway & AU Guideline',
      subtitle: q.recallMeta ? `Repeat Theme (${q.recallMeta.examMonth})` : `${q.difficulty} · ${q.pattern}`,
      narration: `To lock this in for exam day: ${q.keyLearningPoint}. ${
        q.recallMeta?.blueBookUpdateNote
          ? `Important Australian update: ${q.recallMeta.blueBookUpdateNote}.`
          : `Anchor your choice to ${q.citation.name} using Australian SI units and first-line pathways.`
      }`,
      bullets: [
        `Anchor: ${q.citation.name} (${q.citation.year || '2025/26'})`,
        `Lock-in rule: ${q.keyLearningPoint}`,
        q.recallMeta?.blueBookUpdateNote
          ? `Update: ${q.recallMeta.blueBookUpdateNote}`
          : 'Use Australian SI units (mmol/L) & local first-line care.',
      ],
      accent: '#1f7a8c',
    },
  ];
}

export function buildOsceExplainerChapters(station: OsceStation): VideoChapter[] {
  const checklist = station.rubricChecklist ?? station.tasks;
  const errors = station.commonErrors ?? ['Missing red-flag screen', 'Jargon-heavy explanation'];

  return [
    {
      index: 0,
      title: '1. What the Examiner Actually Wants',
      subtitle: `Station ${station.stationNumber} · ${station.discipline ?? 'Medicine'}`,
      narration: `Skip re-reading the door card — here is what scores marks in Station ${station.stationNumber}, ${station.title}. ${station.markingGuideTitle}. Focus squarely on: ${station.tasks.slice(0, 3).join(', ')}.`,
      bullets: [
        `Goal: ${station.markingGuideTitle}`,
        ...station.tasks.slice(0, 3),
      ],
      accent: '#006b5f',
    },
    {
      index: 1,
      title: '2. Winning Consultation Sequence',
      subtitle: station.category ?? 'Clinical Approach',
      narration: `Run your consultation in this order: ${checklist.slice(0, 4).join('. ')}.`,
      bullets: checklist.slice(0, 4).map((c, idx) => `${idx + 1}. ${c}`),
      accent: '#1f7a8c',
    },
    {
      index: 2,
      title: '3. Model Australian Management Plan',
      subtitle: 'Pass ≥ 4/7 Global Rating',
      narration: `${station.modelConsultation ?? station.markingGuideBody}`,
      bullets: [
        station.modelConsultation ?? station.markingGuideBody,
        ...checklist.slice(0, 2).map((c) => `✓ ${c}`),
      ],
      accent: '#166534',
    },
    {
      index: 3,
      title: '4. Critical Errors That Cost a Pass',
      subtitle: 'Avoid Falling Below 4/7',
      narration: `Candidates fail this station when they make these exact mistakes: ${errors.join('. ')}.`,
      bullets: errors.map((e) => `✗ ${e}`),
      accent: '#9f1239',
    },
  ];
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const words = text.split(/\s+/);
  let line = '';
  let lines = 0;
  let curY = y;

  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
      lines += 1;
      if (lines >= maxLines - 1) {
        const remaining = [line, ...words.slice(i + 1)].join(' ');
        const clipped = remaining.length > 90 ? `${remaining.slice(0, 87)}...` : remaining;
        ctx.fillText(clipped, x, curY);
        return curY + lineHeight;
      }
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

export function drawSlideFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  chapter: VideoChapter,
  title: string,
  subject: AmcSubject,
  progress: number,
  showCaptions: boolean,
  tick: number
): void {
  // Deep clinical navy/teal background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0c1f21');
  bg.addColorStop(1, '#133134');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < width; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }

  // Top header ribbon
  ctx.fillStyle = chapter.accent;
  ctx.fillRect(0, 0, width, 6);

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`AMC MASTERFLO · ${subject.toUpperCase()} · CHAPTER ${chapter.index + 1}/4`, 28, 34);

  // Presenter avatar circle on right
  const ax = width - 64;
  const ay = 68;
  ctx.beginPath();
  ctx.arc(ax, ay, 24, 0, Math.PI * 2);
  ctx.fillStyle = chapter.accent;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DR', ax, ay + 5);
  ctx.textAlign = 'left';

  // Animated voice waveform bars under avatar
  for (let b = 0; b < 5; b++) {
    const bh = 5 + Math.abs(Math.sin(tick * 0.14 + b * 0.9)) * 14;
    ctx.fillStyle = 'rgba(134, 239, 172, 0.85)';
    ctx.fillRect(ax - 18 + b * 8, ay + 38 - bh / 2, 4, bh);
  }

  // Main slide title
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px system-ui, sans-serif';
  wrapCanvasText(ctx, chapter.title, 28, 72, width - 150, 30, 2);

  ctx.fillStyle = '#99f6e4';
  ctx.font = '500 14px system-ui, sans-serif';
  ctx.fillText(chapter.subtitle, 28, 120);

  // Divider
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(28, 134, width - 130, 1);

  // Clinical bullet card area
  let by = 166;
  ctx.font = '400 15px system-ui, sans-serif';
  chapter.bullets.slice(0, 4).forEach((bullet, idx) => {
    const cardAlpha = progress >= idx * 0.12 ? 1 : 0.45;
    ctx.fillStyle = `rgba(255,255,255,${0.08 * cardAlpha})`;
    ctx.beginPath();
    ctx.roundRect(28, by - 20, width - 56, 48, 8);
    ctx.fill();

    ctx.fillStyle = `rgba(240,253,250,${cardAlpha})`;
    wrapCanvasText(ctx, bullet, 42, by + 2, width - 86, 19, 2);
    by += 58;
  });

  // Caption strip
  if (showCaptions) {
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.fillRect(0, height - 66, width, 56);
    ctx.fillStyle = '#fefce8';
    ctx.font = '500 13px system-ui, sans-serif';
    wrapCanvasText(ctx, chapter.narration, 20, height - 42, width - 40, 18, 2);
  }

  // Bottom progress bar
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, height - 8, width, 8);
  ctx.fillStyle = '#2dd4bf';
  ctx.fillRect(0, height - 8, Math.max(0, Math.min(1, progress)) * width, 8);

  // Subtle watermark title bottom right above bar
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '500 11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(title.slice(0, 56), width - 14, height - 16);
  ctx.textAlign = 'left';
}

/**
 * Renders all 4 structured chapters into a real downloadable copyright-free `.webm` video blob
 * using HTML5 Canvas + MediaRecorder (offline-safe, zero server cost).
 */
export async function generateExplainerWebm(
  chapters: VideoChapter[],
  title: string,
  subject: AmcSubject,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  const stream = canvas.captureStream(24);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('MediaRecorder error'));
  });

  recorder.start();

  // Render ~2.2s per chapter (fast ~9s downloadable summary reel with all 4 chapters)
  const framesPerChapter = 44;
  const totalFrames = chapters.length * framesPerChapter;
  let frame = 0;

  for (let ci = 0; ci < chapters.length; ci++) {
    for (let fi = 0; fi < framesPerChapter; fi++) {
      const localProgress = (fi + 1) / framesPerChapter;
      drawSlideFrame(
        ctx,
        canvas.width,
        canvas.height,
        chapters[ci],
        title,
        subject,
        localProgress,
        true,
        frame
      );
      frame += 1;
      onProgress?.(Math.round((frame / totalFrames) * 100));
      await new Promise((r) => setTimeout(r, 42));
    }
  }

  recorder.stop();
  return done;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
