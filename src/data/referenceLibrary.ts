export interface LabRangeEntry {
  id: string;
  category: 'Biochemistry' | 'Haematology' | 'Endocrinology' | 'Lipids & Cardiac' | 'Renal & Bone' | 'Blood Gas';
  analyte: string;
  range: string;
  unit: string;
  notes: string;
  source: string;
  year: number;
}

export interface DrugFormularyEntry {
  id: string;
  name: string;
  drugClass: string;
  adultDose: string;
  pbsStatus: 'General Benefit' | 'Restricted Benefit' | 'Authority Required' | 'Not PBS Listed';
  pbsNote: string;
  renalCaution: string;
  pregnancyCategory: string;
  source: string;
  year: number;
}

export interface GuidelineSummaryEntry {
  id: string;
  title: string;
  subject: string;
  edition: string;
  year: number;
  summary: string;
  keyThresholds: string[];
}

export const AUSTRALIAN_LAB_RANGES: LabRangeEntry[] = [
  { id: 'lab-na', category: 'Biochemistry', analyte: 'Sodium (Na+)', range: '135 – 145', unit: 'mmol/L', notes: 'Assess volume status and serum osmolality if <135 or >145.', source: 'RCPA Manual', year: 2025 },
  { id: 'lab-k', category: 'Biochemistry', analyte: 'Potassium (K+)', range: '3.5 – 5.2', unit: 'mmol/L', notes: 'Obtain urgent ECG if K+ >6.0 mmol/L or <2.8 mmol/L.', source: 'RCPA Manual', year: 2025 },
  { id: 'lab-hco3', category: 'Biochemistry', analyte: 'Bicarbonate (HCO3-)', range: '22 – 32', unit: 'mmol/L', notes: 'Calculate anion gap: Na - (Cl + HCO3); normal ~8–16 mmol/L.', source: 'RCPA Manual', year: 2025 },
  { id: 'lab-cr', category: 'Renal & Bone', analyte: 'Creatinine (adult)', range: 'M: 60–110 · F: 45–90', unit: 'µmol/L', notes: 'Interpret alongside CKD-EPI eGFR (normal ≥60 mL/min/1.73 m²).', source: 'RCPA Manual', year: 2025 },
  { id: 'lab-glu', category: 'Endocrinology', analyte: 'Fasting plasma glucose', range: '3.9 – 5.5', unit: 'mmol/L', notes: 'Diabetes diagnostic threshold: fasting ≥7.0 mmol/L or 2h OGTT ≥11.1 mmol/L.', source: 'RACGP / ADS', year: 2024 },
  { id: 'lab-hba1c', category: 'Endocrinology', analyte: 'HbA1c', range: '4.0 – 5.6 (20–38)', unit: '% (mmol/mol)', notes: 'Diabetes diagnostic cut-off: ≥6.5% (48 mmol/mol) confirmed on repeat test.', source: 'RACGP / ADS', year: 2024 },
  { id: 'lab-tsh', category: 'Endocrinology', analyte: 'TSH', range: '0.4 – 4.0', unit: 'mU/L', notes: 'Use trimester-specific targets in pregnancy (lower in T1).', source: 'RCPA Manual', year: 2025 },
  { id: 'lab-ca', category: 'Renal & Bone', analyte: 'Corrected calcium', range: '2.10 – 2.60', unit: 'mmol/L', notes: 'Correct for albumin or measure ionised calcium in critical illness.', source: 'RCPA Manual', year: 2025 },
  { id: 'lab-hb', category: 'Haematology', analyte: 'Haemoglobin (Hb)', range: 'M: 130–180 · F: 115–165', unit: 'g/L', notes: 'Pregnancy threshold for anaemia: <110 g/L (T1/T3) or <105 g/L (T2).', source: 'RCPA Manual', year: 2025 },
  { id: 'lab-wcc', category: 'Haematology', analyte: 'White cell count (WCC)', range: '4.0 – 11.0', unit: '×10⁹/L', notes: 'Physiologically raised up to ~15 ×10⁹/L in pregnancy.', source: 'RCPA Manual', year: 2025 },
  { id: 'lab-plt', category: 'Haematology', analyte: 'Platelets', range: '150 – 400', unit: '×10⁹/L', notes: 'Consider HIT, ITP, or pre-eclampsia/HELLP with acute drop.', source: 'RCPA Manual', year: 2025 },
  { id: 'lab-ferritin', category: 'Haematology', analyte: 'Serum ferritin', range: '30 – 300', unit: 'µg/L', notes: 'Acute-phase reactant; <30 µg/L confirms iron deficiency in adults.', source: 'RCPA / RCH', year: 2025 },
  { id: 'lab-ldl', category: 'Lipids & Cardiac', analyte: 'LDL cholesterol', range: '<2.0 (secondary <1.4–1.8)', unit: 'mmol/L', notes: 'Guided by Australian CVD Risk Calculator (2023) overall risk.', source: 'Heart Foundation', year: 2024 },
  { id: 'lab-trop', category: 'Lipids & Cardiac', analyte: 'hs-Troponin I/T', range: 'Assay-specific (<99th %ile)', unit: 'ng/L', notes: 'Repeat serial sample per hospital ACS pathway (0/1h or 0/2h).', source: 'CSANZ / NHF', year: 2025 },
  { id: 'lab-ph', category: 'Blood Gas', analyte: 'Arterial pH', range: '7.35 – 7.45', unit: 'pH units', notes: 'PaCO2 35–45 mmHg; PaO2 80–100 mmHg on room air; lactate <2.0 mmol/L.', source: 'RCPA Manual', year: 2025 },
];

