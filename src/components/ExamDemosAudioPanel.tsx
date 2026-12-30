import { useCallback, useEffect, useRef, useState } from 'react';

interface ExamTrack {
  id: string;
  title: string;
  durationLabel: string;
  category: string;
  openingScript: string;
  steps: string[];
  criticalError: string;
}

const EXAM_TRACKS: ExamTrack[] = [
  {
    id: 'cvs',
    title: 'Cardiovascular Examination (Talley & O’Connor)',
    durationLabel: '2 min audio',
    category: 'Physical Exam',
    openingScript:
      'Wash hands, introduce yourself, confirm consent, position at 45 degrees with chest exposed. Start from the end of the bed looking for distress, scars, and oxygen. Inspect hands for clubbing, splinter haemorrhages, Osler nodes, Janeway lesions. Check radial pulse rate and rhythm, collapsing pulse, blood pressure, conjunctival pallor, malar flush, and jugular venous pressure at 45 degrees with hepatojugular reflux. Palpate apex beat in the fifth intercostal space mid-clavicular line, heaves and thrills. Auscultate all four valves with bell and diaphragm, leaning forward in expiration for aortic regurgitation and left lateral for mitral stenosis. Finish checking carotid bruits, sacral oedema, lung bases, femoral pulses, and peripheral pitting oedema.',
    steps: [
      'Hand hygiene, WIPE, 45° positioning & end-of-bed inspection',
      'Hands (splinter haemorrhages, clubbing) → radial pulse & radio-radial delay → BP',
      'Eyes (pallor, xanthelasma), mouth (dental hygiene, central cyanosis), JVP + HJR',
      'Precordium: inspect scars, palpate apex/heaves/thrills, auscultate AP, Pulm, Tricuspid, Mitral',
      'Dynamic manoeuvres: left lateral (MS), sit forward full expiration (AR), lung bases & ankle oedema',
    ],
    criticalError: 'Forgetting to palpate carotid pulse while auscultating heart sounds, or omitting peripheral/sacral oedema and BP request.',
  },
  {
    id: 'cranial-nerves',
    title: 'Cranial Nerves II–XII Rapid Screen',
    durationLabel: '2.5 min audio',
    category: 'Neurology',
    openingScript:
      'Begin with optic nerve two: acuity with Snellen chart, visual fields by confrontation, pupillary light reflexes including swinging flashlight test for relative afferent pupillary defect, and fundoscopy. Test nerves three, four, and six with H-pattern eye movements asking about diplopia and checking for nystagmus and ptosis. Nerve five: light touch across ophthalmic, maxillary, and mandibular divisions, corneal reflex conceptually, and masseter clench strength. Nerve seven: raise eyebrows, squeeze eyes shut, puff cheeks, and smile — remembering forehead sparing indicates an upper motor neuron lesion. Nerve eight: whispered voice test, Rinne and Weber tests with 512 Hertz tuning fork. Nerves nine and ten: palate rise and gag/cough assessment. Nerve eleven: trapezius shrug and sternocleidomastoid turn against resistance. Nerve twelve: tongue inspection for fasciculations and protrusion for deviation towards the weak side.',
    steps: [
      'CN II: Acuity, Fields, Pupils (RAPD), Fundoscopy',
      'CN III/IV/VI: H-pattern eye movements, diplopia, ptosis, nystagmus',
      'CN V: V1–V3 sensation + mastication muscles (jaw clench)',
      'CN VII: Forehead wrinkle (distinguishes UMN stroke vs LMN Bell palsy!), eyes shut, smile',
      'CN VIII–XII: Rinne/Weber (512 Hz), palate & swallow, shoulder shrug/SCM, tongue deviation',
    ],
    criticalError: 'Missing forehead sparing when differentiating Bell palsy (LMN) from acute stroke (UMN), or forgetting to offer fundoscopy.',
  },
  {
    id: 'shoulder',
    title: 'Shoulder Examination (Rotator Cuff & Impingement)',
    durationLabel: '1.5 min audio',
    category: 'Orthopaedics',
    openingScript:
      'Expose both shoulders and use Look, Feel, Move, Special Tests. Look from front, side, and behind for wasting of supraspinatus or infraspinatus, swelling, winging of scapula. Feel sternoclavicular joint, clavicle, acromioclavicular joint, subacromial space, and bicipital groove. Move actively then passively: flexion, extension, abduction watching for a painful arc between sixty and one hundred twenty degrees, external rotation, and internal rotation behind the back. Special tests: Empty Can (Jobe) for supraspinatus tear, Hawkins-Kennedy and Neer tests for impingement, and scarf test for acromioclavicular arthritis. Always screen cervical spine above and distal neurovascular status.',
    steps: [
      'Look (front, side, back): deltoid/supraspinatus wasting, winging, deformity',
      'Feel: SC joint, clavicle, AC joint, bicipital groove, greater tuberosity',
      'Move: active then passive (painful arc 60–120° = subacromial impingement)',
      'Special tests: Empty Can (supraspinatus), Hawkins-Kennedy / Neer, Scarf (AC joint)',
      'Always clear C-spine and check distal radial/axillary nerve sensation',
    ],
    criticalError: 'Skipping cervical spine screening or confusing painful arc (60–120°) with AC joint arc (160–180°).',
  },
  {
    id: 'obs-abdo',
    title: 'Obstetric Abdominal Examination (RANZCOG)',
    durationLabel: '2 min audio',
    category: 'Obstetrics',
    openingScript:
      'Confirm gestational age, ask patient to empty bladder, obtain verbal consent, and offer a chaperone. Position semi-recumbent with a left lateral tilt wedge to avoid aortocaval compression. Inspect abdomen for striae, scars including Pfannenstiel, fetal movements, and contour. Measure symphysis-fundal height from the upper border of the pubic symphysis to the uterine fundus using the non-numbered side of the tape first, comparing to gestational age in centimetres. Perform Leopold manoeuvres: fundal grip, lateral grips to identify fetal back, and Pawlik or pelvic grip for presenting part and engagement in fifths palpable above the brim. Finish by offering to auscultate fetal heart rate with a Doppler and checking maternal blood pressure and oedema.',
    steps: [
      'Consent, chaperone, empty bladder, 15° left lateral tilt (prevent supine hypotension)',
      'Inspect contour, scars, fetal movement & measure SFH (tape upside down → flip to read)',
      'Leopold grips: 1. Fundal, 2. Lateral (back vs limbs), 3. Pelvic/Pawlik (engagement in fifths)',
      'Offer auscultation of fetal heart rate (110–160 bpm) & explain findings gently',
      'Check red flags: reduced fetal movements, PV bleeding, fluid leak, headache/visual change',
    ],
    criticalError: 'Leaving a third-trimester woman flat supine without a wedge, or failing to offer a chaperone.',
  },
  {
    id: 'spikes',
    title: 'Breaking Bad News (SPIKES Protocol)',
    durationLabel: '2 min audio',
    category: 'Communication',
    openingScript:
      'S is Setting: private room, tissues, sit at eye level, phone off, invite a support person. P is Perception: ask what the patient already knows or suspects. I is Invitation: ask how much information they would like today. K is Knowledge: deliver a clear warning shot before plain-language news, pausing after each sentence without jargon. E is Emotions: respond with empathy, validate silence, acknowledge shock using NURSE statements. S is Strategy and Summary: check understanding, outline the immediate next step such as multidisciplinary team meeting, provide written contact details, arrange early follow-up, and check they have a safe way to get home.',
    steps: [
      'S — Setting: privacy, eye level, support person, uninterrupted time',
      'P — Perception: "What is your understanding of why we did these tests?"',
      'I — Invitation: "Would you like me to share the full details today?"',
      'K — Knowledge: warning shot → plain language → pause for silence',
      'E & S — Empathy + Strategy/Summary: validate emotion, clear next step, written info, safe ride home',
    ],
    criticalError: 'Rushing past the warning shot or filling emotional silence with statistics and treatment jargon.',
  },
  {
    id: 'rch-fever',
    title: 'Febrile Child & Sepsis Red-Flag Screen (RCH)',
    durationLabel: '1.5 min audio',
    category: 'Paediatrics',
    openingScript:
      'Immediately assess the Paediatric Assessment Triangle: Appearance, Work of breathing, and Circulation to skin. For infants under three months with fever thirty-eight degrees or higher, escalate for urgent hospital sepsis workup including bloods, urine, and consideration of lumbar puncture. Always ask about fluid intake, wet nappies, immunisation status, recent antibiotics, non-blanching petechial rash, stiff neck, bulging fontanelle, grunting, or parental concern. Avoid alternating ibuprofen and paracetamol routinely, never give aspirin in children, and give crystal-clear written red-flag safety netting before any discharge.',
    steps: [
      'Paediatric Assessment Triangle (Appearance, Work of Breathing, Circulation)',
      'Age <3 months + T ≥38.0°C = urgent ED sepsis evaluation (high risk occult serious bacterial infection)',
      'Hydration (wet nappies, tears, mucous membranes) + immunisations + sick contacts',
      'Meningococcal / red-flag screen: non-blanching rash, lethargy, grunting, bulging fontanelle',
      'Antipyretics treat discomfort (not fever number) + never aspirin (Reye syndrome) + safety net',
    ],
    criticalError: 'Discharging a febrile neonate (<28 days) or well-looking infant <3 months with T ≥38°C without hospital evaluation.',
  },
];

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;

function pickAuVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const list = window.speechSynthesis.getVoices();
  return (
    list.find((v) => v.lang.toLowerCase() === 'en-au') ??
    list.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ??
    list.find((v) => v.lang.toLowerCase().startsWith('en')) ??
    null
  );
}

export function ExamDemosAudioPanel() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [rate, setRate] = useState<number>(1);
  const [status, setStatus] = useState<string | null>(null);

  const utterIdRef = useRef(0);
  const playingRef = useRef(false);
  const rateRef = useRef(1);
  const autoAdvanceRef = useRef(true);
  const idxRef = useRef(0);

  playingRef.current = playing;
  rateRef.current = rate;
  autoAdvanceRef.current = autoAdvance;
  idxRef.current = selectedIdx;

  const activeTrack = EXAM_TRACKS[selectedIdx] ?? EXAM_TRACKS[0];

  const stopAudio = useCallback(() => {
    utterIdRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, []);

  const playTrack = useCallback((idx: number, playbackRate: number) => {
    const track = EXAM_TRACKS[idx];
    if (!track) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setStatus('Audio narration requires a browser with Web Speech support.');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const myId = ++utterIdRef.current;
      const utter = new SpeechSynthesisUtterance(`${track.title}. ${track.openingScript}`);
      const voice = pickAuVoice();
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang || 'en-AU';
      utter.rate = playbackRate;
      utter.onend = () => {
        if (utterIdRef.current !== myId || !playingRef.current) return;
        if (autoAdvanceRef.current && idxRef.current + 1 < EXAM_TRACKS.length) {
          const next = idxRef.current + 1;
          setSelectedIdx(next);
          playTrack(next, rateRef.current);
        } else {
          setPlaying(false);
          setStatus('Audio track finished.');
        }
      };
      setPlaying(true);
      setStatus(`Playing: ${track.title} (${playbackRate}×)`);
      window.speechSynthesis.speak(utter);
    } catch {
      setPlaying(false);
      setStatus('Unable to start browser speech playback.');
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
      stopAudio();
      setStatus('Paused.');
    } else {
      playTrack(selectedIdx, rate);
    }
  };

  const handleSpeedChange = (nextRate: number) => {
    setRate(nextRate);
    rateRef.current = nextRate;
    if (playingRef.current) {
      playTrack(idxRef.current, nextRate);
    } else {
      setStatus(`Speed set to ${nextRate}×.`);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-title text-title-md text-light-on-surface">
            Physical-Exam Walkthroughs &amp; Audio Commute Mode
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Hands-free Australian narrated exam scripts (ideal for driving, walking, or pre-OSCE review) with examiner step checklists.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {playing ? 'pause' : 'headphones'}
            </span>
            <span>{playing ? 'Pause Audio' : 'Play Commute Audio'}</span>
          </button>
          <select
            aria-label="Audio commute speed"
            value={rate}
            onChange={(e) => handleSpeedChange(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface"
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant cursor-pointer">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(e) => setAutoAdvance(e.target.checked)}
              className="accent-light-primary"
            />
            Auto-next
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
        <div className="lg:col-span-5 flex flex-col gap-2">
          {EXAM_TRACKS.map((track, idx) => (
            <button
              key={track.id}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                if (playing) playTrack(idx, rate);
              }}
              className={`text-left p-3 rounded-lg border transition-colors ${
                idx === selectedIdx
                  ? 'bg-light-secondary-container border-light-primary text-light-on-surface'
                  : 'bg-light-surface-container-lowest border-light-outline-variant hover:border-light-primary/50 text-light-on-surface'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-primary">{track.category}</span>
                <span className="font-mono text-[11px] text-light-on-surface-variant">{track.durationLabel}</span>
              </div>
              <p className="font-title text-title-sm mt-0.5">{track.title}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-7 p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-2">
            <h4 className="font-title text-title-md text-light-primary">{activeTrack.title}</h4>
            <span className="font-mono text-[11px] text-light-on-surface-variant">{activeTrack.category}</span>
          </div>

          <ol className="flex flex-col gap-2">
            {activeTrack.steps.map((step, i) => (
              <li key={step} className="flex items-start gap-2.5 font-body text-body-sm text-light-on-surface">
                <span className="w-6 h-6 rounded-full bg-light-primary text-light-on-primary font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div className="p-3 rounded border border-light-error/35 bg-light-error-container/40 font-body text-body-sm text-light-on-surface">
            <strong className="text-light-error">Examiner Critical Pitfall:</strong> {activeTrack.criticalError}
          </div>

          <p className="font-body text-[12px] text-light-on-surface-variant italic">
            Transcript preview: {activeTrack.openingScript}
          </p>

          {status && (
            <p className="font-mono text-[11px] text-light-primary border-t border-light-outline-variant pt-2">
              {status}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
