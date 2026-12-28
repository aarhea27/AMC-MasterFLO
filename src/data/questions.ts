import type { McqOption, McqQuestion, OptionLetter, QuestionPattern } from '../types';
import { QUESTIONS_PART_2 } from './questionsPart2';
import { QUESTIONS_PART_3 } from './questionsPart3';

export const QUESTION_PATTERNS: QuestionPattern[] = [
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

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Places the correct answer into a specified slot (A–E) while deterministically
 * shuffling the 4 distractors so positions stay stable across renders.
 */
function placeCorrectInSlot(q: McqQuestion, targetSlot: number): McqQuestion {
  const correctIdx = q.options.findIndex((o) => o.letter === q.correctOption);
  if (correctIdx < 0 || q.options.length !== 5) return q;

  const correctText = q.options[correctIdx].text;
  const distractors = q.options
    .filter((_, idx) => idx !== correctIdx)
    .map((opt, idx) => ({
      text: opt.text,
      sortKey: hashString(`${q.id}:d:${idx}`),
    }))
    .sort((a, b) => a.sortKey - b.sortKey)
    .map((d) => d.text);

  const orderedTexts: string[] = [];
  let dIdx = 0;
  for (let i = 0; i < 5; i++) {
    if (i === targetSlot) orderedTexts.push(correctText);
    else orderedTexts.push(distractors[dIdx++]);
  }

  const options: McqOption[] = orderedTexts.map((text, i) => ({
    letter: OPTION_LETTERS[i],
    text,
  }));

  return {
    ...q,
    options,
    correctOption: OPTION_LETTERS[targetSlot],
  };
}

function balanceAllQuestions(questions: McqQuestion[]): McqQuestion[] {
  // Build an exact balanced pool of slots (0..4) matching questions.length
  const slots = questions.map((_, idx) => idx % 5);
  // Deterministic Fisher-Yates shuffle so slots never cycle A,B,C,D,E predictably
  let rng = hashString('amc-masterflo-balanced-slots-v2');
  const nextRand = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng;
  };
  for (let i = slots.length - 1; i > 0; i--) {
    const j = nextRand() % (i + 1);
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return questions.map((q, idx) => placeCorrectInSlot(q, slots[idx]));
}

const BASE_QUESTIONS: McqQuestion[] = [
  {
    id: 'q-etg-cap',
    trackId: 'etg',
    specialty: 'Respiratory Medicine',
    pattern: 'Prescribing',
    guideline: 'Therapeutic Guidelines (eTG)',
    stem: 'A 58-year-old man presents to his general practitioner with a 3-day history of productive cough, pleuritic right-sided chest pain, and fever. He has no significant past medical history and no known drug allergies. On examination, his temperature is 38.4°C, heart rate 92 bpm, blood pressure 128/76 mmHg, respiratory rate 20 breaths/min, and oxygen saturation 96% on room air. Chest auscultation reveals bronchial breath sounds and crackles at the right lung base. Chest X-ray confirms right lower lobe consolidation.',
    leadIn: 'According to Australian Therapeutic Guidelines (eTG), which of the following is the most appropriate initial oral antibiotic regimen?',
    options: [
      { letter: 'A', text: 'Amoxicillin 1 g orally, 8-hourly for 5 to 7 days' },
      { letter: 'B', text: 'Ciprofloxacin 500 mg orally, 12-hourly for 7 days' },
      { letter: 'C', text: 'Cephalexin 500 mg orally, 6-hourly for 7 days' },
      { letter: 'D', text: 'Azithromycin 500 mg orally, daily for 3 days' },
      { letter: 'E', text: 'Amoxicillin + clavulanate 875/125 mg orally, 12-hourly for 10 days' },
    ],
    correctOption: 'A',
    rationaleTitle: 'Australian Therapeutic Guidelines (eTG) Rationale',
    rationaleBody:
      'This patient has low-severity (mild) community-acquired pneumonia (CAP) suitable for outpatient management. High-dose oral amoxicillin (1 g 8-hourly for 5–7 days) is first-line to reliably cover Streptococcus pneumoniae, the most common bacterial pathogen.',
    rationalePoints: [
      { drugOrOption: 'Ciprofloxacin', explanation: 'has poor activity against S. pneumoniae and is reserved for resistant Gram-negative infections.' },
      { drugOrOption: 'Cephalexin', explanation: 'does not achieve adequate lung concentrations for pneumococcal pneumonia.' },
      { drugOrOption: 'Azithromycin', explanation: 'monotherapy is avoided first-line due to rising macrolide resistance in Australia.' },
      { drugOrOption: 'Amoxicillin + clavulanate', explanation: 'adds unnecessary beta-lactamase coverage in a healthy adult without aspiration risk.' },
    ],
  },
  {
    id: 'q-murtagh-headache',
    trackId: 'murtagh',
    specialty: 'General Practice',
    pattern: 'Next Step',
    guideline: "John Murtagh's GP (9th Edn)",
    stem: 'A 68-year-old woman presents with a 2-week history of new-onset right-sided temporal headache, jaw pain when chewing, and general fatigue. Yesterday she noticed transient blurring of vision in her right eye lasting 5 minutes. On examination, her right temporal artery is tender with a reduced pulse. Visual acuity is currently 6/9 bilaterally.',
    leadIn: "Applying Murtagh's Safe Diagnostic Strategy, what is the most appropriate immediate next step?",
    options: [
      { letter: 'A', text: 'Order an ESR and CRP and review in 3 days before starting therapy' },
      { letter: 'B', text: 'Refer for outpatient temporal artery biopsy prior to initiating medication' },
      { letter: 'C', text: 'Administer immediate high-dose corticosteroids and arrange urgent ophthalmology/rheumatology review' },
      { letter: 'D', text: 'Commence oral sumatriptan and obtain a non-contrast CT head next week' },
      { letter: 'E', text: 'Start paracetamol and arrange a routine brain MRI' },
    ],
    correctOption: 'C',
    rationaleTitle: 'Murtagh Safe Diagnostic Strategy Rationale',
    rationaleBody:
      'Jaw claudication, temporal artery tenderness, and transient visual symptoms (amaurosis fugax) in a patient over 50 strongly indicate Giant Cell Arteritis (GCA). It is a serious disorder not to be missed because irreversible blindness can occur rapidly. Immediate high-dose corticosteroid therapy must not be delayed for biopsy or blood results.',
    rationalePoints: [
      { drugOrOption: 'Waiting for ESR/CRP', explanation: 'risks sudden permanent vision loss from anterior ischaemic optic neuropathy.' },
      { drugOrOption: 'Delaying for biopsy', explanation: 'is unsafe; biopsy findings remain positive for 1–2 weeks after starting steroids.' },
      { drugOrOption: 'Sumatriptan / analgesia', explanation: 'treats primary headache only and fails to address autoimmune arteritis.' },
    ],
  },
  {
    id: 'q-murtagh-masquerade',
    trackId: 'murtagh',
    specialty: 'General Practice',
    pattern: 'Red Flags',
    guideline: "John Murtagh's GP (9th Edn)",
    stem: 'A 46-year-old accountant presents with 4 months of persistent tiredness, constipation, mild weight gain despite poor appetite, and feeling unusually cold in his office. He asks whether he might just have "burnout". Examination shows BP 134/86 mmHg, pulse 54 bpm regular, and dry skin.',
    leadIn: "Which of Murtagh's Seven Masquerades is most strongly suggested by this clinical picture?",
    options: [
      { letter: 'A', text: 'Spinal dysfunction' },
      { letter: 'B', text: 'Urinary tract infection' },
      { letter: 'C', text: 'Thyroid disease (hypothyroidism)' },
      { letter: 'D', text: 'Polycythaemia' },
      { letter: 'E', text: 'Chronic sinusitis' },
    ],
    correctOption: 'C',
    rationaleTitle: "Murtagh's Seven Masquerades Rationale",
    rationaleBody:
      'Bradycardia, cold intolerance, constipation, dry skin, and fatigue are classic features of hypothyroidism—one of Murtagh\'s Seven Masquerades (Depression, Diabetes mellitus, Drugs, Anaemia, Thyroid disease, Spinal dysfunction, UTI). Checking serum TSH and free T4 confirms the diagnosis.',
    rationalePoints: [
      { drugOrOption: 'Spinal dysfunction / UTI', explanation: 'are masquerades but do not explain bradycardia and cold intolerance.' },
      { drugOrOption: 'Polycythaemia / sinusitis', explanation: 'are not part of the Seven Masquerades and do not fit this symptom cluster.' },
    ],
  },
  {
    id: 'q-murtagh-cp',
    trackId: 'murtagh',
    specialty: 'Cardiology',
    pattern: 'Next Step',
    guideline: "John Murtagh's GP (9th Edn)",
    stem: 'A 52-year-old man presents to a suburban GP clinic with central chest heaviness radiating to his left jaw that began 30 minutes ago while mowing the lawn. He is diaphoretic and mildly nauseated. Vital signs: HR 104 bpm, BP 146/88 mmHg, SpO2 97% on air. An ECG shows ST-segment depression in V3–V5.',
    leadIn: 'Which of the following is the single most appropriate immediate action in the GP clinic?',
    options: [
      { letter: 'A', text: 'Arrange an outpatient exercise stress test within 48 hours' },
      { letter: 'B', text: 'Call 000 for emergency ambulance transfer and administer chewable aspirin 300 mg' },
      { letter: 'C', text: 'Send him for a routine outpatient serum troponin at the local pathology centre' },
      { letter: 'D', text: 'Reassure him that ST depression excludes acute myocardial infarction' },
      { letter: 'E', text: 'Prescribe oral pantoprazole and review tomorrow morning' },
    ],
    correctOption: 'B',
    rationaleTitle: 'Acute Coronary Syndrome Management (Australian Guidelines)',
    rationaleBody:
      'Ongoing ischaemic chest pain with diaphoresis and dynamic ST depression represents high-risk acute coronary syndrome (NSTEMI / unstable angina). Immediate 000 ambulance activation with chewable aspirin 300 mg (unless contraindicated) is mandatory in primary care.',
    rationalePoints: [
      { drugOrOption: 'Stress testing', explanation: 'is contraindicated during active acute coronary syndrome.' },
      { drugOrOption: 'Outpatient troponin', explanation: 'causes dangerous delays and leaves the patient unmonitored for arrhythmia.' },
      { drugOrOption: 'Reassurance / PPI', explanation: 'misses a life-threatening myocardial ischaemia emergency.' },
    ],
  },
  {
    id: 'q-murtagh-back',
    trackId: 'murtagh',
    specialty: 'Neurology',
    pattern: 'Red Flags',
    guideline: "John Murtagh's GP (9th Edn)",
    stem: 'A 39-year-old warehouse worker presents with severe acute low back pain after lifting a heavy box 18 hours ago. He reports new numbness in his perianal area and two episodes of urinary overflow incontinence this morning. On examination, ankle jerks are absent bilaterally and anal tone is reduced.',
    leadIn: 'What is the most appropriate immediate management?',
    options: [
      { letter: 'A', text: 'Prescribe oral NSAIDs, advise gentle mobilisation, and review in 2 weeks' },
      { letter: 'B', text: 'Order a lumbar spine X-ray as an outpatient' },
      { letter: 'C', text: 'Refer urgently to the emergency department for immediate MRI and neurosurgical assessment' },
      { letter: 'D', text: 'Refer to a physiotherapist for McKenzie exercises' },
      { letter: 'E', text: 'Give an intramuscular corticosteroid injection and discharge home' },
    ],
    correctOption: 'C',
    rationaleTitle: 'Red Flag Back Pain — Cauda Equina Syndrome',
    rationaleBody:
      'Saddle anaesthesia, urinary retention/overflow incontinence, reduced anal tone, and bilateral lower-limb reflex loss are red flags for cauda equina syndrome. This is a neurosurgical emergency requiring immediate ED transfer for urgent MRI lumbosacral spine and surgical decompression.',
    rationalePoints: [
      { drugOrOption: 'Conservative management / physio', explanation: 'risks permanent paralysis and sphincter dysfunction.' },
      { drugOrOption: 'Plain X-ray', explanation: 'does not visualise disc herniation or cauda equina nerve root compression.' },
    ],
  },
  {
    id: 'q-murtagh-fatigue',
    trackId: 'murtagh',
    specialty: 'General Practice',
    pattern: 'Investigation',
    guideline: "John Murtagh's GP (9th Edn)",
    stem: 'A 63-year-old man presents with progressive fatigue over 3 months and a 5 kg unintentional weight loss. He has also noticed intermittent dark stools. Examination reveals pallor of the conjunctivae. Blood tests show Hb 88 g/L, MCV 72 fL, ferritin 6 microg/L.',
    leadIn: 'What is the most critical investigation to perform next?',
    options: [
      { letter: 'A', text: 'Start oral ferrous sulfate and recheck haemoglobin in 3 months' },
      { letter: 'B', text: 'Refer for urgent bidirectional endoscopy (gastroscopy and colonoscopy)' },
      { letter: 'C', text: 'Order a dietary iron history and advise increased red meat intake' },
      { letter: 'D', text: 'Arrange an abdominal ultrasound only' },
      { letter: 'E', text: 'Check serum vitamin B12 and folate and observe' },
    ],
    correctOption: 'B',
    rationaleTitle: 'Iron Deficiency Anaemia Red Flag Investigation',
    rationaleBody:
      'New iron deficiency anaemia in a male or postmenopausal female—especially with weight loss and melaena—is gastrointestinal malignancy until proven otherwise. Urgent bidirectional endoscopy (upper GI endoscopy and colonoscopy) is essential rather than empirical iron alone.',
    rationalePoints: [
      { drugOrOption: 'Empirical iron only', explanation: 'masks symptoms while allowing occult colorectal or gastric cancer to progress.' },
      { drugOrOption: 'Abdominal ultrasound', explanation: 'cannot reliably detect mucosal GI bleeding lesions or early bowel cancer.' },
    ],
  },
  {
    id: 'q-rch-croup',
    trackId: 'rch',
    specialty: 'Paediatrics',
    pattern: 'Management',
    guideline: 'RCH Clinical Practice Guidelines',
    stem: 'A 2-year-old boy is brought to the emergency department at 11 pm with a barking cough, hoarse voice, and inspiratory stridor when crying. At rest he has mild stridor and minimal sternal recession. His oxygen saturation is 97% on room air, temperature 37.9°C, and he is alert and playful in his mother’s arms.',
    leadIn: 'Per Royal Children’s Hospital (RCH) Clinical Practice Guidelines, which treatment is most appropriate?',
    options: [
      { letter: 'A', text: 'Oral dexamethasone 0.15 mg/kg as a single dose' },
      { letter: 'B', text: 'Oral amoxicillin 15 mg/kg 8-hourly for 5 days' },
      { letter: 'C', text: 'Nebulised salbutamol 2.5 mg via spacer' },
      { letter: 'D', text: 'Immediate endotracheal intubation in theatre' },
      { letter: 'E', text: 'Nebulised adrenaline followed by routine chest X-ray' },
    ],
    correctOption: 'A',
    rationaleTitle: 'RCH Croup Management Guidelines',
    rationaleBody:
      'This child has mild-to-moderate viral croup (barking cough, mild stridor, no severe distress). Single-dose oral dexamethasone 0.15 mg/kg (or prednisolone 1 mg/kg) reduces airway oedema, hospital admissions, and return visits. Keep the child calm and avoid unnecessary distressing procedures.',
    rationalePoints: [
      { drugOrOption: 'Amoxicillin', explanation: 'is ineffective because croup is caused by viral infection (parainfluenza).' },
      { drugOrOption: 'Salbutamol', explanation: 'treats lower-airway bronchospasm (asthma), not upper-airway subglottic oedema.' },
      { drugOrOption: 'Nebulised adrenaline', explanation: 'is reserved for moderate-to-severe croup with marked stridor at rest and distress.' },
    ],
  },
  {
    id: 'q-rch-bronchiolitis',
    trackId: 'rch',
    specialty: 'Paediatrics',
    pattern: 'Management',
    guideline: 'RCH Clinical Practice Guidelines',
    stem: 'A 5-month-old infant presents with 2 days of coryza followed by wheezing and tachypnoea (RR 52/min). She is feeding at about 65% of her normal volume and has good wet nappies. SpO2 is 93% on room air, mild subcostal recession is noted, and bilateral diffuse crackles and wheeze are heard.',
    leadIn: 'According to RCH guidelines, what is the most appropriate management?',
    options: [
      { letter: 'A', text: 'Trial of inhaled salbutamol via MDI and spacer' },
      { letter: 'B', text: 'Oral prednisolone 1 mg/kg daily for 3 days' },
      { letter: 'C', text: 'Supportive care with gentle nasal suctioning if needed and close observation of hydration' },
      { letter: 'D', text: 'Routine chest X-ray and empirical oral azithromycin' },
      { letter: 'E', text: 'Immediate intravenous ceftriaxone' },
    ],
    correctOption: 'C',
    rationaleTitle: 'RCH Bronchiolitis Guidelines',
    rationaleBody:
      'Acute viral bronchiolitis is managed with supportive care (hydration support and oxygen only if SpO2 persistently falls below 90–92% per RCH thresholds). Bronchodilators, corticosteroids, antibiotics, and routine chest X-rays are not recommended.',
    rationalePoints: [
      { drugOrOption: 'Salbutamol / steroids', explanation: 'show no clinically meaningful benefit in viral bronchiolitis.' },
      { drugOrOption: 'Antibiotics / CXR', explanation: 'are unnecessary in uncomplicated typical RSV bronchiolitis.' },
    ],
  },
  {
    id: 'q-racgp-bowel',
    trackId: 'racgp',
    specialty: 'Preventive Medicine',
    pattern: 'Screening',
    guideline: 'RACGP Red Book',
    stem: 'A 47-year-old asymptomatic man attends for a routine health check. He has no family history of colorectal cancer, no inflammatory bowel disease, and no altered bowel habit or rectal bleeding. He asks when he can start bowel cancer screening in Australia.',
    leadIn: 'What is the most accurate advice based on the updated RACGP Red Book and Australian National Bowel Cancer Screening Program (NBCSP)?',
    options: [
      { letter: 'A', text: 'Offer opt-in iFOBT screening now (eligible aged 45–49), with routine biennial invitations from age 50 to 74' },
      { letter: 'B', text: 'Advise screening colonoscopy every 5 years starting immediately' },
      { letter: 'C', text: 'Wait until age 60 before any bowel screening is recommended' },
      { letter: 'D', text: 'Only offer screening if he develops rectal bleeding' },
      { letter: 'E', text: 'Recommend annual serum CEA tumour marker testing' },
    ],
    correctOption: 'A',
    rationaleTitle: 'RACGP Red Book — Colorectal Cancer Screening',
    rationaleBody:
      'Australia updated the NBCSP eligibility so asymptomatic average-risk adults aged 45–49 can request a free opt-in iFOBT kit, followed by automatic biennial iFOBT mail-outs from age 50 through 74.',
    rationalePoints: [
      { drugOrOption: 'Routine colonoscopy', explanation: 'is not recommended for asymptomatic average-risk screening.' },
      { drugOrOption: 'Serum CEA', explanation: 'has poor sensitivity/specificity and must never be used for screening.' },
    ],
  },
  {
    id: 'q-racgp-cervical',
    trackId: 'racgp',
    specialty: 'Women’s Health',
    pattern: 'Screening',
    guideline: 'RACGP Red Book',
    stem: 'A 28-year-old woman attends for her routine cervical screening test. She is asymptomatic, had a normal HPV-negative cervical screening test 5 years ago, and has no history of immunosuppression. She asks if she can collect the sample herself.',
    leadIn: 'What is the correct recommendation under the Australian National Cervical Screening Program?',
    options: [
      { letter: 'A', text: 'Self-collection vaginal swab for primary HPV testing is NOT available to average-risk women' },
      { letter: 'B', text: 'Offer either a clinician-collected cervical sample or a self-collected vaginal swab for primary HPV testing' },
      { letter: 'C', text: 'Perform annual Pap smear cytology until age 35' },
      { letter: 'D', text: 'Defer cervical screening until age 35' },
      { letter: 'E', text: 'Refer directly for colposcopy every 5 years' },
    ],
    correctOption: 'B',
    rationaleTitle: 'National Cervical Screening Program Rationale',
    rationaleBody:
      'In Australia, anyone eligible for cervical screening (ages 25–74, every 5 years) may choose between a clinician-collected sample or a self-collected low vaginal swab for primary oncogenic HPV testing.',
    rationalePoints: [
      { drugOrOption: 'Annual Pap smear', explanation: 'was replaced in 2017 by 5-yearly primary HPV testing.' },
      { drugOrOption: 'Deferring to age 35', explanation: 'misses early high-grade cervical lesions; screening starts at age 25.' },
    ],
  },
  {
    id: 'q-amh-warfarin',
    trackId: 'amh',
    specialty: 'Pharmacology',
    pattern: 'Prescribing',
    guideline: 'Australian Medicines Handbook (AMH)',
    stem: 'A 74-year-old woman on long-term warfarin for atrial fibrillation (usual INR 2.4) presents with a supratherapeutic INR of 6.8. She has no active bleeding, bruising, or haemodynamic instability.',
    leadIn: 'According to the Australian Medicines Handbook (AMH) and Australasian guidelines, what is the most appropriate management?',
    options: [
      { letter: 'A', text: 'Continue warfarin at the same dose and repeat INR in 2 weeks' },
      { letter: 'B', text: 'Withhold warfarin, give oral vitamin K1 (1–2 mg), and recheck INR in 24 hours' },
      { letter: 'C', text: 'Transfuse 4 units of fresh frozen plasma immediately' },
      { letter: 'D', text: 'Administer intravenous protamine sulfate' },
      { letter: 'E', text: 'Switch abruptly to aspirin 100 mg daily without bridging' },
    ],
    correctOption: 'B',
    rationaleTitle: 'AMH Warfarin Reversal Rationale',
    rationaleBody:
      'For an INR between 4.5 and 10 without active bleeding, withhold warfarin and consider low-dose oral vitamin K1 (1–2 mg) if bleeding risk is elevated or INR is >5.0, then recheck INR in 24 hours. Prothrombinex-VF / FFP is reserved for major or life-threatening bleeding.',
    rationalePoints: [
      { drugOrOption: 'Protamine sulfate', explanation: 'reverses unfractionated heparin (and partially LMWH), not warfarin.' },
      { drugOrOption: 'Fresh frozen plasma', explanation: 'exposes the patient unnecessarily to volume overload and transfusion reactions.' },
    ],
  },
  {
    id: 'q-amh-renal',
    trackId: 'amh',
    specialty: 'Pharmacology',
    pattern: 'Prescribing',
    guideline: 'Australian Medicines Handbook (AMH)',
    stem: 'A 69-year-old man with type 2 diabetes, hypertension, and chronic kidney disease has a decline in eGFR to 26 mL/min/1.73 m². His current medications include metformin 1 g twice daily, perindopril 5 mg daily, and atorvastatin 40 mg nocte.',
    leadIn: 'Which medication requires cessation due to severe renal impairment (eGFR < 30 mL/min/1.73 m²)?',
    options: [
      { letter: 'A', text: 'Metformin' },
      { letter: 'B', text: 'Atorvastatin' },
      { letter: 'C', text: 'Paracetamol (if used PRN)' },
      { letter: 'D', text: 'Cholecalciferol' },
      { letter: 'E', text: 'Topical hydrocortisone' },
    ],
    correctOption: 'A',
    rationaleTitle: 'AMH Renal Dosing — Metformin',
    rationaleBody:
      'Metformin is renally cleared and contraindicated when eGFR is persistently <30 mL/min/1.73 m² due to the risk of metformin-associated lactic acidosis. Between eGFR 30–45 mL/min/1.73 m², maximum daily dosing should be reduced and renal function monitored closely.',
    rationalePoints: [
      { drugOrOption: 'Atorvastatin', explanation: 'is primarily hepatically cleared and does not require dose reduction in CKD.' },
    ],
  },
  {
    id: 'q-etg-anaphylaxis',
    trackId: 'etg',
    specialty: 'Emergency Medicine',
    pattern: 'Next Step',
    guideline: 'Therapeutic Guidelines (eTG)',
    stem: 'A 24-year-old man develops generalised urticaria, lip swelling, wheeze, and lightheadedness 10 minutes after a bee sting. Vital signs: HR 128 bpm, BP 82/48 mmHg, SpO2 91% on room air.',
    leadIn: 'What is the immediate first-line pharmacological intervention?',
    options: [
      { letter: 'A', text: 'Oral cetirizine 10 mg' },
      { letter: 'B', text: 'Intramuscular adrenaline (1:1000) 0.5 mg into the mid-anterolateral thigh' },
      { letter: 'C', text: 'Intravenous hydrocortisone 200 mg alone' },
      { letter: 'D', text: 'Subcutaneous promethazine 25 mg' },
      { letter: 'E', text: 'Nebulised salbutamol 5 mg as sole therapy' },
    ],
    correctOption: 'B',
    rationaleTitle: 'ASCIA / eTG Anaphylaxis First-Line Therapy',
    rationaleBody:
      'Anaphylaxis requires immediate IM adrenaline 1:1000 (0.01 mg/kg, max 0.5 mg in adults) injected into the lateral thigh (vastus lateralis), repeated every 5 minutes if needed. Antihistamines and steroids never replace adrenaline.',
    rationalePoints: [
      { drugOrOption: 'Antihistamines / steroids', explanation: 'do not reverse upper-airway oedema, bronchospasm, or distributive shock.' },
    ],
  },
  {
    id: 'q-anthology-dka',
    trackId: 'anthology',
    specialty: 'Endocrinology',
    pattern: 'Next Step',
    guideline: 'AMC Anthology of Medical Conditions',
    stem: 'A 19-year-old student with type 1 diabetes presents with vomiting, abdominal pain, and deep rapid respirations (Kussmaul breathing). Venous blood gas shows pH 7.12, bicarbonate 9 mmol/L, blood glucose 26 mmol/L, blood ketones 5.8 mmol/L, and serum potassium 3.1 mmol/L.',
    leadIn: 'After commencing intravenous 0.9% sodium chloride resuscitation, what is the critical safety step before starting an insulin infusion?',
    options: [
      { letter: 'A', text: 'Commence potassium replacement first and delay insulin until K+ is at least 3.3–3.5 mmol/L' },
      { letter: 'B', text: 'Administer an immediate IV bolus of 50 units regular insulin' },
      { letter: 'C', text: 'Give sodium bicarbonate 8.4% infusion routinely' },
      { letter: 'D', text: 'Switch immediately to 10% dextrose alone' },
      { letter: 'E', text: 'Discharge on subcutaneous basal insulin' },
    ],
    correctOption: 'A',
    rationaleTitle: 'Diabetic Ketoacidosis — Hypokalaemia Safety',
    rationaleBody:
      'Insulin drives potassium intracellularly. Starting insulin when serum K+ is <3.3 mmol/L can trigger fatal ventricular arrhythmias. Replete IV potassium while giving isotonic saline first and start insulin once K+ rises above 3.3–3.5 mmol/L.',
    rationalePoints: [
      { drugOrOption: 'Immediate insulin bolus', explanation: 'precipitates severe hypokalaemia and cerebral oedema risk.' },
      { drugOrOption: 'Routine bicarbonate', explanation: 'is not recommended unless life-threatening acidosis (pH < 6.9) per specialist guidance.' },
    ],
  },
  {
    id: 'q-handbook-stroke',
    trackId: 'handbook',
    specialty: 'Neurology',
    pattern: 'Management',
    guideline: 'AMC Handbook of MCQs',
    stem: 'A 67-year-old man arrives in the emergency department 55 minutes after sudden onset of right-sided facial droop, dense right arm weakness, and expressive aphasia. BP is 172/92 mmHg, blood glucose 6.4 mmol/L. Non-contrast CT brain shows no haemorrhage and no established infarction.',
    leadIn: 'With no contraindications identified on screening, which therapy offers the greatest functional recovery benefit?',
    options: [
      { letter: 'A', text: 'Immediate intravenous alteplase (or tenecteplase) thrombolysis' },
      { letter: 'B', text: 'High-dose oral aspirin 600 mg and defer imaging' },
      { letter: 'C', text: 'Aggressive IV labetalol to reduce BP below 120/70 mmHg immediately' },
      { letter: 'D', text: 'Oral warfarin initiation today' },
      { letter: 'E', text: 'Subcutaneous low-molecular-weight heparin full dose' },
    ],
    correctOption: 'A',
    rationaleTitle: 'Acute Ischaemic Stroke — Stroke Foundation Australia',
    rationaleBody:
      'Within the 4.5-hour window and after CT excludes haemorrhage, intravenous thrombolysis (tenecteplase or alteplase) improves functional independence. BP below 185/110 mmHg is safe for thrombolysis.',
    rationalePoints: [
      { drugOrOption: 'Rapid BP lowering', explanation: 'reduces cerebral perfusion to the ischaemic penumbra.' },
      { drugOrOption: 'Therapeutic anticoagulation', explanation: 'increases haemorrhagic transformation risk acutely.' },
    ],
  },
  {
    id: 'q-talley-murmur',
    trackId: 'talley',
    specialty: 'Cardiology',
    pattern: 'Examination',
    guideline: "Talley & O'Connor's Clinical Examination",
    stem: 'A 76-year-old man reports exertional syncope and dyspnoea. On cardiovascular examination, he has a slow-rising, low-volume carotid pulse (pulsus parvus et tardus), a sustained apex beat, and a harsh ejection systolic murmur loudest at the right second intercostal space radiating to the carotid arteries.',
    leadIn: 'Which valvular lesion best fits these bedside examination findings?',
    options: [
      { letter: 'A', text: 'Severe aortic stenosis' },
      { letter: 'B', text: 'Mitral regurgitation' },
      { letter: 'C', text: 'Aortic regurgitation' },
      { letter: 'D', text: 'Tricuspid regurgitation' },
      { letter: 'E', text: 'Mitral stenosis' },
    ],
    correctOption: 'A',
    rationaleTitle: "Talley & O'Connor Valvular Signs",
    rationaleBody:
      'The classic triad of exertional syncope, angina, and dyspnoea combined with a slow-rising pulse and harsh ejection systolic murmur radiating to the carotids defines severe aortic stenosis.',
    rationalePoints: [
      { drugOrOption: 'Mitral regurgitation', explanation: 'produces a pansystolic murmur radiating to the left axilla.' },
      { drugOrOption: 'Aortic regurgitation', explanation: 'causes a collapsing pulse and early diastolic murmur.' },
    ],
  },
  {
    id: 'q-ranz-psych',
    trackId: 'ranzcog-ranzcp',
    specialty: 'Psychiatry',
    pattern: 'Ethics & Communication',
    guideline: 'RANZCP Clinical Guidelines',
    stem: 'A 32-year-old woman is brought to ED by her partner after sending farewell messages and expressing an active plan to end her life tonight. She refuses admission and wants to leave immediately. Her insight and judgement are severely impaired during a major depressive episode.',
    leadIn: 'Under Australian Mental Health Act principles, what is the most appropriate next step?',
    options: [
      { letter: 'A', text: 'Allow her to discharge herself immediately to respect autonomy' },
      { letter: 'B', text: 'Initiate involuntary assessment/detention under the Mental Health Act in the least restrictive manner to ensure safety' },
      { letter: 'C', text: 'Give her a script for a 3-month supply of tricyclic antidepressants and discharge' },
      { letter: 'D', text: 'Ask her partner to keep watch at home overnight without medical assessment' },
      { letter: 'E', text: 'Tell her to book an outpatient GP review next month' },
    ],
    correctOption: 'B',
    rationaleTitle: 'RANZCP Acute Suicide Risk & Mental Health Act',
    rationaleBody:
      'When imminent risk of serious harm exists and the patient lacks capacity or refuses voluntary care, clinicians have a duty under the relevant state Mental Health Act to arrange urgent involuntary psychiatric assessment in the least restrictive safe setting.',
    rationalePoints: [
      { drugOrOption: 'Large TCA supply', explanation: 'is extremely dangerous in overdose due to lethal cardiac toxicity.' },
    ],
  },
  {
    id: 'q-ranz-og',
    trackId: 'ranzcog-ranzcp',
    specialty: 'Obstetrics & Gynaecology',
    pattern: 'Management',
    guideline: 'RANZCOG Clinical Guidelines',
    stem: 'A 31-year-old primigravida at 32 weeks gestation presents with headache, visual spots, and right upper quadrant pain. Blood pressure is 162/106 mmHg on two readings 15 minutes apart, and urine dipstick shows 3+ protein. Fetal heart rate is 142 bpm.',
    leadIn: 'Which intervention is indicated alongside urgent antihypertensive therapy and obstetric admission to prevent eclamptic seizures?',
    options: [
      { letter: 'A', text: 'Intravenous magnesium sulfate' },
      { letter: 'B', text: 'Oral diazepam prophylaxis' },
      { letter: 'C', text: 'Oral enalapril 20 mg' },
      { letter: 'D', text: 'Immediate discharge with home BP monitoring' },
      { letter: 'E', text: 'High-dose oral aspirin 600 mg' },
    ],
    correctOption: 'A',
    rationaleTitle: 'RANZCOG Severe Pre-Eclampsia Management',
    rationaleBody:
      'Severe pre-eclampsia with neurological symptoms (headache, visual disturbance) warrants immediate IV magnesium sulfate for eclampsia seizure prophylaxis alongside safe antihypertensive agents (labetalol, nifedipine, or hydralazine).',
    rationalePoints: [
      { drugOrOption: 'ACE inhibitors (enalapril)', explanation: 'are teratogenic/fetotoxic and strictly contraindicated in pregnancy.' },
    ],
  },
  {
    id: 'q-etg-uti',
    trackId: 'etg',
    specialty: 'Infectious Diseases',
    pattern: 'Prescribing',
    guideline: 'Therapeutic Guidelines (eTG)',
    stem: 'A 26-year-old non-pregnant woman presents with 2 days of dysuria and urinary frequency. She is afebrile with no loin pain, vomiting, or recent antibiotic use. Urine dipstick is positive for nitrites and leukocytes.',
    leadIn: 'According to Australian eTG, which is an appropriate first-line oral antibiotic regimen for uncomplicated acute cystitis?',
    options: [
      { letter: 'A', text: 'Trimethoprim 300 mg orally, daily for 3 days' },
      { letter: 'B', text: 'Ciprofloxacin 500 mg orally, twice daily for 10 days' },
      { letter: 'C', text: 'Intravenous gentamicin as outpatient daily injections' },
      { letter: 'D', text: 'Vancomycin 1 g IV single dose' },
      { letter: 'E', text: 'Amoxicillin + clavulanate for 14 days' },
    ],
    correctOption: 'A',
    rationaleTitle: 'eTG Uncomplicated Cystitis Rationale',
    rationaleBody:
      'In non-pregnant women, first-line choices for acute uncomplicated cystitis are trimethoprim 300 mg daily for 3 days or nitrofurantoin 100 mg twice daily for 5 days. Broad-spectrum agents like fluoroquinolones should be spared to preserve antimicrobial stewardship.',
    rationalePoints: [
      { drugOrOption: 'Ciprofloxacin', explanation: 'is reserved for resistant organisms or pyelonephritis when first-line options fail.' },
    ],
  },
  {
    id: 'q-racgp-immunisation',
    trackId: 'racgp',
    specialty: 'Paediatrics',
    pattern: 'Screening',
    guideline: 'RACGP Red Book',
    stem: 'A healthy 12-month-old girl presents for her scheduled National Immunisation Program (NIP) vaccines. Her mother asks whether her child is protected against measles, mumps, and rubella starting at this visit.',
    leadIn: 'Which vaccine schedule is part of Australia’s standard 12-month NIP immunisation milestone?',
    options: [
      { letter: 'A', text: 'MMR, Meningococcal ACWY, and Pneumococcal (13vPCV booster)' },
      { letter: 'B', text: 'HPV 2-dose series and shingles (Shingrix)' },
      { letter: 'C', text: 'Tdap booster only' },
      { letter: 'D', text: 'Oral polio live vaccine' },
      { letter: 'E', text: 'No vaccines are scheduled between 6 months and 4 years' },
    ],
    correctOption: 'A',
    rationaleTitle: 'Australian National Immunisation Program (12 Months)',
    rationaleBody:
      'At 12 months of age on the Australian NIP, children receive MMR (dose 1), Meningococcal ACWY, and the 13vPCV booster (with MMRV and Hib/DTPa at 18 months).',
    rationalePoints: [
      { drugOrOption: 'HPV / Shingrix', explanation: 'are adolescent and older-adult vaccines respectively.' },
    ],
  },
];

export const MCQ_QUESTIONS: McqQuestion[] = balanceAllQuestions([
  ...BASE_QUESTIONS,
  ...QUESTIONS_PART_2,
  ...QUESTIONS_PART_3,
]);

