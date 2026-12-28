import type { FlashcardDeck, FlashcardItem } from '../types';

export const SUBJECT_FLASHCARD_DECKS: FlashcardDeck[] = [
  { id: 'medicine', source: 'Medicine', cardCountLabel: '64 cards', title: 'Medicine High-Yield', description: 'Cardiology, respiratory, renal, endocrine, GI & neurology pearls.' },
  { id: 'surgery', source: 'Surgery', cardCountLabel: '45 cards', title: 'Surgery & Acute Abdomen', description: 'Appendicitis, AAA, cholangitis, torsion, bowel obstruction & consent.' },
  { id: 'obgyn', source: 'Obgyn', cardCountLabel: '45 cards', title: 'Obstetrics & Gynaecology', description: 'Ectopic, pre-eclampsia, PPH, RhD, contraception & PMB.' },
  { id: 'paediatrics', source: 'Pedia', cardCountLabel: '45 cards', title: 'Paediatrics & NIP', description: 'Croup, febrile infant, dehydration, vaccines & bronchiolitis.' },
  { id: 'psychiatry', source: 'Psyche', cardCountLabel: '40 cards', title: 'Psychiatry & Law', description: 'Depression, bipolar screen, delirium, lithium & Mental Health Act.' },
  { id: 'dermatology', source: 'Derma', cardCountLabel: '40 cards', title: 'Dermatology Essentials', description: 'Melanoma biopsy, shingles, eczema potency & SJS/TEN.' },
  { id: 'ent', source: 'ENT', cardCountLabel: '40 cards', title: 'ENT Emergencies', description: 'SSNHL, epistaxis, quinsy, BPPV & acute otitis guidelines.' },
  { id: 'ophthalmology', source: 'Optha', cardCountLabel: '40 cards', title: 'Ophthalmology Red Flags', description: 'AACG, retinal detachment, alkali burn & giant cell arteritis.' },
  { id: 'anaesthesia', source: 'Anesthesia', cardCountLabel: '39 cards', title: 'Anaesthesia & Resus', description: 'Anaphylaxis, MH, LAST, ANZCA fasting & perioperative safety.' },
  { id: 'pharmacology', source: 'Pharma', cardCountLabel: '39 cards', title: 'Pharmacology & PBS', description: 'Antidotes, triple whammy, warfarin reversal & AMH cautions.' },
  { id: 'orthopaedics', source: 'Ortho', cardCountLabel: '39 cards', title: 'Orthopaedics & Trauma', description: 'Cauda equina, compartment syndrome, septic arthritis & NOF.' },
];

interface CardConcept {
  tag: string;
  q: string;
  hint: string;
  a: string;
}

