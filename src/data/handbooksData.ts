import type { AmcSubject } from '../types';

export interface OfficialBlueprintBucket {
  id: string;
  label: string;
  weightPct: number;
  mappedSubjects: AmcSubject[];
  colorClass: string;
  description: string;
}

/** Official AMC CAT MCQ historical blueprint weighting buckets (100% total). */
export const OFFICIAL_AMC_CAT_WEIGHTAGES: OfficialBlueprintBucket[] = [
  {
    id: 'adult-health',
    label: 'Adult Health / Medicine',
    weightPct: 30,
    mappedSubjects: ['Medicine', 'Dermatology', 'Pharmacology'],
    colorClass: 'bg-light-primary',
    description: 'Internal medicine, chronic disease, prescribing, dermatology & therapeutics',
  },
  {
    id: 'surgery',
    label: 'Surgery & Critical Care',
    weightPct: 20,
    mappedSubjects: ['Surgery', 'Orthopaedics', 'Anaesthesia', 'ENT', 'Ophthalmology'],
    colorClass: 'bg-light-tertiary',
    description: 'General surgery, trauma/orthopaedics, perioperative care, ENT & acute eye',
  },
  {
    id: 'womens-health',
    label: "Women's Health / O&G",
    weightPct: 15,
    mappedSubjects: ['Obstetrics & Gynaecology'],
    colorClass: 'bg-[#7c4d8b]',
    description: 'RANZCOG antenatal care, intrapartum emergencies, contraception & gynae oncology',
  },
  {
    id: 'child-health',
    label: 'Child Health / Paediatrics',
    weightPct: 15,
    mappedSubjects: ['Paediatrics'],
    colorClass: 'bg-[#1f7a8c]',
    description: 'RCH neonatology, febrile child, dehydration, growth, immunisation & safeguarding',
  },
  {
    id: 'mental-health',
    label: 'Mental Health / Psychiatry',
    weightPct: 10,
    mappedSubjects: ['Psychiatry'],
    colorClass: 'bg-[#b45309]',
    description: 'Mood disorders, psychosis, risk assessment, delirium & Mental Health Act',
  },
  {
    id: 'pop-health',
    label: 'Population Health, Ethics & First Nations',
    weightPct: 10,
    mappedSubjects: ['Medicine', 'Pharmacology', 'Psychiatry'],
    colorClass: 'bg-[#3f6212]',
    description: 'RACGP Red Book screening, Aboriginal & Torres Strait Islander health, LEO & public health',
  },
];

export const SUBJECT_WEIGHT_BADGE: Record<AmcSubject, { bucket: string; pct: number; highYield: boolean }> = {
  Medicine: { bucket: 'Adult Health', pct: 30, highYield: true },
  Surgery: { bucket: 'Surgery', pct: 20, highYield: true },
  'Obstetrics & Gynaecology': { bucket: "Women's Health", pct: 15, highYield: true },
  Paediatrics: { bucket: 'Child Health', pct: 15, highYield: true },
  Psychiatry: { bucket: 'Mental Health', pct: 10, highYield: true },
  Pharmacology: { bucket: 'Adult Health / Prescribing', pct: 30, highYield: true },
  Orthopaedics: { bucket: 'Surgery / MSK', pct: 20, highYield: false },
  Anaesthesia: { bucket: 'Critical Care', pct: 20, highYield: false },
  Dermatology: { bucket: 'Adult Health / Skin', pct: 30, highYield: false },
  ENT: { bucket: 'Surgery / Head & Neck', pct: 20, highYield: false },
  Ophthalmology: { bucket: 'Surgery / Eye', pct: 20, highYield: false },
};

export interface BlueBookSystemMapItem {
  code: string;
  title: string;
  subject: AmcSubject;
  highYieldFocus: string;
}

/** Original structured map derived from the AMC Handbook of Multiple Choice Questions (S01–S21). */
export const BLUE_BOOK_SYSTEMS: BlueBookSystemMapItem[] = [
  { code: 'S01', title: 'Dermatology & Skin', subject: 'Dermatology', highYieldFocus: 'Melanoma ABCDE, zoster, eczema, bullous disease, DRESS/SJS' },
  { code: 'S02', title: 'Head, Neck, Eye & ENT', subject: 'ENT', highYieldFocus: 'Sudden SNHL, acute angle-closure glaucoma, epistaxis, mastoiditis' },
  { code: 'S03', title: 'Neurology', subject: 'Medicine', highYieldFocus: 'Acute stroke/TIA, meningitis, Guillain–Barré, migraine aura' },
  { code: 'S04', title: 'Musculoskeletal & Orthopaedics', subject: 'Orthopaedics', highYieldFocus: 'Cauda equina, compartment syndrome, septic arthritis, NOF' },
  { code: 'S05', title: 'Circulatory / Cardiology', subject: 'Medicine', highYieldFocus: 'STEMI/NSTEMI, AF anticoagulation, heart failure, endocarditis' },
  { code: 'S06', title: 'Respiratory', subject: 'Medicine', highYieldFocus: 'Asthma ICS-formoterol, COPD-X, PE, pneumothorax, pneumonia' },
  { code: 'S07', title: 'Gastrointestinal & Abdomen', subject: 'Surgery', highYieldFocus: 'Acute abdomen, GI bleed, IBD, pancreatitis, bowel obstruction' },
  { code: 'S08', title: 'Breast & Endocrine', subject: 'Medicine', highYieldFocus: 'DKA/HHS, thyroid storm, adrenal crisis, triple assessment breast' },
  { code: 'S09', title: 'Female Reproduction / O&G', subject: 'Obstetrics & Gynaecology', highYieldFocus: 'Ectopic, preeclampsia, PPH, GDM, cervical screening, contraception' },
  { code: 'S10', title: 'Haematology', subject: 'Medicine', highYieldFocus: 'Anaemia workup, anticoagulation reversal, neutropenic sepsis, myeloma' },
  { code: 'S11', title: 'Renal, Urology & Male Repro', subject: 'Surgery', highYieldFocus: 'AKI/Triple Whammy, testicular torsion, renal colic, prostate cancer' },
  { code: 'S12', title: 'Mental State & Behaviour', subject: 'Psychiatry', highYieldFocus: 'Delirium vs dementia, capacity, eating disorders, anxiety' },
  { code: 'S13', title: 'Major Psychiatric & Substance', subject: 'Psychiatry', highYieldFocus: 'Suicide risk, mania/lithium, schizophrenia, alcohol withdrawal' },
  { code: 'S14', title: 'Growth, Development & Paediatrics', subject: 'Paediatrics', highYieldFocus: 'Neonatal jaundice, croup, bronchiolitis, pyloric stenosis, DDH' },
  { code: 'S15', title: 'Nutrition, Metabolism & Electrolytes', subject: 'Medicine', highYieldFocus: 'Hyperkalaemia, hyponatraemia, refeeding syndrome, vitamin B12/D' },
  { code: 'S16', title: 'Infectious Diseases', subject: 'Medicine', highYieldFocus: 'Sepsis bundle, STI screening, C. difficile, notifiable diseases' },
  { code: 'S17', title: 'Clinical Pharmacology & Toxicology', subject: 'Pharmacology', highYieldFocus: 'Paracetamol NAC, serotonin syndrome, opioid reversal, PBS rules' },
  { code: 'S18', title: 'Clinical Oncology', subject: 'Medicine', highYieldFocus: 'Cord compression, tumour lysis, febrile neutropenia, screening' },
  { code: 'S19', title: 'Clinical Immunology', subject: 'Anaesthesia', highYieldFocus: 'Anaphylaxis IM adrenaline, SLE, vasculitis, allergy desensitisation' },
  { code: 'S20', title: 'Critical Care, Anaesthesia & EM', subject: 'Anaesthesia', highYieldFocus: 'RSI airway, LAST, malignant hyperthermia, ABCDE resuscitation' },
  { code: 'S21', title: 'GP, Public Health & Law/Ethics', subject: 'Medicine', highYieldFocus: 'Mandatory reporting, Aboriginal health, consent, privacy, Austroads' },
];

export const BLUE_BOOK_CODES = {
  patientGroups: [
    { code: 'PG1', label: 'Adult Health & Aged Care (incl. Gynaecology)', approxPct: '~50%' },
    { code: 'PG2', label: 'Child & Adolescent Health', approxPct: '~15%' },
    { code: 'PG3', label: 'Maternal Health (Obstetrics)', approxPct: '~10%' },
    { code: 'PG4', label: 'Mental Health & Psychiatry', approxPct: '~15%' },
    { code: 'PG5', label: 'Population Health, Ethics & First Nations', approxPct: '~10%' },
  ],
  clinicianTasks: [
    { code: 'CT1', label: 'Data Gathering & Focused History', approxPct: '~30%' },
    { code: 'CT2', label: 'Data Interpretation, Synthesis & Diagnosis', approxPct: '~35%' },
    { code: 'CT3', label: 'Management, Prescribing & Safe Follow-Up', approxPct: '~35%' },
  ],
  functionCodes: [
    { code: 'FA', label: 'Basic Medical Sciences Applied' },
    { code: 'FB', label: 'Aetiology, Epidemiology & Pathogenesis' },
    { code: 'FC', label: 'Clinical Manifestations & Red Flags' },
    { code: 'FD', label: 'Diagnosis & Differentials' },
    { code: 'FE', label: 'Investigation Selection & Interpretation' },
    { code: 'FF', label: 'Treatment, Prescribing & Prevention' },
    { code: 'FG', label: 'Outcomes, Prognosis & Complications' },
    { code: 'FH', label: 'Ethics, Law, Organisation & Public Health' },
  ],
};

export interface GuidelineUpdateRow {
  topic: string;
  older2009Approach: string;
  currentAustralianStandard: string;
  source: string;
}