export const AUSTRALIAN_DRUG_FORMULARY: DrugFormularyEntry[] = [
  {
    id: 'rx-amox',
    name: 'Amoxicillin',
    drugClass: 'Beta-lactam antibiotic (aminopenicillin)',
    adultDose: '1 g orally 8-hourly (mild CAP) or 500 mg 8-hourly',
    pbsStatus: 'General Benefit',
    pbsNote: 'Listed without authority for routine susceptible bacterial infections.',
    renalCaution: 'Reduce frequency if CrCl <30 mL/min.',
    pregnancyCategory: 'Category A (safe)',
    source: 'AMH & eTG Antibiotic',
    year: 2025,
  },
  {
    id: 'rx-metformin',
    name: 'Metformin (IR / XR)',
    drugClass: 'Biguanide (first-line T2DM)',
    adultDose: 'Start 500 mg daily with food; titrate to max 2 g/day',
    pbsStatus: 'General Benefit',
    pbsNote: 'Standard PBS listing for type 2 diabetes mellitus.',
    renalCaution: 'Max 1 g/day if eGFR 30–45; contraindicated if eGFR <30 mL/min/1.73 m².',
    pregnancyCategory: 'Category C (used under specialist care for GDM)',
    source: 'AMH & eTG Diabetes',
    year: 2025,
  },
  {
    id: 'rx-adrenaline',
    name: 'Adrenaline (epinephrine)',
    drugClass: 'Sympathomimetic (alpha/beta agonist)',
    adultDose: 'Anaphylaxis: 0.5 mg (0.5 mL of 1:1000) IM mid-anterolateral thigh',
    pbsStatus: 'Authority Required',
    pbsNote: 'EpiPen / Anapen autoinjectors require PBS Authority (Streamlined or phone) for anaphylaxis risk.',
    renalCaution: 'No dose adjustment in acute resuscitation.',
    pregnancyCategory: 'Category A in emergency anaphylaxis',
    source: 'ASCIA & AMH',
    year: 2025,
  },
  {
    id: 'rx-perindopril',
    name: 'Perindopril',
    drugClass: 'ACE inhibitor',
    adultDose: '2.5–5 mg orally daily; check UEC & BP in 1–2 weeks',
    pbsStatus: 'General Benefit',
    pbsNote: 'First-line for hypertension, HFrEF, and diabetic nephropathy.',
    renalCaution: 'Avoid if bilateral renal artery stenosis; monitor eGFR/K+ (accept <25% eGFR dip initially).',
    pregnancyCategory: 'Category D (contraindicated in pregnancy)',
    source: 'AMH & Heart Foundation',
    year: 2025,
  },
  {
    id: 'rx-empagliflozin',
    name: 'Empagliflozin / Dapagliflozin',
    drugClass: 'SGLT2 inhibitor',
    adultDose: '10 mg orally once daily',
    pbsStatus: 'Authority Required',
    pbsNote: 'PBS Streamlined Authority for T2DM with inadequate glycaemic control or HFrEF/CKD criteria.',
    renalCaution: 'Reduced glycaemic efficacy when eGFR <45; withhold during acute illness/fasting (euglycaemic DKA).',
    pregnancyCategory: 'Category D (avoid)',
    source: 'AMH & PBS Schedule',
    year: 2025,
  },
  {
    id: 'rx-apixaban',
    name: 'Apixaban',
    drugClass: 'Direct factor Xa inhibitor (DOAC)',
    adultDose: 'AF: 5 mg orally twice daily (2.5 mg BD if ≥2 of: age ≥80, ≤60 kg, Cr ≥133 µmol/L)',
    pbsStatus: 'Authority Required',
    pbsNote: 'PBS Authority Required (Streamlined) for non-valvular AF with CHA2DS2-VA risk criteria or VTE.',
    renalCaution: 'Avoid if CrCl <25 mL/min; check renal & hepatic function yearly.',
    pregnancyCategory: 'Category C (avoid; use LMWH in pregnancy)',
    source: 'AMH & CSANZ',
    year: 2025,
  },
  {
    id: 'rx-salbutamol',
    name: 'Salbutamol',
    drugClass: 'Short-acting beta-2 agonist (SABA)',
    adultDose: '100 mcg/puff pMDI via spacer; acute asthma 4–12 puffs every 20 min',
    pbsStatus: 'General Benefit',
    pbsNote: 'Schedule 3 Pharmacist Only OTC or PBS prescription for asthma/COPD.',
    renalCaution: 'No adjustment; monitor K+ and heart rate with high-dose use.',
    pregnancyCategory: 'Category A (safe)',
    source: 'AMH & Australian Asthma Handbook',
    year: 2025,
  },
  {
    id: 'rx-lithium',
    name: 'Lithium carbonate',
    drugClass: 'Mood stabiliser',
    adultDose: 'Titrate to 12-hour trough level 0.6–0.8 mmol/L (maintenance)',
    pbsStatus: 'General Benefit',
    pbsNote: 'Monitor lithium, eGFR, TSH, calcium every 3–6 months.',
    renalCaution: 'Strictly renally cleared; avoid NSAIDs, thiazides, ACEi interaction spikes.',
    pregnancyCategory: 'Category D (specialist risk-benefit counselling)',
    source: 'AMH & RANZCP',
    year: 2025,
  },
];

