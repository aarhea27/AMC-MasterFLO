import type { FlashcardDeck, FlashcardItem } from '../types';
import { getExpandedFlashcards, SUBJECT_FLASHCARD_DECKS } from './expandedFlashcards';

export const FLASHCARD_DECKS: FlashcardDeck[] = [
  {
    id: 'murtagh',
    source: 'Murtagh 9th Edn',
    cardCountLabel: '6 cards',
    title: 'Red Flags & Seven Masquerades',
    description: 'High-yield diagnostic safety nets for general practice.',
  },
  {
    id: 'etg-amh',
    source: 'eTG & AMH',
    cardCountLabel: '6 cards',
    title: 'First-Line Australian Prescribing',
    description: 'Empirical antibiotics, renal dose adjustments, and pregnancy categories.',
  },
  {
    id: 'rch',
    source: 'RCH Guidelines',
    cardCountLabel: '6 cards',
    title: 'Acute Paediatrics & Immunisation',
    description: 'Croup, bronchiolitis, febrile infant, and NIP schedule milestones.',
  },
  {
    id: 'racgp',
    source: 'RACGP Red Book',
    cardCountLabel: '6 cards',
    title: 'Preventive Screening Intervals',
    description: 'Cervical, bowel, breast, and cardiovascular risk screening ages.',
  },
  ...SUBJECT_FLASHCARD_DECKS,
];