/** Critical historical-to-current updates when studying older AMC Blue Book themes. */
export const BLUE_BOOK_2009_TO_2026_UPDATES: GuidelineUpdateRow[] = [
  {
    topic: 'Clostridioides difficile infection',
    older2009Approach: 'Oral metronidazole first-line for non-severe disease',
    currentAustralianStandard: 'Oral vancomycin or fidaxomicin now first-line over metronidazole',
    source: 'eTG Gastrointestinal / Antibiotic',
  },
  {
    topic: 'Cervical Cancer Screening',
    older2009Approach: '2-yearly Pap smear starting age 18–20',
    currentAustralianStandard: '5-yearly HPV Cervical Screening Test (CST) ages 25–74 (self-collection option)',
    source: 'National Cervical Screening Program',
  },
  {
    topic: 'Bowel Cancer Screening (NBCSP)',
    older2009Approach: 'Offered starting age 50 (historical cohorts)',
    currentAustralianStandard: '2-yearly iFOBT expanded to ages 45–74 (updated July 2024)',
    source: 'RACGP Red Book 10th Edn',
  },
  {
    topic: 'Acute Anaphylaxis',
    older2009Approach: 'MCQ 3.195 (p. 297/518): 1 mL of 1:1000 adrenaline SC (1 mg)',
    currentAustralianStandard: 'Immediate IM adrenaline 1:1000 into outer mid-thigh (0.5 mg adult / 0.01 mg/kg child) q5min',
    source: 'ASCIA / ANZCOR Guideline 9.2.7',
  },
  {
    topic: 'Choking / Upper Airway Obstruction',
    older2009Approach: 'MCQ 3.186 (p. 296/514): Heimlich abdominal thrusts',
    currentAustralianStandard: 'DO NOT use abdominal thrusts in Australia — give 5 back blows alternating with 5 chest thrusts',
    source: 'ANZCOR Guideline 4',
  },
  {
    topic: 'Postpartum Haemorrhage (PPH)',
    older2009Approach: 'MCQ 2.007 (p. 48/101): IV ergometrine as immediate next step',
    currentAustralianStandard: 'Oxytocin IM/IV is first-line uterotonic (ergometrine second-line; CI in hypertension) + bladder check, TXA & 4Ts',
    source: 'RANZCOG',
  },
  {
    topic: 'Emergency Contraception',
    older2009Approach: 'MCQ 2.106 (p. 81/170): Postinor-2 (2 × 750 µg levonorgestrel)',
    currentAustralianStandard: 'Single-dose levonorgestrel 1.5 mg ≤72 h, ulipristal 30 mg ≤120 h, or Cu-IUD ≤120 h (most effective)',
    source: 'FSRH / eTG / AMH',
  },
  {
    topic: 'BreastScreen Australia Age Range',
    older2009Approach: 'MCQ 3.135 (p. 262/471): Ages 50–70 years',
    currentAustralianStandard: 'Biennial mammogram ages 50–74 years (eligible to self-refer ages 40–49)',
    source: 'BreastScreen Australia / Red Book 10th',
  },
  {
    topic: 'Medical Registration Pathway',
    older2009Approach: 'Sec 1.4 (pp. 35–44): State-by-state medical board registration (pre-July 2010)',
    currentAustralianStandard: 'National registration via Ahpra / Medical Board of Australia',
    source: 'Ahpra / MBA',
  },
  {
    topic: 'Influenza Vaccine NIP Eligibility',
    older2009Approach: 'MCQ 2.065 (p. 66/142): Free only for ≥65 yrs and First Nations ≥50 yrs',
    currentAustralianStandard: 'Free for children 6 mo–<5 yrs, ALL First Nations ≥6 mo, ALL pregnant women, ≥65 yrs & risk groups',
    source: 'National Immunisation Program',
  },
  {
    topic: 'Pulmonary Embolism Imaging',
    older2009Approach: 'MCQ 1.22 (p. 34): V/Q scan (CTPA not listed)',
    currentAustralianStandard: 'CTPA is first-line in most hospitals (V/Q if contrast CI, severe renal impairment, or pregnancy)',
    source: 'TSANZ / eTG',
  },
  {
    topic: 'Tetanus Booster Vaccine',
    older2009Approach: 'MCQ 3.178 / 3.398 (pp. 305, 371): ADT vaccine',
    currentAustralianStandard: 'dTpa (or dT) per current Australian Immunisation Handbook',
    source: 'Australian Immunisation Handbook',
  },
  {
    topic: 'Adult Asthma Management',
    older2009Approach: 'SABA-only reliever acceptable for mild intermittent asthma',
    currentAustralianStandard: 'Low-dose ICS-formoterol anti-inflammatory reliever preferred over SABA-only',
    source: 'Australian Asthma Handbook',
  },
  {
    topic: 'Primary Spontaneous Pneumothorax',
    older2009Approach: 'Routine intercostal chest drain for moderate-large stable cases',
    currentAustralianStandard: 'Conservative observation or simple aspiration favoured in haemodynamically stable patients',
    source: 'TSANZ / Emergency Guidelines',
  },
  {
    topic: 'Acute Gout & Urate-Lowering Therapy',
    older2009Approach: 'Strict delay of allopurinol initiation for weeks in all patients',
    currentAustralianStandard: 'NSAID/low-dose colchicine/prednisolone for flare; continue established allopurinol; initiate early with prophylaxis if indicated',
    source: 'eTG Rheumatology',
  },
  {
    topic: 'Cardiovascular Risk Calculator',
    older2009Approach: 'Legacy Framingham-based 5-year risk tables',
    currentAustralianStandard: 'Australian CVD Risk (AusCVD) Calculator with reclassified risk thresholds',
    source: 'Heart Foundation / AusCVD 2023',
  },
];

export interface BlueBookSectionItem {
  section: string;
  title: string;
  range: string;
  notes: string;
}

/** Structure of the 2009 AMC Handbook of Multiple Choice Questions (805 book pp / 821 PDF pp). */
export const BLUE_BOOK_EXAM_STRUCTURE = {
  editors: 'Emeritus Prof Vernon C Marshall (Editor-in-Chief); Chair Board of Examiners: Richard R Doherty',
  millersPyramid: ['Knows (MCQ)', 'Knows How (Applied MCQ)', 'Shows How (Clinical OSCE)', 'Does (Workplace)'],
  scoringNote:
    '2009 handbook used a 0–500 scale (pass 250; mastery 300). Modern AMC CAT uses 150 items (120 scored + 30 pilot), computer-adaptive, with NO negative marking. Rasch/IRT calibration checks infit mean square 0.8–1.2, point-biserial >0.20, and difficulty −2.0 to +2.0.',
  sections: [
    { section: 'Sec 1', title: 'Exam Process & Sample MCQs', range: 'MCQs 1.1–1.22 (pp. 1–44)', notes: 'Miller’s Pyramid, standard-setting, Rasch IRT, pathways (pre-Ahpra)' },
    { section: 'Sec 2', title: 'Trial Examination (150 MCQs)', range: 'MCQs 2.001–2.150 (pp. 46–202)', notes: 'Multidisciplinary mock paper with full examiner commentaries' },
    { section: 'Sec 3', title: 'Annotated MCQs by Patient Group', range: 'MCQs 3.001–3.411 (pp. 204–637)', notes: 'PG1 3.001–3.228 · PG2 3.229–3.298 · PG3 3.299–3.326 · PG4 3.327–3.378 · PG5 3.379–3.411' },
    { section: 'Sec 4', title: 'Appendices & References', range: 'pp. 638–780', notes: 'Glossary, SI normal values (pp. 646–648), eponyms, wording table (pp. 673–674), 131 clinical presentations' },
    { section: 'Sec 5', title: 'Epilogue', range: 'Online 50-MCQ trial', notes: 'Transition preview to computer-delivered testing' },
  ] as BlueBookSectionItem[],
};

export interface BlueBookWordingRow {
  term: string;
  threshold: string;
}

/** Section 4.7 Table 1 (pp. 673–674) wording interpretation definitions for AMC MCQs. */
export const BLUE_BOOK_WORDING_GUIDE: BlueBookWordingRow[] = [
  { term: 'Invariable / Always / Never', threshold: '100% / 0% (absolute)' },
  { term: 'Nearly always / Extremely common', threshold: '>90%' },
  { term: 'Great majority / Very common', threshold: '>80%' },
  { term: 'Majority / Usual / Likely', threshold: '>50%' },
  { term: 'Unlikely', threshold: '<50%' },
  { term: 'Improbable', threshold: '<20%' },
];

export interface HandbookModuleCard {
  id: string;
  handbook: 'blue-book' | 'clinical-assessment' | 'talley-oconnor' | 'ranzcog' | 'master-boards';
  code: string;
  title: string;
  subject: AmcSubject;
  guidelineRef: string;
  summary: string;
  keyPoints: string[];
  linkedRoute: 'practice' | 'amc2' | 'qbank';
}