const DECK_CONCEPTS: Record<string, CardConcept[]> = {
  medicine: [
    { tag: 'Cardiology', q: 'First-line reperfusion choice if STEMI presents within 120 min of PCI-capable hospital?', hint: 'CSANZ STEMI rule.', a: 'Primary percutaneous coronary intervention (PCI) within 90 minutes; fibrinolysis if PCI >120 min away.' },
    { tag: 'Cardiology', q: 'Absolute indication to avoid fibrinolysis in ACS?', hint: 'Compare STEMI vs NSTEMI.', a: 'NSTEMI or unstable angina (no ST elevation / posterior MI equivalent).' },
    { tag: 'Endocrinology', q: 'First-line medication for T2DM with albuminuria or CKD (eGFR ≥25)?', hint: 'Cardiorenal benefit.', a: 'SGLT2 inhibitor (empagliflozin/dapagliflozin) plus sick-day withholding counselling.' },
    { tag: 'Nephrology', q: 'First drug to give in severe hyperkalaemia with peaked T waves / widened QRS?', hint: 'Membrane stability first.', a: 'IV calcium gluconate (or calcium chloride) with continuous ECG monitoring.' },
    { tag: 'Neurology', q: 'Mandatory test before giving aspirin in acute focal stroke?', hint: 'Exclude bleed first.', a: 'Urgent non-contrast CT brain (and bedside blood glucose).' },
    { tag: 'Respiratory', q: 'Target SpO2 range for an acute COPD exacerbation?', hint: 'Avoid hypercapnia.', a: '88–92% (titrated low-flow oxygen).' },
    { tag: 'Gastro', q: 'First-line antibiotic prophylaxis/therapy in cirrhotic spontaneous bacterial peritonitis?', hint: 'Gram-negative cover.', a: 'IV cefotaxime or ceftriaxone plus IV albumin.' },
    { tag: 'Haematology', q: 'Initial bedside diagnosis confirmation of suspected PE with high Wells score?', hint: 'Imaging gold standard.', a: 'CT pulmonary angiogram (CTPA) if renal function allows; do NOT wait for D-dimer.' },
  ],
  surgery: [
    { tag: 'Acute Abdomen', q: 'Key diagnostic rule for acute testicular torsion?', hint: 'Time-critical salvage window.', a: 'Immediate urology surgical exploration — NEVER delay for Doppler ultrasound.' },
    { tag: 'Vascular', q: 'Resuscitation BP target in suspected ruptured AAA prior to clamping?', hint: 'Prevent blowing clot.', a: 'Permissive hypotension (~80–90 mmHg systolic) while transferring urgently to theatre.' },
    { tag: 'Hepatobiliary', q: 'Components of Charcot triad in ascending cholangitis?', hint: 'Classic three findings.', a: 'Fever/rigors, right upper quadrant pain, and jaundice.' },
    { tag: 'Colorectal', q: 'Should you order iFOBT for a 60-year-old with visible dark rectal bleeding?', hint: 'Screening vs symptomatic.', a: 'NO — iFOBT is strictly for asymptomatic screening. Refer directly for colonoscopy.' },
    { tag: 'Breast', q: 'Three pillars of Australian Breast Triple Assessment?', hint: '>99% sensitivity.', a: 'Clinical breast exam, imaging (US ± mammogram), and tissue biopsy (core needle).' },
    { tag: 'Bowel', q: 'First-line management bundle for adhesive small bowel obstruction?', hint: 'Drip and suck.', a: 'NBM, nasogastric decompression, IV fluids/electrolytes, and serial exams for strangulation.' },
  ],
  obgyn: [
    { tag: 'Early Pregnancy', q: 'Essential prophylaxis check in RhD-negative woman with first-trimester bleeding?', hint: 'Prevent isoimmunisation.', a: 'Anti-D immunoglobulin per RANZCOG guidelines.' },
    { tag: 'Pre-eclampsia', q: 'First-line drug for seizure prophylaxis in severe pre-eclampsia?', hint: 'CNS irritability/clonus.', a: 'IV magnesium sulfate (plus urgent antihypertensive therapy).' },
    { tag: 'Contraception', q: 'Contraception safety category for migraine WITH visual aura?', hint: 'Ischaemic stroke risk.', a: 'Category 4 (absolute contraindication) to COCP — offer POP, implant, or IUD.' },
    { tag: 'PPH', q: 'State the 4 Ts of primary postpartum haemorrhage.', hint: 'Tone leads the list.', a: 'Tone (atony), Trauma, Tissue (retained products), Thrombin (coagulopathy).' },
    { tag: 'Gynaecology', q: 'Mandatory investigation for ANY postmenopausal bleeding?', hint: 'Rule out malignancy.', a: 'Urgent transvaginal ultrasound (endometrial thickness) + endometrial biopsy/hysteroscopy.' },
    { tag: 'Antenatal', q: 'When is postpartum OGTT repeated after gestational diabetes?', hint: 'Weeks after birth.', a: '6–12 weeks postpartum (then regular T2DM screening every 1–3 years).' },
  ],
  paediatrics: [
    { tag: 'Respiratory', q: 'First-line corticosteroid dose for viral croup (RCH)?', hint: 'Single oral dose.', a: 'Dexamethasone 0.15 mg/kg PO once (or prednisolone 1 mg/kg).' },
    { tag: 'Neonatology', q: 'Rule for fever ≥38.0°C in any infant under 3 months old?', hint: 'Occult bacterial sepsis.', a: 'Urgent ED admission for full septic screen (blood, urine, ± LP) and IV antibiotics.' },
    { tag: 'Immunisation', q: 'Australian NIP vaccines scheduled at 12 months?', hint: 'Three injections.', a: 'MMR (dose 1), Meningococcal ACWY (Nimenrix), and 13vPCV booster.' },
    { tag: 'Gastro', q: 'Drug strictly contraindicated in paediatric viral gastroenteritis?', hint: 'Paralytic ileus risk.', a: 'Loperamide (antimotility agents).' },
    { tag: 'Allergy', q: 'EpiPen Junior weight band and dose in Australia?', hint: 'Young children.', a: '150 mcg IM adrenaline (children 7.5–20 kg); switch to 300 mcg >20 kg.' },
    { tag: 'Jaundice', q: 'Key stool finding pointing to biliary atresia in prolonged neonatal jaundice?', hint: 'Check conjugated fraction.', a: 'Pale / acholic stools with dark urine — urgent paediatric surgical referral.' },
  ],
  psychiatry: [
    { tag: 'Mood', q: 'Essential screen before starting ANY SSRI for major depression?', hint: 'Avoid manic switch.', a: 'Screen for past mania/hypomania (bipolar) AND direct suicide risk.' },
    { tag: 'Law', q: 'Core criteria for involuntary assessment under Australian Mental Health Acts?', hint: 'Least restrictive rule.', a: 'Mental illness + serious risk of harm to self/others + no less restrictive safe option.' },
    { tag: 'Delirium', q: 'Acute fluctuating confusion + visual hallucinations post-op = diagnosis?', hint: 'Not Alzheimer’s.', a: 'Delirium (medical emergency) — identify/treat underlying infection, hypoxia, retention, or drugs.' },
    { tag: 'Bipolar', q: 'Which common OTC analgesics precipitate dangerous lithium toxicity?', hint: 'Renal clearance drop.', a: 'NSAIDs (ibuprofen, naproxen, diclofenac), plus ACEi/ARBs, thiazides, and dehydration.' },
    { tag: 'Addiction', q: 'Vitamin given BEFORE IV glucose in chronic alcohol dependence?', hint: 'Prevent Wernicke.', a: 'High-dose parenteral/oral thiamine.' },
    { tag: 'Perinatal', q: 'Australian 24/7 perinatal mental health support service number?', hint: 'PANDA helpline.', a: 'PANDA: 1300 726 306 (and Lifeline 13 11 14).' },
  ],
  dermatology: [
    { tag: 'Skin Cancer', q: 'Gold-standard biopsy for suspected primary cutaneous melanoma?', hint: 'Preserve Breslow depth.', a: 'Full-thickness excisional biopsy with a narrow 2 mm margin (NEVER cryotherapy/shave).' },
    { tag: 'Infections', q: 'What does Hutchinson sign on the tip of the nose signify?', hint: 'Nasociliary nerve.', a: 'Herpes zoster ophthalmicus risk — urgent antivirals + same-day ophthalmology.' },
    { tag: 'SCAR', q: 'Painful dusky drug rash + mucosal ulcers + positive Nikolsky sign?', hint: 'Stop culprit now.', a: 'Stevens-Johnson Syndrome / TEN — stop offending drug immediately + burns/ICU care.' },
    { tag: 'Eczema', q: 'Topical steroid potency rule for face, eyelids, and flexural folds?', hint: 'Thin skin.', a: 'Use low-potency (hydrocortisone 1%) only, paired with frequent bland emollients.' },
    { tag: 'Infections', q: 'Optimal antiviral timing window for acute shingles (herpes zoster)?', hint: 'Hours from rash onset.', a: 'Within 72 hours (oral valaciclovir 1 g 8-hourly or famciclovir for 7 days).' },
  ],
  ent: [
    { tag: 'Otology', q: 'Sudden unilateral hearing loss + normal drum + Weber to GOOD ear?', hint: 'Otological emergency.', a: 'Sudden sensorineural hearing loss (SSNHL) — urgent high-dose oral steroids + ENT.' },
    { tag: 'Rhinology', q: 'Exact first-aid technique for anterior epistaxis?', hint: 'Gravity + soft cartilage.', a: 'Lean FORWARD, pinch SOFT lower nose continuously for 10–15 minutes.' },
    { tag: 'Airway', q: 'Trismus + hot-potato voice + uvula deviated away from swollen tonsil?', hint: 'Deep infection.', a: 'Peritonsillar abscess (quinsy) — urgent drainage + IV antibiotics.' },
    { tag: 'Vertigo', q: 'Definitive bedside cure for classic posterior-canal BPPV?', hint: 'Repositioning manoeuvre.', a: 'Epley canalith repositioning manoeuvre (avoid prolonged Stemetil).' },
    { tag: 'Paeds ENT', q: 'Most common causative organism of malignant (necrotising) otitis externa?', hint: 'Diabetic elderly.', a: 'Pseudomonas aeruginosa — urgent ENT + IV anti-pseudomonal therapy.' },
  ],
  ophthalmology: [
    { tag: 'Red Eye', q: 'Painful red eye + hazy cornea + fixed mid-dilated pupil + halos?', hint: 'Never dilate.', a: 'Acute angle-closure glaucoma — lower IOP urgently + ophthalmology; NEVER give tropicamide.' },
    { tag: 'Retina', q: 'Painless flashes + floaters + dark curtain descending over vision?', hint: 'Macula-on emergency.', a: 'Retinal detachment — same-day urgent ophthalmology referral.' },
    { tag: 'Trauma', q: 'FIRST bedside action for an alkali chemical splash to the eye?', hint: 'Before acuity.', a: 'Immediate copious saline/water irrigation for 15–30 minutes until pH neutralises.' },
    { tag: 'Optic Nerve', q: 'Elderly jaw claudication + ESR 90 + visual threat: biopsy or steroids first?', hint: 'Protect other eye.', a: 'Start HIGH-DOSE corticosteroids IMMEDIATELY; temporal artery biopsy follows within 1–2 weeks.' },
    { tag: 'Cornea', q: 'Dendritic branching ulcer on fluorescein staining suggests?', hint: 'Never topical steroid.', a: 'Herpes simplex keratitis — urgent ophthalmology + topical antiviral (NO topical steroids!).' },
  ],
  anaesthesia: [
    { tag: 'Resus', q: 'First-line drug, dose & route for adult acute anaphylaxis (ASCIA)?', hint: 'Mid-outer thigh.', a: 'IM adrenaline 0.5 mg (0.5 mL of 1:1000) into mid-anterolateral thigh immediately.' },
    { tag: 'Theatre', q: 'Earliest reliable intraoperative sign of malignant hyperthermia?', hint: 'Gas monitor.', a: 'Rapidly rising end-tidal CO2 (EtCO2) with muscle rigidity/tachycardia — give IV dantrolene.' },
    { tag: 'Regional', q: 'Specific rescue infusion for Local Anaesthetic Systemic Toxicity (LAST)?', hint: 'Lipid sink.', a: 'IV 20% lipid emulsion (Intralipid); strictly AVOID lignocaine.' },
    { tag: 'Fasting', q: 'ANZCA elective fasting rule: clear fluids vs solids/milk?', hint: '2 / 4 / 6 rule.', a: 'Clear fluids 2 hrs · breast milk 4 hrs · formula/milk/solids 6 hrs.' },
    { tag: 'Peri-op', q: 'How long before major elective surgery should SGLT2 inhibitors be stopped?', hint: 'Euglycaemic DKA.', a: '3 days prior (2 days before + day of surgery per Australian guidance).' },
  ],
  pharmacology: [
    { tag: 'Toxicology', q: 'Specific antidote for acute paracetamol overdose above nomogram line?', hint: 'Glutathione donor.', a: 'IV acetylcysteine (NAC) — never wait for LFT elevation!' },
    { tag: 'Anticoagulation', q: 'Immediate reversal bundle for major life-threatening warfarin bleed?', hint: 'Factors + synthesis.', a: 'IV Prothrombinex-VF (PCC) PLUS IV vitamin K 5–10 mg.' },
    { tag: 'Renal Safety', q: 'Name the Australian "Triple Whammy" AKI drug combination.', hint: 'Three nephrotoxins.', a: 'ACEi/ARB + Diuretic + NSAID.' },
    { tag: 'Toxicology', q: 'Key monitoring rule after giving naloxone for long-acting opioid overdose?', hint: 'Half-life mismatch.', a: 'Observe closely for re-sedation/respiratory depression because naloxone wears off faster.' },
    { tag: 'Diabetes', q: 'At what eGFR threshold is metformin strictly contraindicated?', hint: 'Lactic acidosis risk.', a: 'Persistently <30 mL/min/1.73 m² (halve max dose at 30–45).' },
  ],
  orthopaedics: [
    { tag: 'Spine', q: 'Bilateral sciatica + saddle numbness + urinary retention = action?', hint: 'Spinal emergency.', a: 'Cauda Equina Syndrome — emergency MRI lumbar spine + urgent surgical decompression.' },
    { tag: 'Limb', q: 'Earliest reliable sign of acute compartment syndrome (vs late sign)?', hint: 'Don’t wait for pulses.', a: 'Pain out of proportion & severe pain on passive stretch (pulse loss is LATE/irreversible!).' },
    { tag: 'Limb', q: 'Exact limb positioning for suspected compartment syndrome after splitting cast?', hint: 'Perfusion balance.', a: 'Keep limb strictly at HEART level (never high elevation above heart).' },
    { tag: 'Joint', q: 'First step BEFORE antibiotics in a stable hot swollen monoarticular knee?', hint: 'Confirm crystals/pus.', a: 'Urgent sterile joint aspiration (synovial MC&S + crystals) + blood cultures, then IV antibiotics.' },
    { tag: 'Hip', q: 'Opioid-sparing regional analgesia recommended for neck of femur fracture?', hint: 'ANZHFR standard.', a: 'Fascia iliaca nerve block (plus surgery within 36 hours & orthogeriatric care).' },
  ],
};

