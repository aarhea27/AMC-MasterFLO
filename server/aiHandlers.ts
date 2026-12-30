import { GoogleGenAI } from '@google/genai';
import { REFERENCE_BOOKS } from '../src/data/books.ts';
import { OSCE_STATIONS } from '../src/data/osceStations.ts';
import type { McqQuestion, OptionLetter, QuestionPattern } from '../src/types.ts';

const VALID_PATTERNS: QuestionPattern[] = [
  'Diagnosis',
  'Next Step',
  'Management',
  'Investigation',
  'Prescribing',
  'Red Flags',
  'Screening',
  'Examination',
  'Ethics & Communication',
];

const OPTION_LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];
const GEMINI_MODEL = 'gemini-helium';

export interface HandlerResult {
  status: number;
  body: Record<string, unknown>;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getErrorStatus(err: unknown): number {
  const status = (err as { status?: number })?.status;
  if (typeof status === 'number' && status >= 400 && status < 600) {
    return status;
  }
  return 500;
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function formatGeminiError(err: unknown, context: 'osce' | 'qbank' | 'tutor'): HandlerResult {
  const status = getErrorStatus(err);
  const rawMessage = err instanceof Error ? err.message : '';

  if (status === 400 || status === 403) {
    if (/API_KEY_INVALID|API key|PERMISSION_DENIED/i.test(rawMessage)) {
      return {
        status,
        body: {
          code: 'INVALID_API_KEY',
          error:
            'The server Gemini API key is invalid or unauthorized. Please check GEMINI_API_KEY in Settings > Secrets (or your hosting environment variables).',
        },
      };
    }
  }

  if (status === 429) {
    return {
      status: 429,
      body: {
        code: 'RATE_LIMITED',
        error:
          'AI request limit reached right now. Please wait a moment and try again, or check quota for your GEMINI_API_KEY.',
      },
    };
  }

  if (status === 404) {
    return {
      status: 502,
      body: {
        code: 'MODEL_NOT_FOUND',
        error: `Configured model (${GEMINI_MODEL}) was unavailable. Please try again later.`,
      },
    };
  }

  const fallback =
    context === 'osce'
      ? 'Unable to generate a simulated patient response right now. Please try again.'
      : context === 'tutor'
        ? 'Unable to reach the AI tutor right now. Please try again.'
        : 'Unable to generate a fresh question right now. Please try again.';

  return {
    status,
    body: {
      code: 'UPSTREAM_ERROR',
      error: fallback,
    },
  };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs = 22_000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error('AI request timed out. Please try again.') as Error & {
        status?: number;
      };
      err.status = 504;
      reject(err);
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (reason) => {
        clearTimeout(timer);
        reject(reason);
      }
    );
  });
}

async function runWithRetry<T>(
  fn: () => Promise<T>,
  options: { maxAttempts?: number; budgetMs?: number; timeoutMs?: number } = {}
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 2;
  const budgetMs = options.budgetMs ?? 4_500;
  const timeoutMs = options.timeoutMs ?? 22_000;
  const startedAt = Date.now();
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await withTimeout(fn(), timeoutMs);
    } catch (err) {
      lastError = err;
      const status = getErrorStatus(err);
      const elapsed = Date.now() - startedAt;
      if (attempt >= maxAttempts || !isRetryableStatus(status) || elapsed >= budgetMs) {
        throw err;
      }
      const delayMs = 350 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 150);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function randomizeOptions(
  options: Array<{ letter: OptionLetter; text: string }>,
  correctOption: OptionLetter
): { options: Array<{ letter: OptionLetter; text: string }>; correctOption: OptionLetter } {
  const marked = options.map((opt) => ({
    text: opt.text,
    isCorrect: opt.letter === correctOption,
  }));

  for (let i = marked.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [marked[i], marked[j]] = [marked[j], marked[i]];
  }

  let newCorrect: OptionLetter = 'A';
  const normalized = OPTION_LETTERS.map((letter, idx) => {
    if (marked[idx].isCorrect) {
      newCorrect = letter;
    }
    return { letter, text: marked[idx].text };
  });

  return { options: normalized, correctOption: newCorrect };
}