export const EXPANDED_HANDBOOK_MODULES: HandbookModuleCard[] = [
  // AMC Handbook of Clinical Assessment
  {
    id: 'hca-history-framework',
    handbook: 'clinical-assessment',
    code: 'HCA-01',
    title: 'Australian Structured History-Taking Framework',
    subject: 'Medicine',
    guidelineRef: 'AMC Clinical Assessment Standards',
    summary: 'Time-efficient 8-minute opening, open-to-closed questioning, ICE exploration, red flags & psychosocial screen.',
    keyPoints: [
      '0:00–1:00: Introduce role, verify patient ID/consent, open question without interruption',
      '1:00–4:30: Focused SOCRATES + targeted differential rule-outs + red-flag screen',
      '4:30–6:00: PMHx, Meds/OTC/Allergies, FHx, SNAP social history, ICE',
      '6:00–8:00: Summarise clearly, negotiate safe Australian management plan, safety-net',
    ],
    linkedRoute: 'amc2',
  },
  {
    id: 'hca-comm-rubric',
    handbook: 'clinical-assessment',
    code: 'HCA-02',
    title: 'SPIKES & Empathy Communication Rubric',
    subject: 'Psychiatry',
    guidelineRef: 'AMC Clinical Assessment Handbook',
    summary: 'Delivering distressing diagnoses, addressing anger/hesitancy, and verifying patient understanding with teach-back.',
    keyPoints: [
      'Setting & Perception: Ensure privacy, check what patient already understands',
      'Warning shot + chunk & check: Short jargon-free sentences with deliberate pauses',
      'Empathy & Exploration: Name the emotion before moving to logistics',
      'Shared next steps + written sheet + crisis contact numbers where appropriate',
    ],
    linkedRoute: 'amc2',
  },
  {
    id: 'hca-mgmt-checklist',
    handbook: 'clinical-assessment',
    code: 'HCA-03',
    title: 'Management Station 6-Step Checklist',
    subject: 'Pharmacology',
    guidelineRef: 'eTG / RACGP / AMC Clinical',
    summary: 'Structure every management station from resuscitation/safety to follow-up and medicolegal documentation.',
    keyPoints: [
      'Immediate safety & red flags (ED escalation, driving/Austroads, mandatory reporting)',
      'Clear plain-language diagnosis explanation & written handout/Action Plan',
      'Non-pharmacological + first-line Australian pharmacotherapy (dose, SE, monitoring)',
      'Allied health / GPMP / TCA / specialist referral + specific return precautions',
    ],
    linkedRoute: 'amc2',
  },
  {
    id: 'hca-physical-exam',
    handbook: 'clinical-assessment',
    code: 'HCA-04',
    title: 'Bedside Physical Exam Conduct & Chaperone Rules',
    subject: 'Surgery',
    guidelineRef: 'Medical Board of Australia / AMC',
    summary: 'Hand hygiene, explicit consent, proper exposure, pain checks, chaperone offer, and concise verbal synthesis.',
    keyPoints: [
      'Wash/gel hands BEFORE and AFTER patient contact (explicitly verbalised)',
      'Offer a chaperone for breast, pelvic, genital, or rectal examinations',
      'Narrate your logical sequence (WIPER: Wash, Intro, Permission, Exposure, Reposition)',
      'End with concise 2-line diagnostic synthesis + next bedside investigation',
    ],
    linkedRoute: 'amc2',
  },

  // Talley & O'Connor's Clinical Examination
  {
    id: 'to-cardio-signs',
    handbook: 'talley-oconnor',
    code: 'TO-01',
    title: 'Cardiovascular Signs & Murmur Differentiation',
    subject: 'Medicine',
    guidelineRef: "Talley & O'Connor 9th Edn",
    summary: 'High-yield bedside murmurs, JVP waveform anomalies, and dynamic manoeuvres tested in MCQs and OSCEs.',
    keyPoints: [
      'Aortic stenosis: Ejection systolic murmur radiating to carotids, slow-rising pulse',
      'Mitral regurgitation: Pansystolic murmur at apex radiating to axilla, softer S1',
      'Aortic regurgitation: Early diastolic murmur loudest leaning forward in expiration',
      'HOCM murmur INCREASES with Valsalva/standing; AS murmur decreases',
    ],
    linkedRoute: 'practice',
  },
  {
    id: 'to-resp-signs',
    handbook: 'talley-oconnor',
    code: 'TO-02',
    title: 'Respiratory Examination Matrix',
    subject: 'Medicine',
    guidelineRef: "Talley & O'Connor 9th Edn",
    summary: 'Rapid bedside differentiation of consolidation, pleural effusion, pneumothorax, collapse, and fibrosis.',
    keyPoints: [
      'Consolidation: Central trachea, dull percussion, bronchial breath sounds, increased vocal resonance',
      'Pleural effusion: Trachea away (large), stony dull, absent breath sounds, decreased VR',
      'Tension pneumothorax: Trachea away, hyper-resonant, shock — decompress immediately!',
      'Pulmonary fibrosis: Fine late-inspiratory Velcro crackles unaffected by coughing',
    ],
    linkedRoute: 'practice',
  },
  {
    id: 'to-neuro-signs',
    handbook: 'talley-oconnor',
    code: 'TO-03',
    title: 'UMN vs LMN & Cranial Nerve Localisation',
    subject: 'Medicine',
    guidelineRef: "Talley & O'Connor 9th Edn",
    summary: 'Localise stroke, spinal cord compression, Bell palsy, Horner syndrome, and cerebellar lesions cleanly.',
    keyPoints: [
      'UMN lesion: Hypertonia (spastic), brisk reflexes, upgoing Babinski, minimal wasting',
      'LMN lesion: Hypotonia, hyporeflexia, marked wasting, fasciculations',
      'Bell palsy (LMN CN VII): Forehead affected vs stroke (UMN CN VII): forehead spared',
      'Horner syndrome: Ptosis + miosis + anhidrosis — screen apical lung/carotid dissection',
    ],
    linkedRoute: 'amc2',
  },
  {
    id: 'to-ortho-gi',
    handbook: 'talley-oconnor',
    code: 'TO-04',
    title: 'Abdominal & MSK Special Bedside Tests',
    subject: 'Orthopaedics',
    guidelineRef: "Talley & O'Connor 9th Edn",
    summary: 'Key eponymous tests from surgical and musculoskeletal chapters for Part 1 vignettes and OSCE stations.',
    keyPoints: [
      'Murphy sign: Inspiratory arrest on RUQ palpation (acute cholecystitis)',
      'Lachman test: Most sensitive bedside test for ACL rupture',
      'Phalen/Tinel tests: Median nerve compression in carpal tunnel syndrome',
      'Ottawa Ankle Rules: Guides selective X-ray ordering to reduce unnecessary radiation',
    ],
    linkedRoute: 'practice',
  },

  // RANZCOG Obstetrics & Gynaecology Modules
  {
    id: 'ranzcog-gdm',
    handbook: 'ranzcog',
    code: 'RCOG-01',
    title: 'Gestational Diabetes Mellitus (GDM) — ADIPS/RANZCOG',
    subject: 'Obstetrics & Gynaecology',
    guidelineRef: 'RANZCOG / ADIPS Consensus',
    summary: 'Screening timing (24–28 weeks OGTT), early high-risk testing, diagnostic thresholds, targets & postpartum follow-up.',
    keyPoints: [
      '75 g OGTT at 24–28 wks: fasting ≥5.1, 1-hr ≥10.0, or 2-hr ≥8.5 mmol/L diagnoses GDM',
      'Early screening in 1st trimester for BMI ≥30, prior GDM, PCOS, high-risk ethnicity, FHx',
      'First-line: dietary therapy + exercise + capillary BG monitoring (target fasting <5.1, 2h <6.7)',
      'Postpartum 75 g OGTT at 6–12 weeks + lifelong diabetes screening every 1–3 years',
    ],
    linkedRoute: 'practice',
  },
  {
    id: 'ranzcog-preeclampsia',
    handbook: 'ranzcog',
    code: 'RCOG-02',
    title: 'Preeclampsia, Hypertension & Magnesium Sulphate',
    subject: 'Obstetrics & Gynaecology',
    guidelineRef: 'SOMANZ / RANZCOG 2024',
    summary: 'Prevention with low-dose aspirin, severe features recognition, safe antihypertensives, and eclampsia prophylaxis.',
    keyPoints: [
      'Aspirin 150 mg nocte from <16 wks to 36 wks + calcium if high risk',
      'BP ≥160/110 = acute emergency: oral nifedipine / IV labetalol / IV hydralazine',
      'IV Magnesium Sulphate for severe preeclampsia/eclampsia (monitor RR, patellar reflexes, urine output)',
      'Definitive cure is timely delivery after maternal stabilisation and fetal steroids (<34–35 wks)',
    ],
    linkedRoute: 'practice',
  },
  {
    id: 'ranzcog-ctg',
    handbook: 'ranzcog',
    code: 'RCOG-03',
    title: 'Intrapartum Fetal Surveillance (CTG Interpretation)',
    subject: 'Obstetrics & Gynaecology',
    guidelineRef: 'RANZCOG IFS Guidelines',
    summary: 'Systematic DR C BRAVADO framework for baseline, variability, accelerations, and decelerations.',
    keyPoints: [
      'Normal baseline: 110–160 bpm; normal baseline variability: 6–25 bpm',
      'Early decelerations: mirror contractions (head compression — benign)',
      'Late decelerations: nadir after peak of contraction (uteroplacental insufficiency!)',
      'Prolonged deceleration >2–3 min or absent variability + late decels = urgent escalation/delivery',
    ],
    linkedRoute: 'practice',
  },
  {
    id: 'ranzcog-contra-meno-onc',
    handbook: 'ranzcog',
    code: 'RCOG-04',
    title: 'Contraception, Menopause & Gynaecological Oncology',
    subject: 'Obstetrics & Gynaecology',
    guidelineRef: 'RANZCOG / Faculty of Sexual Health',
    summary: 'COCP Category 4 contraindications (migraine with aura!), LARC options, MHT principles & PMB workup.',
    keyPoints: [
      'Migraine WITH aura = absolute contraindication to oestrogen COCP (stroke risk)',
      'Emergency contraception: copper IUD (most effective ≤5d), ulipristal (≤5d), levonorgestrel (≤3d)',
      'Postmenopausal bleeding (PMB) = endometrial cancer until excluded via TVUS + biopsy',
      'Cervical Screening Test: 5-yearly HPV test ages 25–74; self-collection offered equitably',
    ],
    linkedRoute: 'practice',
  },

  // Primary-care & aged-care Australian guideline summaries (Red Book / White Book / Silver Book themes)
  {
    id: 'au-red-book-preventive',
    handbook: 'master-boards',
    code: 'AU-RED',
    title: 'Preventive Screening & Immunisation (Red Book 10th)',
    subject: 'Medicine',
    guidelineRef: 'RACGP Red Book 10th Edn (08/2025) / NIP (07/2026)',
    summary: 'Australian population screening intervals (incl. NLCSP July 2025), AusCVD, and pregnancy/NIP standards.',
    keyPoints: [
      'Lung cancer (NLCSP, launched 1 Jul 2025): 2-yearly LDCT ages 50–70, asymptomatic, ≥30 pack-years, current or quit ≤10 yrs',
      'Bowel cancer (NBCSP): 2-yearly iFOBT ages 45–74 (program mails 50–74; GP orders 45–50); Cervical (NCSP): 5-yearly HPV CST 25–74',
      'BreastScreen: 2-yearly mammogram ages 50–74 (self-refer from 40); AusCVD q5y ages 45–79 (ATSI 30–79, DM 35–79)',
      'Pregnancy: RSV Abrysvo ONLY 28–36 wks (never Arexvy); GDM ADIPS 2025 75 g 2-hr POGTT 24–28 wks (not HbA1c); Shingrix ≥65',
    ],
    linkedRoute: 'practice',
  },
  {
    id: 'au-white-book-dfv',
    handbook: 'master-boards',
    code: 'AU-WHT',
    title: 'Abuse, Domestic & Family Violence (LIVES Framework)',
    subject: 'Psychiatry',
    guidelineRef: 'RACGP White Book (DFV)',
    summary: 'Trauma-informed primary care recognition, safe private questioning, safety planning, and mandatory reporting.',
    keyPoints: [
      'Always ask alone (never in front of partner/family/children); use accredited interpreter',
      'WHO/RACGP LIVES: Listen, Inquire about needs, Validate, Enhance safety, Support connection',
      '1800RESPECT (1800 737 732), Lifeline (13 11 14), 000 if immediate danger to life',
      'Mandatory child protection reporting applies in Australian states/territories when child is at risk',
    ],
    linkedRoute: 'amc2',
  },
  {
    id: 'au-silver-book-aged',
    handbook: 'master-boards',
    code: 'AU-SLV',
    title: 'Aged Care & Urinary Incontinence (Silver Book 5th)',
    subject: 'Medicine',
    guidelineRef: 'RACGP Silver Book 5th Edn — Part A',
    summary: '5-step assessment using DIPPERS (Grade B), subtype differentiation, PBS-funded OAB/BPH prescribing, and avoiding routine IDC.',
    keyPoints: [
      'Transient reversible causes: DIPPERS (Delirium, Infection, Pharmaceuticals, Psychological, Excess fluid, Restricted mobility, Stool impaction — Grade B)',
      'Workup: 3-day bladder chart, urinalysis ± M/C (caution re: asymp bacteriuria), portable bladder scan (PVR >100 mL needs further ix; normal ~500 mL)',
      'OAB meds: oxybutynin ONLY PBS-funded option (start 2.5 mg PO nocte, stop if no benefit 4–6 wks); mirabegron CI if BP ≥180/≥110 mmHg',
      'Avoid IDC for incontinence alone (reserve for chronic urinary retention); National Continence Helpline 1800 330 066',
    ],
    linkedRoute: 'practice',
  },
];