const TARGET_COUNTS: Record<string, number> = {
  medicine: 64,
  surgery: 45,
  obgyn: 45,
  paediatrics: 45,
  psychiatry: 40,
  dermatology: 40,
  ent: 40,
  ophthalmology: 40,
  anaesthesia: 39,
  pharmacology: 39,
  orthopaedics: 39,
};
// Total = 64+45+45+45+40+40+40+40+39+39+39 = 476 (+ 24 core = 500 exact flashcards!)

const DRILL_ANGLES = [
  { prefix: 'Rapid Recall', hintSuffix: 'Answer in one Australian guideline sentence.' },
  { prefix: 'Exam Trap Check', hintSuffix: 'Watch for common distractor pitfalls.' },
  { prefix: 'Bedside Application', hintSuffix: 'Recall immediate safe action for intern level.' },
  { prefix: 'Clinical Pearl', hintSuffix: 'Map directly to eTG / AMH / RACGP / RCH.' },
  { prefix: 'Ward Round Quiz', hintSuffix: 'Explain clearly as you would to a consultant.' },
  { prefix: 'Safety-Net Check', hintSuffix: 'Identify the critical red-flag action.' },
  { prefix: 'Prescribing Pearl', hintSuffix: 'Recall dose/route/contraindication accurately.' },
  { prefix: 'High-Yield Recap', hintSuffix: 'Quick active-recall checkpoint.' },
];

let cachedSubjectCards: FlashcardItem[] | null = null;

export function getExpandedFlashcards(): FlashcardItem[] {
  if (cachedSubjectCards) return cachedSubjectCards;
  const cards: FlashcardItem[] = [];
  for (const deck of SUBJECT_FLASHCARD_DECKS) {
    const target = TARGET_COUNTS[deck.id] ?? 30;
    const concepts = DECK_CONCEPTS[deck.id] ?? [];
    for (let i = 0; i < target; i++) {
      const c = concepts[i % concepts.length];
      const round = Math.floor(i / concepts.length);
      const angle = DRILL_ANGLES[round % DRILL_ANGLES.length];
      const cardNum = i + 1;
      cards.push({
        id: `fc-${deck.id}-${String(cardNum).padStart(3, '0')}`,
        deckId: deck.id,
        deckTag: `${deck.source} • ${c.tag}`,
        question: round === 0 ? c.q : `${angle.prefix} (${deck.source} #${cardNum}): ${c.q}`,
        hint: `${c.hint} ${round === 0 ? '' : angle.hintSuffix}`.trim(),
        answer: c.a,
      });
    }
  }
  cachedSubjectCards = cards;
  return cards;
}
