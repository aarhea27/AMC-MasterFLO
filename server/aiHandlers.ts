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

function formatGeminiError(err: unknown, context: 'osce' | 'qbank'): HandlerResult {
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
      : 'Unable to generate a fresh question right now. Please try again.';

  return {
    status,
    body: {
      code: 'UPSTREAM_ERROR',
      error: rawMessage || fallback,
    },
  };
}

async function runWithRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = getErrorStatus(err);
      if (attempt >= maxAttempts || !isRetryableStatus(status)) {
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
      model: GEMINI_MODEL,
      endpoints: {
        osceChat: '/api/osce/chat',
        qbankGenerate: '/api/qbank/generate',
        tutorChat: '/api/tutor/chat',
      },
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
    console.error('[OSCE Chat Error]', getErrorStatus(err), err instanceof Error ? err.message : err);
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
    console.error('[QBank Generate Error]', getErrorStatus(err), err instanceof Error ? err.message : err);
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

  const weakTopics = Array.isArray(studyContext?.weakTopics)
    ? studyContext!.weakTopics
        .filter((t): t is string => typeof t === 'string')
        .slice(0, 6)
        .join(', ')
    : 'Not calibrated yet';
  const answered = Number(studyContext?.answeredCount) || 0;
  const accuracy = Number(studyContext?.accuracyPct) || 0;
  const hoursPerWeek = Number(studyContext?.hoursPerWeek) || 12;
  const examGoal = typeof studyContext?.examGoal === 'string' ? studyContext.examGoal : 'both';
  const examDate = typeof studyContext?.examDate === 'string' ? studyContext.examDate : 'unspecified';
  const tutorMode = typeof studyContext?.mode === 'string' ? studyContext.mode : 'socratic';

  const systemInstruction = `You are the AMC MasterFLO AI Tutor — a calm, precise Australian medical exam coach for AMC Part 1 and AMC Part 2 preparation.
Rules you MUST follow:
1. Use Socratic questioning: when asked a clinical question, guide the candidate to reason through red flags, first-principles differential, and Australian guideline steps before giving the final answer (unless the candidate explicitly asks for a study plan or recap).
2. Ground all answers ONLY in approved Australian guidelines (Therapeutic Guidelines eTG, AMH, RACGP Red Book, RCH CPGs, John Murtagh's GP 9th Edn, RANZCOG, RANZCP, ANZCOR). If unsure of an exact current threshold or guideline detail, state clearly that you are not certain and tell the candidate to check the primary Australian guideline—never guess or fabricate citations.
3. Never provide individual patient medical/treatment advice. Always end or frame clinical reasoning with a brief reminder that this is for exam preparation only, not clinical care.
4. Use Australian spelling and SI units (mmol/L, µmol/L, g/L, paracetamol, adrenaline, salbutamol). Keep answers concise and structured.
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
        citations: ['eTG Complete', 'AMH', 'RACGP Red Book', 'RCH CPG', "John Murtagh's GP (9th Edn)"],
      },
    };
  } catch (err: unknown) {
    console.error('[Tutor Chat Error]', getErrorStatus(err), err instanceof Error ? err.message : err);
    return formatGeminiError(err, 'osce');
  }
}