export interface MasterBoardsArchetype {
  step: number;
  questionStem: string;
  cognitiveFocus: string;
  examTip: string;
}

/** 5 core clinical reasoning question archetypes (adapted from Master the Boards Step 2 CK, 4th Edn). */
export const MASTER_BOARDS_QUESTION_ARCHETYPES: MasterBoardsArchetype[] = [
  {
    step: 1,
    questionStem: 'What is the most likely diagnosis?',
    cognitiveFocus: 'Pattern recognition from age, risk factors, temporal course & cardinal physical signs',
    examTip: 'Anchor on the single most discriminating clue rather than generic symptoms like fever or fatigue.',
  },
  {
    step: 2,
    questionStem: 'What is the best initial diagnostic test?',
    cognitiveFocus: 'Fast, safe, inexpensive, readily available screening/triage test to confirm direction',
    examTip: 'Never pick an invasive or slow gold-standard test before a bedside screen (e.g., ECG, TSH, urinalysis, CXR).',
  },
  {
    step: 3,
    questionStem: 'What is the most accurate diagnostic test?',
    cognitiveFocus: 'Definitive gold-standard confirmation (biopsy, angiography, PCR, DEXA, specific serology)',
    examTip: 'Read carefully: “most accurate” often differs from “first test” (e.g., echocardiogram vs troponin vs angiography).',
  },
  {
    step: 4,
    questionStem: 'Which physical finding is most likely associated?',
    cognitiveFocus: 'Link pathophysiology directly to bedside signs, murmurs, reflexes & manoeuvres',
    examTip: 'Know dynamic maneuvers (Valsalva increases HOCM; leaning forward reveals AR; inspiratory pause = Murphy sign).',
  },
  {
    step: 5,
    questionStem: 'What is the best initial therapy / most appropriate next step?',
    cognitiveFocus: 'Immediate stabilisation & first-line Australian protocol BEFORE definitive/second-line steps',
    examTip: 'ABCDE + life-threats always trump tests. Check US→AU conversions (IM adrenaline, ICS-formoterol, oral vanc).',
  },
];

export interface UsToAuConversionRow {
  topic: string;
  usTextHabit: string;
  australianStandard: string;
  auSource: string;
}

/** Essential conversions when translating US Step 2 CK reasoning into AMC CAT answers. */
export const US_TO_AU_CONVERSIONS: UsToAuConversionRow[] = [
  {
    topic: 'Bowel Cancer Screening',
    usTextHabit: 'Colonoscopy starting age 50 every 10 years',
    australianStandard: 'NBCSP 2-yearly iFOBT for average-risk adults ages 45–74 (July 2024 update)',
    auSource: 'RACGP Red Book 10th Edn',
  },
  {
    topic: 'Cervical Cancer Screening',
    usTextHabit: 'Pap smear starting age 21 every 3 years',
    australianStandard: '5-yearly HPV Cervical Screening Test (CST) ages 25–74 with universal self-collection',
    auSource: 'National Cervical Screening Program',
  },
  {
    topic: 'Clostridioides difficile',
    usTextHabit: 'Oral metronidazole first-line (older 2017 texts)',
    australianStandard: 'Oral vancomycin or fidaxomicin first-line (metronidazole only if unavailable/mild alternative)',
    auSource: 'eTG Antibiotic / GI',
  },
  {
    topic: 'Adult Asthma Step 1',
    usTextHabit: 'SABA-only reliever as needed',
    australianStandard: 'Low-dose ICS-formoterol anti-inflammatory reliever preferred over SABA-only',
    auSource: 'Australian Asthma Handbook',
  },
  {
    topic: 'Hepatitis C Therapy',
    usTextHabit: 'Genotype-specific ledipasvir/sofosbuvir',
    australianStandard: 'Pan-genotypic sofosbuvir/velpatasvir or glecaprevir/pibrentasvir (PBS subsidised)',
    auSource: 'eTG Liver / ASHM',
  },
  {
    topic: 'Lab Units (SI vs US)',
    usTextHabit: 'mg/dL (glucose ≥126, LDL <70, BUN/Cr 20:1)',
    australianStandard: 'SI mmol/L & µmol/L (fasting glucose ≥7.0 mmol/L; GDM ≥5.1/10.0/8.5; Cr 60–110 µmol/L)',
    auSource: 'RCPA Manual',
  },
  {
    topic: 'Drug Nomenclature',
    usTextHabit: 'Acetaminophen, albuterol, epinephrine, meperidine',
    australianStandard: 'Paracetamol, salbutamol, adrenaline, pethidine (use frusemide/furosemide awareness)',
    auSource: 'AMH / TGA',
  },
  {
    topic: 'Emergency & Support Lines',
    usTextHabit: '911, Poison Control, 988',
    australianStandard: '000 (Emergency), Poisons Info 13 11 26, Lifeline 13 11 14, 1800RESPECT (1800 737 732)',
    auSource: 'Australian Health Services',
  },
  {
    topic: 'Consent, Privacy & Law',
    usTextHabit: 'HIPAA, US Supreme Court cases, 50-state rules',
    australianStandard: 'Privacy Act 1988, Rogers v Whitaker (material risk), State Mental Health Acts, Austroads',
    auSource: 'Medical Board of Australia',
  },
  {
    topic: 'Child Protection Reporting',
    usTextHabit: 'US CPS hotlines',
    australianStandard: 'Mandatory reporting to state/territory Child Protection authority when significant harm suspected',
    auSource: 'Australian State Legislation',
  },
  {
    topic: 'CVD Absolute Risk',
    usTextHabit: 'ASCVD Pooled Cohort Equations (10-yr %)',
    australianStandard: 'AusCVD 2023 Calculator (5-year CVD risk thresholds)',
    auSource: 'Heart Foundation AU',
  },
  {
    topic: 'Hypertension Cut-offs',
    usTextHabit: 'AHA/ACC ≥130/80 Stage 1 HTN',
    australianStandard: 'Australian ≥140/90 clinic (or ≥135/85 home/ABPM) guided by absolute CVD risk',
    auSource: 'Heart Foundation / eTG',
  },
];

export interface BiostatsQuickRefItem {
  term: string;
  formula: string;
  meaning: string;
  trap: string;
}

/** High-yield Biostatistics & Epidemiology reference (adapted from Master the Boards Section 15). */
export const BIOSTATS_QUICK_REF: BiostatsQuickRefItem[] = [
  {
    term: 'Sensitivity',
    formula: 'TP / (TP + FN)',
    meaning: 'Detects disease when present. High sensitivity = SNOUT (rules OUT disease if negative).',
    trap: 'Lowering the test cutoff increases sensitivity but decreases specificity.',
  },
  {
    term: 'Specificity',
    formula: 'TN / (TN + FP)',
    meaning: 'Excludes healthy people. High specificity = SPIN (rules IN disease if positive).',
    trap: 'Unaffected by disease prevalence — unlike PPV and NPV.',
  },
  {
    term: 'PPV & NPV',
    formula: 'PPV = TP/(TP+FP) · NPV = TN/(TN+FN)',
    meaning: 'Probability that a positive/negative result is truly correct in that population.',
    trap: 'As prevalence rises, PPV increases and NPV decreases.',
  },
  {
    term: 'ARR, RRR & NNT',
    formula: 'ARR = CER − EER · NNT = 1 / ARR',
    meaning: 'NNT = number of patients treated to prevent 1 bad outcome (always round UP).',
    trap: 'Relative Risk Reduction (RRR) exaggerates small benefits; check ARR & NNT!',
  },
  {
    term: 'NNH (Harm)',
    formula: 'NNH = 1 / AR (attributable risk)',
    meaning: 'Number exposed to cause 1 adverse event. Compare NNH against NNT.',
    trap: 'Confusing odds ratio (OR) with relative risk (RR) when outcome is common.',
  },
  {
    term: 'Cohort vs Case-Control',
    formula: 'Cohort = RR · Case-Control = OR',
    meaning: 'Cohort tracks exposure → outcome (incidence). Case-control is best for rare diseases.',
    trap: 'Case-control studies CANNOT calculate true incidence or prevalence.',
  },
  {
    term: 'SD vs SEM & 95% CI',
    formula: 'SEM = SD / √n · 68/95/99.7% rule',
    meaning: '95% CI for RR/OR crossing 1.0 (or difference crossing 0) = NOT statistically significant.',
    trap: 'Larger sample size shrinks SEM and narrows CI without reducing intrinsic SD.',
  },
  {
    term: 'Type I (α) vs Type II (β)',
    formula: 'α = False +ve · Power = 1 − β',
    meaning: 'Type I rejects a true null (wrongly claims drug works). Type II misses a real effect.',
    trap: 'Increasing sample size is the cleanest way to boost statistical power.',
  },
  {
    term: 'Key Bias Types',
    formula: 'Lead-time · Length-time · Berkson · Recall',
    meaning: 'Lead-time: earlier diagnosis looks like longer survival. Berkson: hospital selection bias.',
    trap: 'Hawthorne effect: subjects alter behaviour simply because they know they are observed.',
  },
];