export const GUIDELINE_SUMMARIES: GuidelineSummaryEntry[] = [
  {
    id: 'gs-cap',
    title: 'Community-Acquired Pneumonia (Mild vs Moderate vs Severe)',
    subject: 'Medicine',
    edition: 'eTG Antibiotic',
    year: 2025,
    summary: 'Severity drives empiric therapy. Mild outpatient CAP receives high-dose amoxicillin 1 g orally 8-hourly (or doxycycline for atypical/non-severe penicillin allergy). Moderate/severe CAP requires IV benzylpenicillin + doxycycline/azithromycin or ceftriaxone + azithromycin.',
    keyThresholds: ['CORB score ≥2 suggests severe disease', 'SpO2 <92% or SBP <90 mmHg warrants ED resuscitation', 'Review antibiotic step-down at 48 hours'],
  },
  {
    id: 'gs-murtagh',
    title: 'Murtagh 5-Question Safe Diagnostic Strategy',
    subject: 'General Practice & Preventive Health',
    edition: "John Murtagh's GP, 9th Edition",
    year: 2025,
    summary: 'Structured clinical safety net used heavily in AMC 1 and AMC 2 consultations to rule out life-threatening pathology and hidden agendas.',
    keyThresholds: [
      '1. Probability diagnosis',
      '2. Serious disorders not to be missed (red flags)',
      '3. Pitfalls commonly missed',
      '4. Seven masquerades (depression, diabetes, drugs, anaemia, thyroid, spinal, UTI)',
      '5. Is the patient trying to tell me something else?',
    ],
  },
  {
    id: 'gs-redbook',
    title: 'RACGP Red Book — Australian Cancer Screening Intervals',
    subject: 'General Practice & Preventive Health',
    edition: '10th Edition',
    year: 2024,
    summary: 'Routine asymptomatic population screening recommendations across Australia.',
    keyThresholds: [
      'Cervical Screening Test (HPV): age 25–74, every 5 years',
      'National Bowel Cancer Screening (iFOBT): age 45–74, every 2 years (updated 2024)',
      'BreastScreen mammogram: women age 50–74, every 2 years (free 40–74)',
    ],
  },
  {
    id: 'gs-rch-croup',
    title: 'RCH Croup & Acute Paediatric Fever Management',
    subject: 'Paediatrics',
    edition: 'RCH CPG',
    year: 2025,
    summary: 'Dexamethasone 0.15–0.6 mg/kg oral single dose is indicated for all severities of croup; add nebulised adrenaline (0.5 mL/kg of 1:1000, max 5 mL) if stridor at rest or marked distress.',
    keyThresholds: ['Avoid agitating a child with upper airway obstruction', 'Febrile infant <3 months requires urgent paediatric sepsis evaluation', 'Paracetamol 15 mg/kg/dose (4–6h, max 60 mg/kg/day)'],
  },
  {
    id: 'gs-ectopic',
    title: 'Early Pregnancy Bleeding & Ectopic Pregnancy Safety',
    subject: 'Obstetrics & Gynaecology',
    edition: 'RANZCOG / Australian CPG',
    year: 2025,
    summary: 'Any reproductive-age female with abdominal pain or vaginal bleeding requires a pregnancy test. Confirm haemodynamic stability, rhesus status (RhD), quantitative beta-hCG, and transvaginal ultrasound.',
    keyThresholds: ['Shoulder-tip pain + syncope = ruptured ectopic until proven otherwise', 'Check RhD group for Anti-D eligibility per NBA criteria', 'Provide strict ED return precautions for haemodynamically stable PUL'],
  },
  {
    id: 'gs-acs',
    title: 'Acute Coronary Syndrome & Chest Pain Triage',
    subject: 'Emergency & Critical Care',
    edition: 'CSANZ / National Heart Foundation',
    year: 2025,
    summary: 'Immediate 12-lead ECG within 10 minutes of arrival, aspirin 300 mg orally (chewed), GTN if no contraindication, serial hs-troponin pathway, and urgent reperfusion for STEMI (primary PCI <90 min or fibrinolysis if transfer >120 min).',
    keyThresholds: ['ECG interpretation within 10 min of triage', 'Avoid nitrates in RV infarction or recent PDE-5 inhibitor use', 'Discharge only after serial troponin + risk stratification'],
  },
];