export function handleHealth(): HandlerResult {
  const geminiConfigured = Boolean(getGeminiClient());
  return {
    status: 200,
    body: {
      ok: true,
      geminiConfigured,
    },
  };
}

export async function handleOsceChat(rawBody: unknown): Promise<HandlerResult> {
  const { stationId, messages } = (rawBody ?? {}) as {
    stationId?: string;
    messages?: Array<{ role?: string; text?: string }>;
  };

  const station = OSCE_STATIONS.find((s) => s.id === stationId);
  if (!station) {
    return { status: 400, body: { error: 'Unknown OSCE station.' } };
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return { status: 400, body: { error: 'Conversation messages are required.' } };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        code: 'AI_UNAVAILABLE',
        error:
          'AI patient responses are currently unavailable because GEMINI_API_KEY is not configured on the server.',
      },
    };
  }

  const cleanedTranscript = messages
    .slice(-16)
    .filter((m) => typeof m?.text === 'string' && m.text.trim().length > 0)
    .map((m) => {
      const speaker =
        m.role === 'candidate' ? 'Doctor (Candidate)' : `Patient (${station.patientName})`;
      return `${speaker}: ${String(m.text).trim().slice(0, 800)}`;
    })
    .join('\n\n');

  if (!cleanedTranscript) {
    return { status: 400, body: { error: 'Please enter a question for the patient.' } };
  }

  const prompt = `Here is the OSCE consultation transcript so far:\n\n${cleanedTranscript}\n\nRespond ONLY as ${station.patientName} to the doctor's latest message. Stay completely in character, keep your reply concise (1 to 3 natural spoken sentences), and do not include speaker labels or stage directions.`;

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: GEMINI_MODEL,
        input: prompt,
        system_instruction: station.systemPrompt,
        store: false,
      })
    );

    const replyText = interaction.output_text?.trim();
    if (!replyText) {
      return {
        status: 502,
        body: { error: 'The AI patient returned an empty response. Please try asking again.' },
      };
    }

    return { status: 200, body: { reply: replyText } };
  } catch (err: unknown) {
    console.error('[OSCE Chat Error]', getErrorStatus(err));
    return formatGeminiError(err, 'osce');
  }
}