export interface MasterBoardsSectionMap {
  section: string;
  title: string;
  amcSubject: AmcSubject;
  highYieldFocus: string;
}

/** All 15 Master the Boards Step 2 CK sections mapped to AMC MasterFLO's 11 subjects. */
export const MASTER_BOARDS_SECTIONS: MasterBoardsSectionMap[] = [
  { section: '01', title: 'Internal Medicine (Cardio, ID, Endo, Pulm, Rheum, Haem, GI, Neuro, Nephro, Onc)', amcSubject: 'Medicine', highYieldFocus: 'Murmurs, acid-base/RTA, endocrine testing order, HIV/HBV serology, meningitis LP timing' },
  { section: '02', title: 'Preventive Medicine & Screening', amcSubject: 'Medicine', highYieldFocus: 'Map directly to RACGP Red Book 10th Edn: NBCSP 45–74, NCSP 25–74, NIP vaccines' },
  { section: '03', title: 'Dermatology', amcSubject: 'Dermatology', highYieldFocus: 'Bullous diseases, SJS/TEN, psoriasis vs eczema, skin cancers & melanoma depth' },
  { section: '04', title: 'Surgery', amcSubject: 'Surgery', highYieldFocus: 'Post-op fever 5 Ws, trauma ABCDE, bowel obstruction, GI bleed & breast triple assessment' },
  { section: '05', title: 'Sports Medicine & MSK', amcSubject: 'Orthopaedics', highYieldFocus: 'Lachman/McMurray, rotator cuff impingement, ankle rules, stress fractures, compartment syndrome' },
  { section: '06', title: 'ENT (Ear, Nose & Throat)', amcSubject: 'ENT', highYieldFocus: 'Sudden SNHL, vertigo (BPPV vs labyrinthitis vs Meniere), epiglottitis, epistaxis' },
  { section: '07', title: 'Paediatrics', amcSubject: 'Paediatrics', highYieldFocus: 'Neonatal jaundice, febrile infant, croup vs bronchiolitis, vaccines & safeguarding' },
  { section: '08', title: 'Obstetrics', amcSubject: 'Obstetrics & Gynaecology', highYieldFocus: 'GDM (ADIPS SI units), preeclampsia, third-trimester bleeding, CTG & PPH' },
  { section: '09', title: 'Gynaecology', amcSubject: 'Obstetrics & Gynaecology', highYieldFocus: 'Ectopic, PCOS, endometriosis, PMB workup, HPV CST & contraception eligibility' },
  { section: '10', title: 'Radiology Test Selection', amcSubject: 'Surgery', highYieldFocus: 'Best initial vs most accurate imaging (US vs CT vs MRI vs V/Q vs CTPA vs DEXA)' },
  { section: '11', title: 'Ophthalmology', amcSubject: 'Ophthalmology', highYieldFocus: 'Acute angle-closure glaucoma, CRAO vs CRVO, orbital cellulitis, uveitis, temporal arteritis' },
  { section: '12', title: 'Psychiatry', amcSubject: 'Psychiatry', highYieldFocus: 'Suicide risk, delirium vs dementia, psychosis, mood stabilisers, eating disorders & MHA' },
  { section: '13', title: 'Emergency Medicine & Toxicology', amcSubject: 'Pharmacology', highYieldFocus: 'Paracetamol NAC, TCA/beta-blocker/opioid/salicylate/organophosphate toxidromes & shock' },
  { section: '14', title: 'Medical Ethics & Law', amcSubject: 'Psychiatry', highYieldFocus: 'Convert to AU law: Rogers v Whitaker, capacity, confidentiality, mandatory reporting, White Book DFV' },
  { section: '15', title: 'Biostatistics & Epidemiology', amcSubject: 'Medicine', highYieldFocus: 'Sensitivity/Specificity, PPV/NPV, ARR/NNT, RR vs OR, bias, CI & hypothesis errors' },
];

// ---------------------------------------------------------------------------
// RACGP Red Book 10th Edition (Last updated: 01 08 2025; NIP table 27/07/2026)
// ---------------------------------------------------------------------------

export interface RedBookScreeningRow {
  program: string;
  targetAge: string;
  modalityAndInterval: string;
  keyRulesAndTraps: string;
  pages: string;
}

export const RED_BOOK_10_SCREENING_ROWS: RedBookScreeningRow[] = [
  {
    program: 'Lung Cancer (NLCSP — launched 1 Jul 2025)',
    targetAge: '50–70 years',
    modalityAndInterval: '2-yearly low-dose CT (LDCT)',
    keyRulesAndTraps:
      'Asymptomatic; current smoker OR quit ≤10 yrs; ≥30 pack-years tobacco cigarettes (NOT vaping; quitting NOT mandatory). Unsuitable: >200 kg, unable to lie flat 5 min arms overhead, symptomatic lung infection <12 wks, chest CT <12 m or planned <3 m. ≥20% mortality reduction; ~1 in 30 overdiagnosis. ~3% have high/very high-risk nodule (48% lung cancer); once enrolled, smoking history eligibility is not reassessed; pack-yrs exclude vaping.',
    pages: 'pp. 64–70',
  },
  {
    program: 'Bowel Cancer (NBCSP)',
    targetAge: '45–74 years',
    modalityAndInterval: '2-yearly iFOBT',
    keyRulesAndTraps:
      'NBCSP mails kits 50–74; GP orders for 45–50. Cat 1 (98%): iFOBT only. Cat 2 (1–2%): colonoscopy q5y from 50 or 10 yrs younger than youngest affected relative. Cat 3 (<1%): colonoscopy q5y from 40 or 10 yrs younger. Consider aspirin 100 mg daily ages 45–70 if higher-than-average risk.',
    pages: 'pp. 53–61',
  },
  {
    program: 'Cervical Cancer (NCSP)',
    targetAge: '25–74 years',
    modalityAndInterval: '5-yearly HPV CST (self- or clinician-collected)',
    keyRulesAndTraps:
      'Universal self-collection option; exit test aged 70–74 (if negative, stop). Never screen <25 years (Strong against). Practice point: single HPV test aged 20–24 only if sexual debut <14 yrs & unvaccinated. 1 dose 9vHPV ages 9–26 (3 doses immunocompromised).',
    pages: 'pp. 48–51',
  },
  {
    program: 'Breast Cancer (BreastScreen Australia)',
    targetAge: '50–74 years',
    modalityAndInterval: '2-yearly mammogram',
    keyRulesAndTraps:
      'Self-refer from age 40; not recommended ≥75. Do NOT use stand-alone MRI (average risk, Strong), thermography, or routine clinical breast exam.',
    pages: 'pp. 40–45',
  },
  {
    program: 'Prostate Cancer (PSA Shared Decision)',
    targetAge: '50–69 avg · 45–69 mod · 40–69 high',
    modalityAndInterval: '2-yearly PSA (informed consent first)',
    keyRulesAndTraps:
      'PSA >3.0 µg/L: repeat in 1–3 months (+ free/total ratio if 3.0–5.5). Do NOT screen if life expectancy <7 yrs. No routine DRE (Strong against). ERSPC NNS = 246 at 21 yrs; mod risk = brother/father <60 or multiple FDRs; high risk = 3 affected FDRs; mpMRI preferred before biopsy.',
    pages: 'pp. 78–81',
  },
  {
    program: 'CVD & Atrial Fibrillation',
    targetAge: '45–79 (ATSI 30–79, DM 35–79)',
    modalityAndInterval: 'AusCVD risk assessment q5y; BP ≥18y opportunistic',
    keyRulesAndTraps:
      'No routine coronary artery calcium (CAC) scoring (Strong against). Opportunistic pulse/auscultation for AF in adults ≥65 yrs (Strong). Auto BP machines may miss AF; suspect primary aldosteronism if BP >150/100 ×3, ≥4 meds, or hypokalaemia; severe mental illness = 6× CVD mortality; no general-pop Lp(a) screen.',
    pages: 'pp. 96–108',
  },
  {
    program: 'Chronic Kidney Disease (CKD)',
    targetAge: 'At-risk adults',
    modalityAndInterval: 'eGFR + uACR yearly (DM/HTN) or q2y',
    keyRulesAndTraps:
      'Every 2 years for CVD, obesity, smoking, or family history of kidney failure. Post-AKI: yearly ×3 yrs then q2y; cooked meat <4 h, trimethoprim & extreme muscle mass skew eGFR.',
    pages: 'pp. 109–112',
  },
  {
    program: 'Type 2 Diabetes',
    targetAge: '>40 years (ATSI ≥18)',
    modalityAndInterval: 'AUSDRISK q3y (>40); yearly blood test ATSI ≥18',
    keyRulesAndTraps:
      'AUSDRISK ≥12 (high risk) → fasting blood glucose or HbA1c every 3 years. South/SE Asian BMI 23–27.4 overweight / ≥27.5 obese; waist ≥94/102 cm (M), ≥80/88 cm (F); HbA1c 6.0–6.4% repeat 1 yr; HbA1c ≥6.5% repeat to confirm.',
    pages: 'pp. 242–246, 256–257',
  },
  {
    program: 'Pregnancy & NIP (Table 27/07/2026)',
    targetAge: 'Antenatal / ≥65 years',
    modalityAndInterval: 'RSV Abrysvo 28–36 wks; ADIPS 2025 GDM 24–28 wks',
    keyRulesAndTraps:
      'RSV vaccine Abrysvo ONLY in pregnancy (NOT Arexvy). GDM: 75 g 2-hr POGTT (NOT HbA1c). Folic acid 0.4 mg (5 mg high risk) + iodine 150 µg. EPDS/ANRQ early + 6–12 wks PP. Side sleeping ≥28 wks. Shingrix 2 doses ≥65. Routine IPAV screen in pregnancy (Strong). No high-dose Vit A/C/E (Strong). Carrier screen CF/SMA/FXS (MBS 73451); iodine 150 µg contraindicated in Graves\' disease; Omega-3 800 mg DHA + 100 mg EPA if low; caffeine ≤200 mg/day; preterm <32 wks/<2000 g HepB booster at 12 mo unless anti-HBs ≥10 mIU/mL; aQIV (Fluad Quad) preferred ≥65 yrs.',
    pages: 'pp. 154–158, 283–320',
  },
  {
    program: 'Osteoporosis (FRAX & DXA)',
    targetAge: '≥50 yrs with risk factors',
    modalityAndInterval: 'FRAX → DXA if MOF ≥10% (no repeat <2 yrs)',
    keyRulesAndTraps:
      'General-pop BMD Strong against. Treat if T-score ≤−2.5, or −1.5 to −2.5 with MOF ≥20% or hip ≥3%. Vit D only if <50 nmol/L (or institutionalised high risk); calcium only if <1300 mg/day during OP Rx. Fragility fracture = presumptive Dx.',
    pages: 'pp. 273–277',
  },
  {
    program: 'Falls & Frailty',
    targetAge: 'Falls ≥65 (ATSI ≥50) · Frailty ≥75',
    modalityAndInterval: 'Falls q12m (Strong) · Frailty q12m (65–74 w/ risks q1–3y)',
    keyRulesAndTraps:
      '3KQ falls screen; gait speed ≤0.8 m/s or TUG >15 s = intermediate risk (physio/balance). Frailty: Fried ≥3/5 (wt loss ≥4 kg/yr, exhaustion, weak grip, gait >5 s/4 m, low activity); TUG >10 s.',
    pages: 'pp. 182–186, 338–341',
  },
  {
    program: 'Alcohol, Anxiety, Dementia & IPAV',
    targetAge: '≥18 yrs · Antenatal IPAV',
    modalityAndInterval: 'AUDIT-C q2y · GAD-2 PRN · IPAV antenatal (Strong)',
    keyRulesAndTraps:
      'NHMRC alcohol: ≤10 std drinks/wk & ≤4/day (1 AU std drink = 10 g); none <18/pregnant/breastfeeding (Strong). Dementia general-pop Strong against (tools: SMMSE, GPCOG, KICA-Cog First Nations, RUDAS CALD). GAD-2 ≥3 = anxiety case-finding. IPAV: Strong against general pop, Strong FOR pregnancy; ask ALONE (LIVES/CARE).',
    pages: 'pp. 188–214',
  },
  {
    program: 'Skin Cancer & Adolescent/Child',
    targetAge: 'Risk-stratified · 3–5 yrs vision',
    modalityAndInterval: 'High risk ≥q12m · Very high risk 6-monthly + TBP',
    keyRulesAndTraps:
      'Average-risk routine skin checks generally not recommended; very high risk (CDKN2A or prev melanoma + atypical naevi/multiple primary/FH) = 6-monthly full exam + TBP + dermoscopy; sunscreen UV ≥3. Adolescents: HEEADSSS. Amblyopia vision screen once aged 3–5 yrs (NOT <3 yrs). Urinary incontinence 3IQ.',
    pages: 'pp. 83–87, 124, 359–368',
  },
];