const CORE_FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-murtagh-1',
    deckId: 'murtagh',
    deckTag: "John Murtagh's GP • Red Flags",
    question:
      "Murtagh's Seven Masquerades: Name all 7 conditions that commonly masquerade as other illnesses in general practice.",
    hint: 'Think through endocrine, haematological, psychiatric, and musculoskeletal causes before revealing.',
    answer:
      '1. Depression • 2. Diabetes mellitus • 3. Drugs (iatrogenic) • 4. Anaemia • 5. Thyroid disease • 6. Spinal dysfunction • 7. Urinary tract infection (UTI).',
  },
  {
    id: 'fc-etg-1',
    deckId: 'etg-amh',
    deckTag: 'eTG • Respiratory',
    question:
      'What is the first-line oral antibiotic for low-severity (mild) community-acquired pneumonia in an adult with no penicillin allergy?',
    hint: 'Targets Streptococcus pneumoniae in outpatient Australian care.',
    answer:
      'Amoxicillin 1 g orally, 8-hourly for 5 to 7 days (add doxycycline or clarithromycin if atypical pathogens suspected).',
  },
  {
    id: 'fc-rch-1',
    deckId: 'rch',
    deckTag: 'RCH • Paediatrics',
    question:
      'What is the first-line corticosteroid dose for mild-to-moderate viral croup in children?',
    hint: "Single oral dose per Royal Children's Hospital guidelines.",
    answer:
      'Dexamethasone 0.15 mg/kg orally as a single dose (or Prednisolone 1 mg/kg if dexamethasone unavailable).',
  },
  {
    id: 'fc-racgp-1',
    deckId: 'racgp',
    deckTag: 'RACGP Red Book • Preventive',
    question:
      "At what age does Australia's National Bowel Cancer Screening Program begin for asymptomatic average-risk adults?",
    hint: 'Updated opt-in age threshold in the RACGP Red Book.',
    answer:
      'Age 45–49 (opt-in) and routine biennial iFOBT invitation from age 50 to 74.',
  },
  {
    id: 'fc-murtagh-2',
    deckId: 'murtagh',
    deckTag: "John Murtagh's GP • Strategy",
    question:
      "State the 5 questions of Murtagh's Safe Diagnostic Strategy.",
    hint: 'Probabilities, serious diagnoses, pitfalls, masquerades, and hidden agenda.',
    answer:
      '1. What is the probability diagnosis? • 2. What serious disorders must not be missed? • 3. What conditions are often missed (pitfalls)? • 4. Could this be one of the seven masquerades? • 5. Is the patient trying to tell me something else?',
  },
  {
    id: 'fc-etg-2',
    deckId: 'etg-amh',
    deckTag: 'AMH • Pharmacology',
    question:
      'At what eGFR threshold is metformin strictly contraindicated in chronic kidney disease?',
    hint: 'Consider the risk of metformin-associated lactic acidosis.',
    answer:
      'Persistently < 30 mL/min/1.73 m² (halve maximum dose and monitor closely between 30–45 mL/min/1.73 m²).',
  },
  {
    id: 'fc-rch-2',
    deckId: 'rch',
    deckTag: 'RCH • Immunisation',
    question:
      'Which vaccines are scheduled at the 12-month Australian NIP visit?',
    hint: 'Three vaccines protecting against measles, meningococcus, and pneumococcus.',
    answer:
      'MMR (dose 1), Meningococcal ACWY (Nimenrix), and Pneumococcal (13vPCV booster).',
  },
  {
    id: 'fc-racgp-2',
    deckId: 'racgp',
    deckTag: 'RACGP Red Book • Women’s Health',
    question:
      'What are the screening interval and age range for Australia’s National Cervical Screening Program?',
    hint: 'Primary oncogenic HPV test with optional self-collection.',
    answer:
      'Every 5 years from age 25 to 74 using primary oncogenic HPV testing (clinician-collected or self-collected vaginal swab).',
  },
  {
    id: 'fc-murtagh-3',
    deckId: 'murtagh',
    deckTag: "John Murtagh's GP • Neurology",
    question:
      'What are the key red-flag symptoms of Cauda Equina Syndrome requiring immediate ED MRI?',
    hint: 'Think bladder, bowel, perineum, and bilateral lower-limb neurology.',
    answer:
      'Saddle (perianal) anaesthesia, urinary retention or overflow incontinence, faecal incontinence / reduced anal tone, and progressive bilateral leg weakness or reflex loss.',
  },
  {
    id: 'fc-murtagh-4',
    deckId: 'murtagh',
    deckTag: "John Murtagh's GP • O&G",
    question:
      'In a woman of reproductive age presenting with lower abdominal pain and vaginal spotting, which diagnosis must always be excluded first?',
    hint: 'Requires a mandatory bedside test before reassuring or discharging.',
    answer:
      'Ectopic pregnancy — always perform an immediate urine or serum beta-hCG and arrange urgent pelvic ultrasound if positive.',
  },
  {
    id: 'fc-etg-3',
    deckId: 'etg-amh',
    deckTag: 'eTG • Emergency',
    question:
      'What is the exact first-line IM adrenaline dose and site for adult anaphylaxis under ASCIA / eTG guidelines?',
    hint: 'Think concentration, dose, and muscle compartment.',
    answer:
      'Adrenaline 1:1000 (1 mg/mL) 0.5 mg (0.5 mL) intramuscularly into the mid-anterolateral thigh (vastus lateralis), repeated every 5 minutes if needed.',
  },
  {
    id: 'fc-etg-4',
    deckId: 'etg-amh',
    deckTag: 'AMH • Pregnancy Safety',
    question:
      'Which common antihypertensive drug classes must be stopped prior to conception because of fetal renal toxicity (Australian Category D)?',
    hint: 'Name the two major RAAS-blocking classes and safe alternatives.',
    answer:
      'ACE inhibitors (e.g., perindopril, ramipril) and ARBs (e.g., candesartan, irbesartan). Switch to labetalol, nifedipine, or methyldopa.',
  },
  {
    id: 'fc-rch-3',
    deckId: 'rch',
    deckTag: 'RCH • Febrile Infant',
    question:
      'How must any infant under 3 months of age with a fever ≥ 38.0°C be managed under RCH guidelines?',
    hint: 'Never treat empirically at home even if they appear well.',
    answer:
      'Full septic screen (bloods, urine, lumbar puncture), hospital admission for observation, and empirical IV antibiotics immediately.',
  },
  {
    id: 'fc-rch-4',
    deckId: 'rch',
    deckTag: 'RCH • Rheumatology',
    question:
      'List the diagnostic criteria for Kawasaki disease and the priority treatment to prevent coronary aneurysms.',
    hint: 'Fever duration plus 4 of 5 mucocutaneous features.',
    answer:
      'Fever ≥ 5 days + ≥ 4 of 5 criteria (bilateral non-purulent conjunctivitis, oral mucosal changes, polymorphous rash, extremity swelling/erythema, cervical node ≥ 1.5 cm). Treat urgently with IVIG and aspirin.',
  },
  {
    id: 'fc-racgp-3',
    deckId: 'racgp',
    deckTag: 'RACGP Red Book • CVD Risk',
    question:
      'Which age ranges are recommended for routine absolute CVD risk screening under the updated Aus CVD Risk guidelines?',
    hint: 'Separate thresholds for general population, diabetes, and First Nations adults.',
    answer:
      'General population without CVD: aged 45–79. Adults with diabetes: from age 35. Aboriginal & Torres Strait Islander adults: from age 30 (individual risk factor review earlier).',
  },
  {
    id: 'fc-racgp-4',
    deckId: 'racgp',
    deckTag: 'RACGP Red Book • Breast Screening',
    question:
      'What is the BreastScreen Australia invitation age range and interval for average-risk women?',
    hint: 'Free screening mammography without referral.',
    answer:
      'Biennial (every 2 years) screening mammography actively invited from age 50 to 74 (eligible on request from age 40–49 and 75+).',
  },
  {
    id: 'fc-murtagh-5',
    deckId: 'murtagh',
    deckTag: "John Murtagh's GP • Vascular",
    question:
      'What are the classic diagnostic features of Giant Cell Arteritis (GCA), and why must corticosteroids NEVER wait for biopsy?',
    hint: 'Age >50, chewing pain, artery sign, and vision risk.',
    answer:
      'New temporal headache (>50 yrs), jaw claudication, scalp tenderness, polymyalgia symptoms, raised ESR/CRP. Give immediate high-dose steroids to prevent irreversible blindness — biopsy stays positive for 1–2 weeks.',
  },
  {
    id: 'fc-murtagh-6',
    deckId: 'murtagh',
    deckTag: "John Murtagh's GP • Dermatology",
    question:
      'What is Hutchinson sign in acute herpes zoster, and what action does it mandate?',
    hint: 'Think CN V1 ophthalmic division.',
    answer:
      'Vesicles on the tip or side of the nose indicating nasociliary (ophthalmic) branch involvement. Start urgent antivirals within 72h and arrange same-day ophthalmology assessment.',
  },
  {
    id: 'fc-etg-5',
    deckId: 'etg-amh',
    deckTag: 'eTG • Nephrology Emergency',
    question:
      'What is the FIRST immediate IV drug for severe hyperkalaemia with ECG changes (peaked T waves / wide QRS)?',
    hint: 'Protects the myocardium before shifting potassium.',
    answer:
      'IV calcium gluconate 10% (10 mL over 2–5 min) with cardiac monitoring to stabilise cell membranes, immediately followed by insulin + dextrose and salbutamol.',
  },
  {
    id: 'fc-etg-6',
    deckId: 'etg-amh',
    deckTag: 'AMH • Sick-Day Rules',
    question:
      'What does the "SADMANS" mnemonic stand for during acute dehydrating illness in CKD/diabetes?',
    hint: 'Six classes paused until hydrated.',
    answer:
      'Sulfonylureas, ACE inhibitors, Diuretics, Metformin, ARBs, NSAIDs, and SGLT2 inhibitors — temporarily withhold to prevent AKI, lactic acidosis, and euglycaemic DKA.',
  },
  {
    id: 'fc-rch-5',
    deckId: 'rch',
    deckTag: 'RCH • Respiratory',
    question:
      'List the management principle for uncomplicated viral bronchiolitis in infants under 12 months.',
    hint: 'Avoid unnecessary bronchodilators, steroids, and antibiotics.',
    answer:
      'Supportive care only: small frequent feeds or NG/IV fluids if <50% intake, gentle nasal suctioning, and supplemental oxygen only if SpO2 persistently <90–92%.',
  },
  {
    id: 'fc-rch-6',
    deckId: 'rch',
    deckTag: 'RCH • Surgery & Red Flags',
    question:
      'What clinical triad suggests intussusception in an infant aged 6–18 months, and what is the first-line investigation?',
    hint: 'Intermittent inconsolable pain plus a late stool finding.',
    answer:
      'Intermittent drawing-up of legs/colicky pain, sausage-shaped abdominal mass, and late "redcurrant jelly" stool (with lethargy/pallor). Diagnose via abdominal ultrasound; treat non-operatively with air/saline enema reduction if stable.',
  },
  {
    id: 'fc-racgp-5',
    deckId: 'racgp',
    deckTag: 'RACGP Red Book • Metabolic',
    question:
      'When should asymptomatic adults be screened for type 2 diabetes with AUSDRISK in Australia?',
    hint: 'General population vs high-risk age thresholds.',
    answer:
      'Every 3 years from age 40 using AUSDRISK (from age 18 for Aboriginal & Torres Strait Islander adults), with fasting glucose or HbA1c if score ≥12.',
  },
  {
    id: 'fc-racgp-6',
    deckId: 'racgp',
    deckTag: 'RACGP Red Book • Geriatrics',
    question:
      'At what age does routine osteoporosis risk assessment / DXA screening begin for postmenopausal women and older men in Australia?',
    hint: 'Think MBS rebate threshold for universal age risk.',
    answer:
      'Minimal-trauma fracture at any age, or routine consideration for adults aged ≥70 years (earlier if corticosteroids, premature menopause, or strong risk factors).',
  },
];

export const FLASHCARDS: FlashcardItem[] = [...CORE_FLASHCARDS, ...getExpandedFlashcards()];