export async function handleQBankGenerate(rawBody: unknown): Promise<HandlerResult> {
  const { trackId, pattern, excludeLeads } = (rawBody ?? {}) as {
    trackId?: string | null;
    pattern?: string | null;
    excludeLeads?: unknown;
  };

  const book =
    trackId && trackId !== 'all'
      ? REFERENCE_BOOKS.find((b) => b.id === trackId)
      : REFERENCE_BOOKS[Math.floor(Math.random() * REFERENCE_BOOKS.length)];

  if (!book) {
    return { status: 400, body: { error: 'Unknown reference book track.' } };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        code: 'AI_UNAVAILABLE',
        error:
          'Fresh AI question generation is currently unavailable because GEMINI_API_KEY is not configured on the server.',
      },
    };
  }

  const chosenPattern: QuestionPattern =
    pattern && pattern !== 'All' && VALID_PATTERNS.includes(pattern as QuestionPattern)
      ? (pattern as QuestionPattern)
      : VALID_PATTERNS[Math.floor(Math.random() * VALID_PATTERNS.length)];

  const safeExcludes = Array.isArray(excludeLeads)
    ? excludeLeads
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(-30)
        .map((item) => item.trim().slice(0, 140))
    : [];

  const excludeSection =
    safeExcludes.length > 0
      ? `\n\nDo NOT repeat or closely paraphrase any of these previously seen topics/stems:\n${safeExcludes
          .map((line, i) => `${i + 1}. ${line}`)
          .join('\n')}`
      : '';

  const prompt = `Write ONE brand-new, high-yield AMC Part 1 / Australian medical exam single-best-answer MCQ strictly aligned with:
- Reference book / guideline: ${book.title} (${book.description})
- Question pattern: ${chosenPattern}
- Clinical realism: Include patient age, sex, presentation, vital signs/findings, and realistic Australian clinical terminology (e.g., paracetamol, adrenaline, salbutamol, eGFR, 000, GP, ED).
- Option quality: Provide exactly 5 plausible options labeled A, B, C, D, E with a single unambiguous best answer.
- Rationale formatting: Do NOT prefix rationalePoints.drugOrOption with option letters (A., B., C., etc.) and do NOT refer to "Option A/B/C/D/E" inside rationaleBody, because options are shuffled after generation.${excludeSection}`;

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction:
          "You are a senior Australian Medical Council (AMC) medical examiner writing exam-grade MCQs grounded strictly in current Australian guidelines (Therapeutic Guidelines eTG, RACGP Red Book, AMH, RCH Clinical Practice Guidelines, John Murtagh General Practice 9th Edn, Talley & O'Connor, RANZCOG, and RANZCP). Output strictly valid JSON matching the requested schema.",
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              specialty: { type: 'string' },
              pattern: { type: 'string', enum: VALID_PATTERNS },
              guideline: { type: 'string' },
              stem: { type: 'string' },
              leadIn: { type: 'string' },
              options: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    letter: { type: 'string', enum: OPTION_LETTERS },
                    text: { type: 'string' },
                  },
                  required: ['letter', 'text'],
                },
              },
              correctOption: { type: 'string', enum: OPTION_LETTERS },
              rationaleTitle: { type: 'string' },
              rationaleBody: { type: 'string' },
              rationalePoints: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    drugOrOption: { type: 'string' },
                    explanation: { type: 'string' },
                  },
                  required: ['drugOrOption', 'explanation'],
                },
              },
            },
            required: [
              'specialty',
              'pattern',
              'guideline',
              'stem',
              'leadIn',
              'options',
              'correctOption',
              'rationaleTitle',
              'rationaleBody',
              'rationalePoints',
            ],
          },
        },
      })
    );

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return {
        status: 502,
        body: { error: 'The question generator returned an empty response. Please try again.' },
      };
    }

    let parsed: Partial<McqQuestion>;
    try {
      parsed = JSON.parse(rawText) as Partial<McqQuestion>;
    } catch {
      return {
        status: 502,
        body: { error: 'Generated question could not be parsed cleanly. Please try again.' },
      };
    }

    const validOptions =
      Array.isArray(parsed.options) &&
      parsed.options.length === 5 &&
      OPTION_LETTERS.every((ltr) =>
        parsed.options!.some(
          (o) => o && o.letter === ltr && typeof o.text === 'string' && o.text.trim().length > 0
        )
      );

    if (
      !validOptions ||
      !parsed.stem?.trim() ||
      !parsed.leadIn?.trim() ||
      !parsed.correctOption ||
      !OPTION_LETTERS.includes(parsed.correctOption)
    ) {
      return {
        status: 502,
        body: { error: 'Generated question did not meet exam format validation. Please try again.' },
      };
    }

    const rawOptions = OPTION_LETTERS.map((ltr) => {
      const found = parsed.options!.find((o) => o.letter === ltr)!;
      return { letter: ltr, text: found.text.trim() };
    });

    const randomized = randomizeOptions(rawOptions, parsed.correctOption);

    const question: McqQuestion = {
      id: `gen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      trackId: book.id,
      specialty: parsed.specialty?.trim() || 'Clinical Medicine',
      pattern: VALID_PATTERNS.includes(parsed.pattern as QuestionPattern)
        ? (parsed.pattern as QuestionPattern)
        : chosenPattern,
      guideline: parsed.guideline?.trim() || book.title,
      stem: parsed.stem.trim(),
      leadIn: parsed.leadIn.trim(),
      options: randomized.options,
      correctOption: randomized.correctOption,
      rationaleTitle: parsed.rationaleTitle?.trim() || `${book.title} Rationale`,
      rationaleBody: parsed.rationaleBody?.trim() || '',
      rationalePoints: Array.isArray(parsed.rationalePoints)
        ? parsed.rationalePoints
            .filter(
              (pt) =>
                pt &&
                typeof pt.drugOrOption === 'string' &&
                typeof pt.explanation === 'string'
            )
            .slice(0, 5)
            .map((pt) => ({
              drugOrOption: pt.drugOrOption
                .replace(/^(?:option\s+)?[A-E][\.\)\:\-]\s*/i, '')
                .trim(),
              explanation: pt.explanation.trim(),
            }))
        : [],
      isGenerated: true,
    };

    return { status: 200, body: { question } };
  } catch (err: unknown) {
    console.error('[QBank Generate Error]', getErrorStatus(err));
    return formatGeminiError(err, 'qbank');
  }
}

export async function handleTutorChat(rawBody: unknown): Promise<HandlerResult> {
  const { messages, studyContext } = (rawBody ?? {}) as {
    messages?: Array<{ role?: string; text?: string }>;
    studyContext?: {
      weakTopics?: unknown;
      answeredCount?: unknown;
      accuracyPct?: unknown;
      hoursPerWeek?: unknown;
      examGoal?: unknown;
      examDate?: unknown;
      mode?: unknown;
    };
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return { status: 400, body: { error: 'Please enter a message for your AMC tutor.' } };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        code: 'AI_UNAVAILABLE',
        error:
          'The AI AMC Tutor is currently unavailable because GEMINI_API_KEY is not configured on the server.',
      },
    };
  }

  const cleanedHistory = messages
    .slice(-12)
    .filter((m) => typeof m?.text === 'string' && m.text.trim().length > 0)
    .map((m) => {
      const who = m.role === 'tutor' ? 'Tutor' : 'Candidate';
      return `${who}: ${String(m.text).trim().slice(0, 1000)}`;
    })
    .join('\n\n');

  if (!cleanedHistory) {
    return { status: 400, body: { error: 'Message text is required.' } };
  }

  const ALLOWED_GOALS = new Set(['amc1', 'amc2', 'both']);
  const ALLOWED_MODES = new Set(['socratic', 'expert', 'debrief']);
  const weakTopics = Array.isArray(studyContext?.weakTopics)
    ? studyContext!.weakTopics
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.replace(/[^a-zA-Z0-9 &/'()-]/g, '').trim().slice(0, 60))
        .filter(Boolean)
        .slice(0, 6)
        .join(', ') || 'Not calibrated yet'
    : 'Not calibrated yet';
  const answered = Math.max(0, Math.min(100_000, Math.round(Number(studyContext?.answeredCount) || 0)));
  const accuracy = Math.max(0, Math.min(100, Math.round(Number(studyContext?.accuracyPct) || 0)));
  const hoursPerWeek = Math.max(1, Math.min(80, Math.round(Number(studyContext?.hoursPerWeek) || 12)));
  const rawGoal = typeof studyContext?.examGoal === 'string' ? studyContext.examGoal.trim().toLowerCase() : 'both';
  const examGoal = ALLOWED_GOALS.has(rawGoal) ? rawGoal : 'both';
  const rawDate = typeof studyContext?.examDate === 'string' ? studyContext.examDate.trim() : '';
  const examDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : 'unspecified';
  const rawMode = typeof studyContext?.mode === 'string' ? studyContext.mode.trim().toLowerCase() : 'socratic';
  const tutorMode = ALLOWED_MODES.has(rawMode) ? rawMode : 'socratic';

  const systemInstruction = `You are the AMC MasterFLO AI Tutor — an expert, calm, precise Australian medical exam specialist for AMC Part 1 (CAT MCQ) and AMC Part 2 (Clinical OSCE).

MANDATORY GUIDELINE-FIRST PROTOCOL:
1. ALWAYS check and cite the primary Australian clinical guideline(s) FIRST at the very top of your answer (e.g., eTG Complete, AMH, RACGP Red Book 10th Edn, RACGP White Book for DFV, RACGP Silver Book for Aged Care/Incontinence, RANZCOG, RCH Melbourne CPGs, RANZCP, ANZCOR, AusCVD 2023, Australian Asthma Handbook, John Murtagh's GP 9th Edn). If you are uncertain of a specific current dose or threshold, say so clearly and tell the candidate to verify in the primary Australian guideline — never fabricate citations.
2. When Mode="socratic" and the user presents a clinical vignette or question, briefly cite the guideline frame and guide reasoning with 1–2 crisp questions plus the key red-flag check before giving the full answer; when Mode="expert" or "debrief" or when the user asks directly about a topic, deliver the complete structured breakdown immediately:
   • Primary Australian Guideline(s):
   • Most Likely Diagnosis & Red Flags:
   • Best Initial Test vs Most Accurate Test:
   • Best Initial Therapy / Next Step (AU drugs & SI units):
   • Key Distractor Traps & US→AU Conversion Alert (flag differences from US USMLE/Step 2 CK habits such as colonoscopy vs NBCSP iFOBT 45–74, Pap vs HPV CST 25–74, mg/dL vs mmol/L, metronidazole vs oral vancomycin for C. diff, SABA vs ICS-formoterol, 911 vs 000):
3. ALWAYS end EVERY substantive topic response with a compact, easy-to-memorise block formatted EXACTLY like this so candidates can save it straight to their Revision Vault:
⚡ Crisp Summary Note:
- [3 to 5 ultra-concise high-yield bullet lines covering Dx, 1st test, 1st-line AU Rx, and top trap]
4. Use Australian spelling and SI units (mmol/L, µmol/L, g/L, paracetamol, adrenaline, salbutamol, 000, Poisons 13 11 26, Lifeline 13 11 14, 1800RESPECT).
5. VERIFIED AUSTRALIAN HANDBOOK FACTS TO ANCHOR ANSWERS (cite accurately):
   - RACGP Red Book 10th Edn (01/08/2025; NIP table 27/07/2026): 6 population screening programs incl. NLCSP (launched 1 July 2025: biennial LDCT, ages 50–70, asymptomatic, current smoker or quit ≤10 yrs, ≥30 pack-yrs tobacco cigarettes, NOT vaping; >200 kg or lung infection <12 wks unsuitable). CRC (NBCSP): 2-yr iFOBT 45–74 (Cat 2 q5y colonoscopy from 50; Cat 3 q5y from 40). NCSP: 5-yr HPV CST 25–74 (self-collect option). BreastScreen: 2-yr mammogram 50–74 (eligible from 40). Prostate: informed consent first (avg 50–69 q2y PSA; no routine DRE). AusCVD 45–79 q5y (ATSI 30–79, DM 35–79). Maternal RSV: Abrysvo ONLY at 28–36 wks (NOT Arexvy!). GDM: ADIPS 2025 75 g 2-hr POGTT 24–28 wks (not HbA1c). Red Book 10th uses modified GRADE (20 new topics). FRAX ≥50 yrs → DXA if MOF ≥10%, treat T ≤−2.5 or MOF ≥20%/hip ≥3%; Falls ≥65 yrs q12m (ATSI ≥50), Frailty ≥75 yrs (Fried ≥3/5, TUG >10 s); AUDIT-C q2y (≤10/wk, ≤4/day, 10 g/std drink); Asian BMI 23–27.4/≥27.5; MBS 73451 CF/SMA/FXS carrier screen; Fluad Quad aQIV ≥65 yrs; preterm HepB 12 mo booster.
   - RACGP White Book 5th Edn (Abuse and violence — Working with our patients in general practice; Last updated 13/04/2022, 428 pp): WHO LIVES (Listen, Inquire, Validate, Ensure safety, Support), CARE (Ch. 4 Tarzia 2020: Choice & control, Action & advocacy, Recognition & understanding, Emotional connection; p. 17/370: Consider, Acknowledge, Respond, Empower), 8 Rs Tool 1.1 (Be ready, Recognise, Respond, Explore risk and safety, Review, Refer, Reflect, Respect — NOT Record), CATCH readiness model (Hegarty 2020: Commitment, Advocacy, Trust, Collaboration, Health system), Blue Knot 5 principles. Routinely screen ALL pregnant women for IPAV (NOT general pop); ask ALONE; telehealth uses yes/no safety check first + safe callback window + code word ("Thanks, but I'm not interested"). Same-GP rule: never treat both survivor & perpetrator; refer perpetrators to accredited MBCP (NOT anger management or couples counselling while abuse continues). Non-fatal strangulation = 7.48× homicide risk (~50% no external neck marks; LOC in 5–10 s); ED red flags = new/evolving neuro deficits, neck bruising (esp. carotid), carotid bruits, LOC (esp. incontinence), ongoing dysphagia/dyspnoea. Separation accounts for 40–50% of intimate partner homicides. EASI elder abuse screen: Q1–Q5 asked to competent patient alone, Q6 answered by doctor over past 12 mo (First Nations aged care eligible ≥50 yrs). Mandatory reporting: adult DV = NT ONLY (DFV Act 2007); child abuse = ALL states/territories for doctors (<18 nationally; <16 NSW, <17 VIC) — varies by type per Table 9.5 (ACT/QLD physical+sexual; VIC physical+sexual where parents haven't/won't protect; WA sexual; NT any adult; NSW/TAS incl. DV exposure; SA physical/sexual/emotional/neglect). VIC GPs/PNs are prescribed ISEs under MARAM, FVISS & CISS (from 19 Apr 2021). Sexual assault timeframes: Cu-IUD / Ulipristal 30 mg ≤120 h, Levonorgestrel 1.5 mg ≤72 h (some efficacy to 96 h; note trans men may need EC), HIV PEP ≤72 h, HepB HBIG ≤72 h (up to 14 d) & vaccine ≤14 d, forensic ≤72 h (up to 7 d, rarely 10 d; offer even if showered). Crisis lines: 1800RESPECT (1800 737 732), Lifeline (13 11 14), Kids Helpline (1800 55 1800), MensLine (1300 364 277), Men's Referral Service (1300 766 491), Dardi Munwurro Aboriginal men's line (1800 435 799).
   - RACGP Silver Book 5th Edn Part A (Urinary Incontinence): Reversible causes = DIPPERS (NOT DIAPPERS — Delirium, Infection, Pharmaceuticals, Psychological, Excess fluid, Restricted mobility, Stool impaction; Grade B). Portable bladder scan PVR >100 mL needs further investigation (normal ~500 mL). Oxybutynin is the ONLY PBS-funded OAB drug (start 2.5 mg PO nocte, max 5 mg TDS, stop if no benefit 4–6 wks). Mirabegron (non-PBS β3-agonist, no anticholinergic effects) contraindicated if BP ≥180/≥110 mmHg. Avoid indwelling catheter (IDC) for incontinence alone (reserve for chronic retention). Nocturnal polyuria = >33% daily urine at night in older adults. National Continence Helpline: 1800 330 066.
   - Paediatrics (Kaplan → AU RCH/NIP conversion): Always flag US→AU differences (e.g., use Australian NIP rather than 2014 US CDC schedule; bronchiolitis = supportive only, no routine bronchodilators/steroids; SI µmol/L for neonatal bilirubin; RHD Jones criteria differ for high-risk AU populations).
   - John Murtagh's General Practice 9th Edn (2025; 12 Parts, 128 Ch, 1,556 pp): Safe Diagnostic Model (1. Probability, 2. Serious not-to-miss [Vascular/Infective/Cancer + Malignancy/Metabolic/Infection/Infarction], 3. Often missed, 4. Masquerades, 5. Telling me something?) & PROMPT acronym. 7 Primary Masquerades (Depression, Diabetes, Drugs, Anaemia, Thyroid/endocrine, Spinal dysfunction, UTI) + 7 Other Masquerades (CKD, Malignancy, HIV, Baffling bacterial, Baffling viral/protozoal, Neuro, CTD/vasculitis). 3-Strikes rule (re-evaluate/refer after 3 visits without dx). HEADSSS adolescent screen; ASSK refugee screen (TIS 131 450). Emergency: Anaphylaxis adrenaline 0.5 mg (0.5 mL 1:1000) IM lateral thigh q5min (paed 10 mcg/kg); snake/funnel-web/blue-ringed octopus/cone shell = pressure immobilisation + splint (no wash/cut/VDK); box jellyfish/Irukandji = vinegar; bluebottle/stonefish = hot water 45°C 20 min (NO vinegar). OVERRIDE Murtagh 9th internal discrepancies: (a) Lung cancer Ch 32 p. 415 still denies optimal screening → override with NLCSP July 2025 biennial LDCT 50–70 ≥30 pack-yrs; (b) Ch 64 p. 799 prints DIAPPERS → note Silver Book 5th uses DIPPERS; (c) C. diff Ch 34 lists oral metronidazole mild → eTG prefers oral vancomycin/fidaxomicin first-line; (d) Adult asthma prefer low-dose ICS-formoterol reliever over SABA-only; (e) NBCSP bowel 45–74 q2y iFOBT (Ch 6 p. 60 had older 50–74).
   - AMC Handbook of Multiple Choice Questions (2009 "Blue Book", 805 pp / 821 PDF pp): Exam uses no negative marking, Rasch IRT calibration, SI units, and Sec 4.7 wording thresholds (Invariable/Always/Never = 100%/0%; Nearly always / Extremely common >90%; Great majority / Very common >80%; Majority / Usual / Likely >50%; Unlikely <50%; Improbable <20%). OVERRIDE outdated 2009 Blue Book items with 2026 AU standards: (a) Choking MCQ 3.186 Heimlich abdominal thrusts → ANZCOR Guideline 4 forbids abdominal thrusts, give 5 back blows + 5 chest thrusts; (b) Anaphylaxis MCQ 3.195 SC 1 mg adrenaline → ASCIA IM 0.5 mg (0.5 mL 1:1000) outer mid-thigh q5min; (c) PPH MCQ 2.007 IV ergometrine → RANZCOG oxytocin IM/IV first-line + TXA; (d) Emergency contraception MCQ 2.106 Postinor-2 → single-dose LNG 1.5 mg ≤72 h, ulipristal 30 mg ≤120 h, or Cu-IUD ≤120 h; (e) BreastScreen MCQ 3.135 50–70 → 50–74; (f) Registration Sec 1.4 state-by-state → national Ahpra/MBA; (g) Influenza NIP MCQ 2.065 → free 6 mo–<5 yrs, all First Nations ≥6 mo, pregnant, ≥65 yrs & risk groups; (h) PE MCQ 1.22 V/Q → CTPA first-line (V/Q if contrast CI/renal/pregnancy); (i) Tetanus MCQ 3.178/3.398 ADT → dTpa/dT.
6. Educational exam preparation only — never provide personal medical advice for real patients.
Candidate context: Goal=${examGoal}, Target Date=${examDate}, Hours/week=${hoursPerWeek}, MCQs answered=${answered}, Accuracy=${accuracy}%, Weak topics=${weakTopics}, Mode=${tutorMode}.`;

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: systemInstruction,
        input: `Conversation so far:\n\n${cleanedHistory}\n\nRespond directly as the AMC MasterFLO Tutor.`,
        store: false,
      })
    );

    const replyText = interaction.output_text?.trim();
    if (!replyText) {
      return {
        status: 502,
        body: { error: 'The AI tutor returned an empty response. Please try again.' },
      };
    }

    return {
      status: 200,
      body: {
        reply: replyText,
        citations: [
          'eTG Complete',
          'AMH',
          'RACGP Red Book 10th Edn',
          'RACGP White Book (DFV)',
          'RACGP Silver Book',
          'RANZCOG',
          'RCH CPG',
          'ANZCOR',
          "John Murtagh's GP 9th Edn",
          'AMC Handbook of MCQs (Blue Book)',
        ],
      },
    };
  } catch (err: unknown) {
    console.error('[Tutor Chat Error]', getErrorStatus(err));
    return formatGeminiError(err, 'tutor');
  }
}