export const RED_BOOK_10_DO_NOT_SCREEN: string[] = [
  'Bladder, ovarian, pancreatic, oral, testicular & thyroid cancer (avg asymptomatic)',
  'Coeliac disease, thyroid dysfunction, dementia & suicide (general pop)',
  'Eating disorders, adolescent idiopathic scoliosis, hearing ≥50 yrs & OSA/insomnia',
  'Routine CAC scoring (Strong), general BMD, & general-pop IPAV screening',
  'Routine DRE alongside PSA (Strong) & cervical screening <25 yrs (Strong)',
  'Vision screening <3 yrs, asymptomatic Mycoplasma genitalium & high-dose Vit A/C/E in pregnancy (Strong)',
];

// ---------------------------------------------------------------------------
// RACGP White Book 5th Edition (Abuse and violence — Last updated: 13 04 2022)
// ---------------------------------------------------------------------------

export interface WhiteBookFramework {
  name: string;
  acronymOrSteps: string;
  clinicalUse: string;
}

export const WHITE_BOOK_5_FRAMEWORKS: WhiteBookFramework[] = [
  {
    name: '8 Rs of Primary Care Response (Tool 1.1)',
    acronymOrSteps: 'Be ready · Recognise · Respond · Explore risk · Review · Refer · Reflect · Respect',
    clinicalUse: 'Overarching practice-wide structure for safe, trauma-informed DFV care (note: Respect, not Record).',
  },
  {
    name: 'CATCH (Practitioner Readiness)',
    acronymOrSteps: 'Commitment · Advocacy · Trust · Collaboration · Health system',
    clinicalUse: 'Enables clinician readiness to identify and respond to DFV (Hegarty et al., PLoS One 2020;15:e0234067).',
  },
  {
    name: 'WHO LIVES (First-Line Support)',
    acronymOrSteps: 'Listen · Inquire about needs · Validate · Enhance safety · Support connection',
    clinicalUse: 'Immediate empathetic response following any disclosure of intimate partner abuse.',
  },
  {
    name: 'CARE (Trauma-Informed)',
    acronymOrSteps: 'Choice & control · Action & advocacy · Recognition & understanding · Emotional connection (Ch. 4) — also p. 17/370: Consider · Acknowledge · Respond · Empower',
    clinicalUse: 'Restores survivor autonomy and avoids re-traumatisation in ongoing follow-up consultations (Tarzia et al., BMJ Open 2020).',
  },
  {
    name: 'Blue Knot 5 Principles',
    acronymOrSteps: 'Safety · Trustworthiness · Choice · Collaboration · Empowerment',
    clinicalUse: 'Applied across adult survivors of complex childhood trauma and violence.',
  },
  {
    name: 'Telehealth Safety Protocol (Ch. 2 & 12)',
    acronymOrSteps: 'Yes/no safety check first ("Are you alone?" / "Is it safe to ask how you are going?") · Safe callback window · Code word',
    clinicalUse: 'If unsafe, arrange a time to call back; establish a code phrase (e.g. "Thanks, but I\'m not interested") to end abruptly.',
  },
  {
    name: 'Same-GP & MBCP Rule (Ch. 5)',
    acronymOrSteps: 'Separate GPs for survivor & perpetrator · Refer perpetrator to accredited MBCP',
    clinicalUse: 'Protects survivor safety/confidentiality; avoid anger management or couples counselling while abuse continues.',
  },
  {
    name: 'EASI Elder Abuse Screen (Tool 15.1, Ch. 15)',
    acronymOrSteps: 'Q.1–Q.5 asked patient alone · Q.6 answered by doctor within past 12 months',
    clinicalUse: 'Screens older adults (Aboriginal & Torres Strait Islander aged care eligibility from age 50) for suspected abuse or neglect.',
  },
  {
    name: 'Dadirri & Cultural Safety (Ch. 16)',
    acronymOrSteps: 'Dadirri (deep listening) · Yarning · Whole-of-family & Elder-informed healing',
    clinicalUse: 'Recognises colonisation & lateral violence; Dardi Munwurro 24-hr Aboriginal men\'s crisis line: 1800 435 799.',
  },
  {
    name: 'ABC Clinician Self-Care (Ch. 8)',
    acronymOrSteps: 'Awareness · Balance · Connection (personal, professional & organisational)',
    clinicalUse: 'Saakvitne & Pearlman framework preventing compassion fatigue, burnout, and vicarious trauma.',
  },
  {
    name: 'VIC MARAM, FVISS & CISS (Supp. Ch.)',
    acronymOrSteps: 'GPs & primary care nurses are prescribed ISEs from 19 April 2021',
    clinicalUse: 'Permits risk-focused information sharing under Victorian FVISS/CISS alongside the MARAM Framework.',
  },
];

export interface WhiteBookTimelineRow {
  intervention: string;
  window: string;
  notes: string;
}

export const WHITE_BOOK_5_SEXUAL_ASSAULT_TIMELINE: WhiteBookTimelineRow[] = [
  { intervention: 'Emergency contraception: Cu-IUD', window: '≤120 hours', notes: 'Most effective option; discuss STI cover. Note: trans men may also need EC.' },
  { intervention: 'Emergency contraception: Ulipristal 30 mg', window: '≤120 hours', notes: 'Delay progestogen contraception 5 days after dose.' },
  { intervention: 'Emergency contraception: Levonorgestrel 1.5 mg', window: '≤72 hours', notes: 'Some efficacy up to 96 hours; check weight/interactions.' },
  { intervention: 'Pregnancy test', window: '3 weeks post-assault', notes: 'Confirm negative even if EC given.' },
  { intervention: 'STI screening', window: 'Baseline + 2, 6 & 12 wks', notes: 'Chlamydia, gonorrhoea, syphilis, HIV, Hep B/C.' },
  { intervention: 'HIV PEP', window: '≤72 hours', notes: 'Start as early as possible (ideally <24 h) for 28 days.' },
  { intervention: 'Hepatitis B prophylaxis', window: 'HBIG ≤72 h (up to 14 d) · Vaccine ≤14 d', notes: 'Guided by survivor immunity & assailant risk.' },
  { intervention: 'Forensic medical examination', window: '≤72 hours, up to 7 d (rarely 10 d)', notes: 'If delayed, avoid showering & bag clothes separately; offer even if showered. Legal action possible regardless of exam.' },
];

export interface WhiteBookCrisisLine {
  service: string;
  number: string;
  scope: string;
}

export const WHITE_BOOK_5_CRISIS_LINES: WhiteBookCrisisLine[] = [
  { service: '1800RESPECT', number: '1800 737 732', scope: 'National DFV & sexual assault (24/7)' },
  { service: 'Lifeline', number: '13 11 14', scope: 'Crisis support & suicide prevention (24/7)' },
  { service: 'Kids Helpline', number: '1800 55 1800', scope: 'Ages 5–25 counselling (24/7)' },
  { service: 'MensLine Australia', number: '1300 364 277', scope: 'Men’s relationship & crisis support' },
  { service: "Men's Referral Service", number: '1300 766 491', scope: 'People using violent behaviour' },
  { service: 'Blue Knot Foundation', number: '1300 657 380', scope: 'Complex childhood trauma survivors' },
  { service: 'OPAN (Elder Abuse)', number: '1800 700 600', scope: 'Older Persons Advocacy Network' },
  { service: 'Disability Abuse Hotline', number: '1800 880 052', scope: 'National Disability Abuse & Neglect' },
  { service: 'QLife', number: '1800 184 527', scope: 'LGBTIQ+ peer support & referral' },
  { service: 'Dardi Munwurro', number: '1800 435 799', scope: 'First Nations men’s crisis line' },
  { service: 'TIS National (Interpreters)', number: '131 450', scope: 'Doctors priority line: 1300 131 450' },
];

export const WHITE_BOOK_5_KEY_FACTS = {
  strangulationRisk: 'Non-fatal strangulation carries 7.48× higher homicide risk; ~50% have NO visible external neck marks; LOC within 5–10 s. ED red flags: new/evolving neuro deficits, neck bruising (esp. carotid), carotid bruits, LOC (esp. incontinence), ongoing dysphagia/dyspnoea.',
  separationRisk: 'Separation or ending the relationship accounts for 40–50% of intimate partner homicides.',
  mandatoryReporting: "Adult DV mandatory reporting: NT ONLY (DFV Act 2007). Child abuse: ALL states/territories for doctors (<18 nationally; <16 NSW, <17 VIC) — varies by type per Table 9.5 (ACT/QLD physical+sexual; VIC physical+sexual where parents haven't/won't protect; WA sexual; NT any adult; NSW/TAS incl. DV exposure; SA physical/sexual/emotional/neglect).",
  updatedDate: 'Last updated: 13 04 2022 · 428 pp (430 PDF pp)',
};

// ---------------------------------------------------------------------------
// RACGP Silver Book 5th Edition — Part A: Urinary Incontinence (pp. 1–9)
// ---------------------------------------------------------------------------

export const SILVER_BOOK_5_INCONTINENCE = {
  epidemiology: [
    '~5% of adults aged 65–84 experience severe incontinence, rising >5× to 28% aged ≥85 years.',
    '3 in 4 Australians in supported accommodation have severe incontinence; 87% of ACAT respondents cite it as a major deciding factor for RACF entry.',
    'Estimated national cost $1.6B/year ($1.3B in RACFs). Urinary incontinence is NOT a normal physiological part of ageing.',
    'Nocturnal polyuria = >33% of total daily urine produced at night in older people (>20% in younger people).',
  ],
  dippersMnemonic: [
    { letter: 'D', cause: 'Delirium' },
    { letter: 'I', cause: 'Infection (UTI)' },
    { letter: 'P', cause: 'Pharmaceuticals (diuretics, SSRIs, anticholinergics, opioids, α-blockers, sedatives)' },
    { letter: 'P', cause: 'Psychological (depression, anxiety)' },
    { letter: 'E', cause: 'Excess fluid intake / output (caffeine, alcohol, hyperglycaemia, CCF)' },
    { letter: 'R', cause: 'Restricted mobility / dexterity / environmental obstacles' },
    { letter: 'S', cause: 'Stool impaction (constipation)' },
  ],
  subtypes: [
    { name: 'Urge', mechanism: 'Detrusor overactivity — strong sudden urge to void (meds, atrophy, UTI, BPH, neuro).' },
    { name: 'Stress', mechanism: 'Raised intra-abdominal pressure (cough, laugh, lift) — urethral sphincter weakness/hypermobility.' },
    { name: 'Chronic retention (overflow)', mechanism: 'Overdistended/poorly contractile bladder — continuous/intermittent dribbling (BPH, mass, faecal impaction, neurogenic).' },
    { name: 'Functional / behavioural', mechanism: 'Otherwise continent; unable to reach toilet in time or cognitively recognise need (arthritis, dementia, Parkinson’s).' },
    { name: 'Mixed', mechanism: 'Combination of urge and stress incontinence (common post-prostatectomy or pelvic floor weakness).' },
  ],
  fiveStepWorkup: [
    { step: 1, label: 'Evaluation', detail: 'Assess LUT + general medical/functional/cognitive status; identify reversible causes with DIPPERS (Grade B).' },
    { step: 2, label: 'Detailed history', detail: 'Frequency, volume, pads, fluids (caffeine/alcohol), bowels, obstetric/surgical history, psychosocial impact.' },
    { step: 3, label: 'Medication review', detail: 'Urge: diuretics/SSRIs/AChEIs · Stress: α-blockers · Retention: anticholinergics/verapamil/pseudoephedrine/opioids · Functional: psychotropics.' },
    { step: 4, label: 'Focused examination', detail: 'Use validated frailty tool (Level 1), mobility/cognition, abdo, gynae, rectal (impaction/prostate/tone), perineal skin, lower-limb neuro.' },
    { step: 5, label: 'Basic investigations', detail: 'Urinalysis ± M/C (Grade C — caution re: common asymp bacteriuria), 3-day bladder chart, portable bladder scan (PVR >100 mL needs ix; normal ~500 mL).' },
  ],
  pharmacotherapy: [
    { drug: 'Topical oestrogen cream', status: 'Atrophic vaginitis', note: 'Improves incontinence and reduces recurrent UTIs.' },
    { drug: 'Oxybutynin', status: 'ONLY PBS-funded OAB drug', note: 'Start 2.5 mg PO nocte (max 5 mg TDS, rarely tolerated in frail elderly); stop if no benefit 4–6 wks. Transdermal causes less dry mouth.' },
    { drug: 'Solifenacin / Darifenacin', status: 'Non-PBS OAB', note: 'M3-selective; darifenacin has fewer CNS effects (consider if cognitive impairment).' },
    { drug: 'Mirabegron', status: 'Non-PBS OAB (β3-agonist)', note: 'No anticholinergic side effects; CONTRAINDICATED if severe uncontrolled HTN (BP ≥180/≥110 mmHg).' },
    { drug: 'Dutasteride–tamsulosin', status: 'PBS (BPH)', note: 'Preferred option for geriatric cohort. Prazosin (PBS) lowers BP & ↑ falls. Tamsulosin alone = DVA only.' },
  ],
  drainageAndSupport: [
    'Indwelling catheter (IDC): AVOID for incontinence alone (CAUTI, bypassing, blockage). Reserve for chronic urinary retention to prevent hydronephrosis/renal failure.',
    'National Continence Helpline: 1800 330 066 · Subsidies: CAPS (ineligible for most RACF residents) and SWEP (Victoria).',
    'Specialist referral triggers: persistent haematuria, pelvic pain, suspected pelvic mass, symptomatic prolapse, suspected neurological disease, voiding difficulty, poor response to initial therapy, unclear subtype.',
  ],
};

// ---------------------------------------------------------------------------
// Kaplan Medical USMLE Step 2 Pediatrics (261 pp, 23 ch) → Australian RCH/NIP Map
// ---------------------------------------------------------------------------

export interface KaplanPaediatricsAuRow {
  domain: string;
  coreKaplanTopics: string;
  auGuidelineOrConversion: string;
  amcSubject: AmcSubject;
}

export const KAPLAN_PAEDIATRICS_AU_MAP: KaplanPaediatricsAuRow[] = [
  {
    domain: 'Immunisations & Preventive',
    coreKaplanTopics: '2014 US CDC childhood vaccine schedule (p. 53), catch-up rules, live vaccine contraindications.',
    auGuidelineOrConversion: 'REPLACE with current Australian NIP (incl. maternal Abrysvo 28–36 wks, MenB/MenACWY, Rotarix/RotaTeq, funded programs).',
    amcSubject: 'Paediatrics',
  },
  {
    domain: 'Newborn & Resuscitation',
    coreKaplanTopics: 'APGAR, RDS vs TTN vs MAS vs CDH, NEC, pathologic vs physiologic jaundice, kernicterus, TORCH.',
    auGuidelineOrConversion: 'Convert bilirubin to SI µmol/L (1 mg/dL ≈ 17.1 µmol/L). Follow ANZCOR neonatal resuscitation & RCH jaundice charts.',
    amcSubject: 'Paediatrics',
  },
  {
    domain: 'Respiratory & Bronchiolitis',
    coreKaplanTopics: 'Croup vs epiglottitis, foreign body aspiration, bronchiolitis, CF (sweat Cl >60 mmol/L), SIDS supine sleep.',
    auGuidelineOrConversion: 'RCH Bronchiolitis CPG: supportive care ONLY (no routine salbutamol, steroids, adrenaline, or antibiotics). Use IM/nebulised adrenaline + dexamethasone for croup.',
    amcSubject: 'Paediatrics',
  },
  {
    domain: 'Genetics, Growth & Development',
    coreKaplanTopics: 'T21/18/13, Turner, Klinefelter, Prader-Willi vs Angelman, VACTERL/CHARGE, BA vs CA, developmental milestones.',
    auGuidelineOrConversion: 'Plot growth on WHO (0–2 yrs) and CDC/Australian charts; refer red-flag developmental regression early.',
    amcSubject: 'Paediatrics',
  },
  {
    domain: 'Behavioural, Enuresis & Safeguarding',
    coreKaplanTopics: 'Primary enuresis (bell & pad alarm 1st-line), non-accidental fracture/burn patterns, skeletal survey <2 yrs.',
    auGuidelineOrConversion: 'Pharmacotherapy for enuresis = desmopressin (NOT imipramine). Mandatory child protection reporting in ALL AU states/territories.',
    amcSubject: 'Paediatrics',
  },
  {
    domain: 'Cardiology & Rheumatology',
    coreKaplanTopics: 'Innocent vs shunt vs cyanotic (5 Ts) murmurs, coarctation, Kawasaki (IVIG + aspirin), Jones criteria.',
    auGuidelineOrConversion: 'High-risk Australian Acute Rheumatic Fever (RHD Australia) Jones criteria differ from US (monoarthritis/arthralgia & lower fever cut-offs).',
    amcSubject: 'Paediatrics',
  },
  {
    domain: 'GI, Renal & Endocrine',
    coreKaplanTopics: 'Pyloric stenosis, duodenal atresia, intussusception, Hirschsprung, malrotation/volvulus, HUS (no abx), PSGN vs MCD, testicular torsion (<6h), CAH (21-OH), congenital hypothyroidism.',
    auGuidelineOrConversion: 'Use SI units for electrolytes/glucose/creatinine; HUS avoidance of antibiotics holds in eTG/RCH guidelines.',
    amcSubject: 'Paediatrics',
  },
  {
    domain: 'Ortho, Haem-Onc, Neuro & ID',
    coreKaplanTopics: 'DDH, Perthes vs SCFE vs transient synovitis, Wilms vs neuroblastoma, ALL, ITP, febrile seizures, GBS, Duchenne, meningitis, pertussis, measles/roseola/fifth/scarlet/EBV, Tanner staging.',
    auGuidelineOrConversion: 'Follow RCH/eTG empiric meningitis & sepsis dosing (ceftriaxone/cefotaxime ± vancomycin; benzylpenicillin if meningococcal suspected pre-hospital).',
    amcSubject: 'Paediatrics',
  },
];

// ---------------------------------------------------------------------------
// John Murtagh's General Practice — 9th Edition (2025, 1,556 pp, 12 Parts / 128 Ch)
// Editors: Prof John Murtagh AO, Dr Justin Coleman, Dr Clare Murtagh, Dr Sarah Metcalfe
// ---------------------------------------------------------------------------

export interface MurtaghPartSummary {
  part: string;
  chapters: string;
  title: string;
  highYieldFocus: string;
}

export interface MurtaghGuidelineOverride {
  topic: string;
  murtaghNote: string;
  currentAuOverride: string;
  source: string;
}

export const MURTAGH_9_OVERVIEW = {
  meta: '9th Edition (© 2025) · McGraw-Hill Australia · 12 Parts, 128 Chapters, 1,556 pp · Editors: J. Murtagh AO, J. Coleman, C. Murtagh, S. Metcalfe.',
  safeDiagnosticModel: [
    { step: '1', label: 'Probability diagnosis', detail: 'Most common, statistically likely cause for age/sex/context.' },
    { step: '2', label: 'Serious disorders not to be missed', detail: 'Vascular, Infective, Cancer — plus Malignancy, Metabolic, Infection, Infarction.' },
    { step: '3', label: 'Conditions often missed (pitfalls)', detail: 'Easy-to-overlook diagnoses requiring active probing.' },
    { step: '4', label: 'Masquerades', detail: 'Check 7 Primary & 7 Other Masquerades before labelling symptoms functional.' },
    { step: '5', label: 'Is the patient trying to tell me something?', detail: 'Hidden psychosocial agenda, DFV, anxiety, depression, or cancer fear.' },
  ],
  promptAcronym: [
    { letter: 'P', meaning: 'Probability diagnosis' },
    { letter: 'R', meaning: 'Red flags (serious disorders not to miss)' },
    { letter: 'O', meaning: 'Often missed (pitfalls)' },
    { letter: 'M', meaning: 'Masquerades' },
    { letter: 'P', meaning: 'Patient wants to (ICE / expectations)' },
    { letter: 'T', meaning: 'Tell me something (hidden agenda)' },
  ],
  primaryMasquerades: [
    'Depression',
    'Diabetes mellitus',
    'Drugs (iatrogenic & illicit)',
    'Anaemia',
    'Thyroid & other endocrine/metabolic',
    'Spinal dysfunction',
    'Urinary tract infection (UTI)',
  ],
  otherMasquerades: [
    'Chronic kidney disease (CKD)',
    'Malignant disease (lymphoma, lung, ovary, kidney, myeloma)',
    'HIV / AIDS',
    'Baffling bacterial (syphilis, TB, IE, brucellosis, chlamydia)',
    'Baffling viral / protozoal (EBV, TORCH, Hep A–E, mosquito-borne)',
    'Neurological (PD, GBS, MG, MS, myopathy, SOL, migraine)',
    'Connective tissue / vasculitis (SLE, SSc, PM/DM, Sjögren, PAN, GCA)',
  ],
  clinicalRules: [
    {
      title: '3-Strikes Rule (Ch 2, p. 11)',
      detail: 'If no clear diagnosis emerges after 3 consultations, stop, re-evaluate from scratch, and consider referral.',
    },
    {
      title: 'Litigation High-Risk Areas (Ch 1, pp. 4–5)',
      detail: 'Diagnostic error accounts for ~30%. Top risk presentations: acute abdominal pain, acute chest pain, head injury, sick/febrile child <2 yrs, dyspnoea/cough, and headache.',
    },
    {
      title: 'Adolescent HEADSSS (Ch 89, p. 1053)',
      detail: 'Home, Education/Employment, Eating/Exercise, Activities/peers, Drugs/alcohol, Sexuality, Suicide/depression, Safety/violence. Medicare card from age 15; Gillick competence applies.',
    },
    {
      title: 'Refugee Health ASSK (Ch 127, p. 1465)',
      detail: 'Ask language & accredited interpreter (TIS 131 450), Settlement, Screening (physical/mental), Support networks, Kindness.',
    },
    {
      title: 'First Nations Health (Ch 126, pp. 1449–1457)',
      detail: 'Life expectancy gap ~8.8 yrs (men) & ~8.1 yrs (women, AIHW 2022). Respect Women’s/Men’s/Sorry business. Treat AOM with immediate antibiotics (CSOM risk), high RHD/ARF suspicion, CARPA Standard Treatment Manual.',
    },
    {
      title: 'Emergency & Envenomation (Ch 119, pp. 1353–1371)',
      detail: 'Anaphylaxis: adrenaline 0.5 mg (0.5 mL 1:1000) IM lateral mid-thigh q5min (paed 10 mcg/kg = 0.01 mL/kg). Snake/funnel-web/blue-ringed octopus/cone shell: pressure immobilisation + splint (no wash/cut/tourniquet/VDK). Box jellyfish/Irukandji: vinegar (no PIB). Bluebottle & stonefish: hot water 45°C 20 min (NO vinegar).',
    },
  ],
  parts: [
    { part: 'Part 1', chapters: 'Ch 1–8', title: 'Basis of general practice', highYieldFocus: 'Consulting skills, communication, counselling, SNAP/NEAT, EBM, inspection.' },
    { part: 'Part 2', chapters: 'Ch 9–23', title: 'Diagnostic perspective', highYieldFocus: 'Safe Diagnostic Model, PROMPT, 7 Primary & 7 Other Masquerades.' },
    { part: 'Part 3', chapters: 'Ch 24–66', title: 'Presenting symptoms', highYieldFocus: 'Abdo pain, chest pain, headache, dyspnoea, dizziness, fever, fatigue, joints, urinary.' },
    { part: 'Part 4', chapters: 'Ch 67–70', title: 'Mental health', highYieldFocus: 'Mood disorders, acutely disturbed patient, anxiety, difficult behaviours.' },
    { part: 'Part 5', chapters: 'Ch 71–81', title: 'Chronic disease management', highYieldFocus: 'Asthma, COPD, CVD/CHF, HTN, lipids, CKD, obesity, osteoporosis, chronic pain.' },
    { part: 'Part 6', chapters: 'Ch 82–89', title: 'Child & adolescent health', highYieldFocus: 'Sick child, surgical problems, rashes, child abuse, emergencies, HEADSSS.' },
    { part: 'Part 7', chapters: 'Ch 90–100', title: "Women's health", highYieldFocus: 'Cervical screening, contraception, breast, AUB/PALM-COEIN, menopause, antenatal/postnatal.' },
    { part: 'Part 8', chapters: 'Ch 101–105', title: "Men's health", highYieldFocus: 'Androgen deficiency, acute scrotum, inguinal lumps, penis & prostate disorders.' },
    { part: 'Part 9', chapters: 'Ch 106–109', title: 'Sexual health', highYieldFocus: 'Subfertility/PCOS, PLISSIT/gender, STIs, intimate partner violence & assault.' },
    { part: 'Part 10', chapters: 'Ch 110–118', title: 'Problems of the skin', highYieldFocus: 'Diagnostic approach, steroid potency, pruritus, ulcers, pigmented lesions/melanoma.' },
    { part: 'Part 11', chapters: 'Ch 119–123', title: 'Accident & emergency', highYieldFocus: 'DRSABCD, envenomation, doctor’s bag PBS, stroke/TIA, VTE, wounds/burns/fractures.' },
    { part: 'Part 12', chapters: 'Ch 124–128', title: 'Health of specific groups', highYieldFocus: 'Elderly (Rules of 7 / DEMENTIA), palliative, First Nations, refugee ASSK, travel medicine.' },
  ] as MurtaghPartSummary[],
};

export const MURTAGH_9_GUIDELINE_OVERRIDES: MurtaghGuidelineOverride[] = [
  {
    topic: 'Lung cancer screening',
    murtaghNote: 'Ch 32 (p. 415) still states no optimal screening method exists for lung cancer (including LDCT).',
    currentAuOverride: 'OVERRIDE with NLCSP (launched 1 Jul 2025): 2-yearly LDCT ages 50–70, asymptomatic, current or quit ≤10 yrs, ≥30 pack-yrs tobacco cigarettes.',
    source: 'RACGP Red Book 10th / NLCSP',
  },
  {
    topic: 'Urinary incontinence mnemonic',
    murtaghNote: 'Ch 64 (p. 799) prints DIAPPERS (including Atrophy & Stool impaction).',
    currentAuOverride: 'Note discrepancy vs Silver Book 5th Edn Box 1 (p. 4), which explicitly uses DIPPERS (Grade B).',
    source: 'RACGP Silver Book 5th Edn',
  },
  {
    topic: 'Bowel cancer screening age',
    murtaghNote: 'Ch 31 (p. 400) correctly gives 45–74 q2y iFOBT, while older Ch 6 (p. 60) still mentions 50–74.',
    currentAuOverride: 'Use 45–74 yrs 2-yearly iFOBT (GP orders for 45–49; NBCSP mails kits 50–74).',
    source: 'RACGP Red Book 10th / NBCSP',
  },
  {
    topic: 'Adult asthma reliever',
    murtaghNote: 'Ch 72 includes updated Asthma Handbook ICS-formoterol figure alongside legacy Table 72.2 (SABA prn).',
    currentAuOverride: 'Prefer low-dose ICS-formoterol anti-inflammatory reliever over SABA-only therapy in adults/adolescents.',
    source: 'Australian Asthma Handbook',
  },
  {
    topic: 'Clostridioides difficile infection',
    murtaghNote: 'Ch 34 (p. 431) lists oral metronidazole 400 mg TDS for mild disease vs oral vancomycin/fidaxomicin for severe.',
    currentAuOverride: 'Current eTG prefers oral vancomycin 125 mg QID (or fidaxomicin) first-line over metronidazole for initial CDI.',
    source: 'eTG Complete (Gastrointestinal)',
  },
];
