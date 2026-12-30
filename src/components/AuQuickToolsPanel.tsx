import { useState } from 'react';

type QuickToolId = 'nip' | 'austroads' | 'screening' | 'ahpra' | 'indigenous';

interface NipEntry {
  age: string;
  routine: string[];
  indigenousExtra?: string;
  note?: string;
  warning?: string;
}

const NIP_SCHEDULE: NipEntry[] = [
  {
    age: 'Birth',
    routine: ['Hepatitis B (monovalent birth dose within 7 days, ideally within 24h)'],
    note: 'If mother is HBsAg-positive: give HBIG within 12h + Hep B vaccine in separate thighs + serology at 9–12 months.',
  },
  {
    age: '2 months (from 6 weeks)',
    routine: [
      'DTPa-hepB-IPV-Hib (Infanrix hexa / Vaxelis)',
      '13vPCV (Prevenar 13)',
      'Rotavirus (Rotarix Dose 1)',
    ],
    indigenousExtra: 'MenB (Bexsero) funded nationally for Aboriginal & Torres Strait Islander infants.',
    warning: 'ROTAVIRUS CUTOFF: Dose 1 MUST be given before 15 weeks of age (14w 6d max) — NEVER start late!',
    note: 'MenB prophylaxis: give oral paracetamol 15 mg/kg 30 min prior (or at time of jab), then 2 more doses 6h apart (<2 years).',
  },
  {
    age: '4 months',
    routine: [
      'DTPa-hepB-IPV-Hib (Dose 2)',
      '13vPCV (Dose 2)',
      'Rotavirus (Rotarix Dose 2)',
    ],
    indigenousExtra: 'MenB (Bexsero Dose 2) for Aboriginal & Torres Strait Islander infants.',
    warning: 'ROTAVIRUS FINAL CUTOFF: Last dose of 2-dose Rotarix MUST be given before 25 weeks of age (24w 6d max).',
  },
  {
    age: '6 months',
    routine: [
      'DTPa-hepB-IPV-Hib (Dose 3)',
      'Annual Influenza vaccine (from 6 months — 2 doses 4 weeks apart in first year)',
    ],
    indigenousExtra: 'Additional 13vPCV dose (total 4 doses for Indigenous infants in WA/NT/SA/QLD & medically at-risk).',
  },
  {
    age: '12 months',
    routine: [
      'MMR (Dose 1 — Measles, Mumps, Rubella)',
      'MenACWY (Nimenrix)',
      '13vPCV (Booster)',
    ],
    indigenousExtra: 'MenB booster + Hepatitis A (Dose 1) in NT/QLD/SA/WA.',
    note: 'Live vaccines (MMR, Varicella) may be given same day OR separated by at least 28 days.',
  },
  {
    age: '18 months',
    routine: [
      'MMRV (Measles-Mumps-Rubella-Varicella Dose 2)',
      'DTPa (Booster)',
      'Hib (Booster)',
    ],
    indigenousExtra: 'Hepatitis A (Dose 2) in NT/QLD/SA/WA.',
  },
  {
    age: '4 years',
    routine: ['DTPa-IPV (Booster)', 'Annual Influenza'],
    indigenousExtra: '23vPPV (Pneumovax 23) for Indigenous children in WA/NT/SA/QLD & medically at-risk.',
    note: 'Check Medicare Immunisation History Statement for No Jab No Pay catch-up eligibility.',
  },
  {
    age: '12–13 years (School Yr 7)',
    routine: [
      'HPV (Gardasil 9 — single dose routine for immunocompetent)',
      'dTpa booster',
    ],
    note: 'Year 10 (14–16 yrs): MenACWY single booster. Adults ≥65/≥70: Shingrix (2 doses) & 13vPCV (≥70 non-Indigenous, ≥50 Indigenous).',
  },
];

interface DrivingRule {
  condition: string;
  category: 'Cardiology' | 'Neurology' | 'Endocrine' | 'Psychiatry';
  privateLimit: string;
  commercialLimit: string;
  keyTrap: string;
}

const AUSTROADS_RULES: DrivingRule[] = [
  {
    condition: 'Acute Myocardial Infarction (AMI / STEMI / NSTEMI)',
    category: 'Cardiology',
    privateLimit: 'Do NOT drive for at least 2 weeks (may need longer if complications/reduced EF).',
    commercialLimit: 'Do NOT drive for at least 4 weeks + specialist review & conditional licence.',
    keyTrap: 'Classic AMC trap: private post-AMI is 2 weeks (NOT 4 weeks); commercial is 4 weeks.',
  },
  {
    condition: 'Elective PCI (Coronary Stent) — uncomplicated',
    category: 'Cardiology',
    privateLimit: 'Do NOT drive for at least 2 days (longer if acute presentation / ACS).',
    commercialLimit: 'Do NOT drive for at least 4 weeks.',
    keyTrap: 'If PCI was for acute MI, follow the longer AMI restriction (2 weeks private).',
  },
  {
    condition: 'Coronary Artery Bypass Grafting (CABG)',
    category: 'Cardiology',
    privateLimit: 'Do NOT drive for at least 4 weeks.',
    commercialLimit: 'Do NOT drive for at least 3 months + cardiologist clearance.',
    keyTrap: 'Sternal healing and analgesia impairment drive the 4-week private window.',
  },
  {
    condition: 'First Unprovoked Seizure',
    category: 'Neurology',
    privateLimit: 'Default 6 months seizure-free (may be reduced to 3 months only on specialist advice if clear low risk).',
    commercialLimit: 'Default 5 years seizure-free + specialist review.',
    keyTrap: 'Always advise the PATIENT to report to the Driver Licensing Authority (DLA); doctors respect confidentiality unless imminent public danger.',
  },
  {
    condition: 'Known Epilepsy (breakthrough seizure)',
    category: 'Neurology',
    privateLimit: '12 months seizure-free for private (check sleep-only / aura exceptions with neurologist).',
    commercialLimit: '10 years seizure-free off anti-seizure medication (with strict specialist sign-off).',
    keyTrap: 'Single missed-dose seizure still triggers restriction period review.',
  },
  {
    condition: 'Unexplained Syncope (loss of consciousness)',
    category: 'Cardiology',
    privateLimit: 'Do NOT drive for at least 6 months if unexplained.',
    commercialLimit: 'Do NOT drive for at least 12 months if unexplained.',
    keyTrap: 'Clear simple vasovagal syncope ONLY when standing with prodrome carries no driving ban.',
  },
  {
    condition: 'TIA (single event)',
    category: 'Neurology',
    privateLimit: 'Do NOT drive for at least 2 weeks.',
    commercialLimit: 'Do NOT drive for at least 4 weeks.',
    keyTrap: 'Acute stroke is 4 weeks private / 3 months commercial minimum.',
  },
  {
    condition: 'Severe Hypoglycaemia (insulin-treated diabetes)',
    category: 'Endocrine',
    privateLimit: 'Stop driving immediately; 6 weeks minimum after single severe hypo while awake (specialist review).',
    commercialLimit: 'Immediate ban pending endocrinologist review; strict 6-month stability minimum.',
    keyTrap: 'Always advise checking blood glucose BEFORE driving (target >5 mmol/L) and every 2 hours on long trips.',
  },
];

const AHPRA_CONDUCTS = [
  { id: 'intox', label: 'Practised while intoxicated by alcohol or drugs' },
  { id: 'sexual', label: 'Engaged in sexual misconduct in connection with the practice of the profession' },
  { id: 'impairment', label: 'Placed the public at risk of substantial harm because of a health impairment' },
  { id: 'departure', label: 'Placed the public at risk of harm because of a significant departure from accepted professional standards' },
];

const MBS_715_STEPS = [
  'Acknowledge Country/cultural identity warmly and offer Aboriginal Health Worker / interpreter if preferred.',
  'Confirm consent & explain confidentiality (never assume health beliefs or literacy).',
  'Screen social & emotional wellbeing (S&EW), housing, nutrition, and culturally safe family context.',
  'Ask tobacco, alcohol, substance use, physical activity & blood pressure without judgement.',
  'Age-specific checks: ears/hearing/vision (children), STI/sexual health, AusCVD risk, diabetes HbA1c, renal ACR/eGFR.',
  'Review NIP Indigenous extras (MenB, Hep A, extra PCV/23vPPV) & Closing the Gap (CTG) PBS co-payment registration.',
  'Agree on a practical, patient-led health management plan & schedule follow-up (annual MBS Item 715).',
];

export function AuQuickToolsPanel() {
  const [tool, setTool] = useState<QuickToolId>('nip');

  // NIP state
  const [nipAgeIdx, setNipAgeIdx] = useState(1);
  const [isIndigenous, setIsIndigenous] = useState(true);

  // Austroads state
  const [drivingQuery, setDrivingQuery] = useState('');

  // AusCVD & CST calculator state
  const [cvdAge, setCvdAge] = useState(55);
  const [cvdSbp, setCvdSbp] = useState(142);
  const [cvdSmoke, setCvdSmoke] = useState(false);
  const [cvdDiabetes, setCvdDiabetes] = useState(false);
  const [cvdTcHdl, setCvdTcHdl] = useState(4.8);
  const [hpvResult, setHpvResult] = useState<'negative' | 'non1618_neg_lbc' | 'non1618_hsil' | '1618'>('1618');

  // AHPRA decision tree state
  const [selectedConducts, setSelectedConducts] = useState<Record<string, boolean>>({});
  const [isTreatingDoctor, setIsTreatingDoctor] = useState(false);
  const [isInWa, setIsInWa] = useState(false);

  // MBS 715 checklist state
  const [checked715, setChecked715] = useState<Record<number, boolean>>({});

  // Illustrative AusCVD risk estimator (educational approximation — directs candidates to official cvdcheck.org.au)
  const rawRiskPoints =
    Math.max(0, (cvdAge - 40) * 0.22) +
    Math.max(0, (cvdSbp - 115) * 0.085) +
    (cvdSmoke ? 4.5 : 0) +
    (cvdDiabetes ? 3.8 : 0) +
    Math.max(0, (cvdTcHdl - 3.5) * 1.15);
  const estRiskPct = Math.min(35, Math.max(1, Math.round(rawRiskPoints)));
  const riskTier =
    estRiskPct >= 10
      ? { label: 'High (≥10% 5-year risk)', advice: 'Recommend lifestyle measures PLUS pharmacotherapy (statin ± antihypertensive).', tone: 'text-light-error' }
      : estRiskPct >= 5
        ? { label: 'Intermediate (5–<10% 5-year risk)', advice: 'Consider pharmacotherapy alongside lifestyle measures, guided by reclassification factors (family history, Indigenous status, eGFR, CAC).', tone: 'text-amber-700 dark:text-amber-400' }
        : { label: 'Low (<5% 5-year risk)', advice: 'Support healthy lifestyle & re-screen in 5 years (sooner if new risk factors develop).', tone: 'text-light-primary' };

  const anyConductChecked = Object.values(selectedConducts).some(Boolean);
  const ahpraDecision = (() => {
    if (!anyConductChecked) {
      return {
        status: 'No mandatory notification triggered yet',
        detail: 'Continue supportive clinical care, collegial feedback, and documentation unless a threshold notifiable conduct is formed on reasonable belief.',
      };
    }
    if (isTreatingDoctor && isInWa) {
      return {
        status: 'WA Treating-Practitioner Exemption applies (check current Health Practitioner Regulation National Law WA)',
        detail: 'In Western Australia, treating practitioners are exempt from mandatory reporting of impairment/conduct disclosed during treatment — though voluntary reporting remains permissible if serious public risk persists.',
      };
    }
    if (isTreatingDoctor && selectedConducts.impairment && !selectedConducts.intox && !selectedConducts.sexual && !selectedConducts.departure) {
      return {
        status: 'Higher Threshold for Treating Practitioners (National Law)',
        detail: 'Outside WA, treating practitioners only have a mandatory duty to report a health impairment if it poses a SUBSTANTIAL risk of harm to the public (higher bar than non-treating colleagues) — sexual misconduct ALWAYS triggers mandatory reporting.',
      };
    }
    return {
      status: 'Mandatory Notification Required → AHPRA',
      detail: 'On reasonable belief of notifiable conduct, notify AHPRA as soon as practicable. Mandatory reporting protects the public and overrides confidentiality.',
    };
  })();

  const filteredDriving = AUSTROADS_RULES.filter((r) => {
    const q = drivingQuery.trim().toLowerCase();
    if (!q) return true;
    return `${r.condition} ${r.category} ${r.keyTrap}`.toLowerCase().includes(q);
  });

  const activeNip = NIP_SCHEDULE[nipAgeIdx] ?? NIP_SCHEDULE[0];
  const checked715Count = Object.values(checked715).filter(Boolean).length;

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'nip', label: 'NIP Immunisation Checker' },
            { id: 'austroads', label: 'Austroads Driving Limits' },
            { id: 'screening', label: 'AusCVD & CST/HPV' },
            { id: 'ahpra', label: 'AHPRA Reporting Tree' },
            { id: 'indigenous', label: 'MBS 715 Cultural Safety' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTool(tab.id)}
            className={`px-3 py-1.5 rounded-lg font-label text-label-sm border transition-colors ${
              tool === tab.id
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface hover:border-light-primary/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {tool === 'nip' && (
        <div className="p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-title text-title-md text-light-on-surface">
                Australian National Immunisation Program (NIP) Checker
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Select child/adolescent milestone to inspect routine vaccines, Indigenous extras &amp; hard age cutoffs.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 font-label text-label-sm text-light-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={isIndigenous}
                onChange={(e) => setIsIndigenous(e.target.checked)}
                className="accent-light-primary"
              />
              Show Aboriginal &amp; Torres Strait Islander extras
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {NIP_SCHEDULE.map((entry, idx) => (
              <button
                key={entry.age}
                type="button"
                onClick={() => setNipAgeIdx(idx)}
                className={`px-2.5 py-1 rounded border font-label text-label-sm ${
                  nipAgeIdx === idx
                    ? 'bg-light-secondary-container text-light-on-secondary-container border-light-primary font-semibold'
                    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                {entry.age}
              </button>
            ))}
          </div>

          <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-2.5">
            <p className="font-title text-title-sm text-light-primary">Due at {activeNip.age}</p>
            <ul className="list-disc pl-5 flex flex-col gap-1 font-body text-body-sm text-light-on-surface">
              {activeNip.routine.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
            {isIndigenous && activeNip.indigenousExtra && (
              <div className="p-2.5 rounded bg-light-secondary-container/60 border border-light-primary/30 font-body text-body-sm text-light-on-surface">
                <strong className="text-light-primary">Indigenous / At-Risk Funded Extra:</strong>{' '}
                {activeNip.indigenousExtra}
              </div>
            )}
            {activeNip.warning && (
              <div className="p-2.5 rounded bg-light-error-container/50 border border-light-error/40 font-body text-body-sm text-light-on-surface">
                <strong className="text-light-error">Exam Cutoff Alert:</strong> {activeNip.warning}
              </div>
            )}
            {activeNip.note && (
              <p className="font-body text-body-sm text-light-on-surface-variant italic">{activeNip.note}</p>
            )}
          </div>
        </div>
      )}

      {tool === 'austroads' && (
        <div className="p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h3 className="font-title text-title-md text-light-on-surface">
                Austroads Assessing Fitness to Drive — Private vs Commercial
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                High-yield non-driving stand-down periods tested repeatedly in AMC Part 1 &amp; Part 2.
              </p>
            </div>
            <input
              type="search"
              value={drivingQuery}
              onChange={(e) => setDrivingQuery(e.target.value)}
              placeholder="Search e.g. AMI, seizure, PCI..."
              className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-light-outline-variant text-light-on-surface-variant font-label">
                  <th className="py-2 pr-3">Condition</th>
                  <th className="py-2 pr-3">Private Licence</th>
                  <th className="py-2 pr-3">Commercial Licence</th>
                  <th className="py-2">IMG / Exam Pearl</th>
                </tr>
              </thead>
              <tbody>
                {filteredDriving.map((row) => (
                  <tr key={row.condition} className="border-b border-light-outline-variant/60 align-top">
                    <td className="py-2.5 pr-3 font-semibold text-light-on-surface">{row.condition}</td>
                    <td className="py-2.5 pr-3 text-light-on-surface">{row.privateLimit}</td>
                    <td className="py-2.5 pr-3 text-light-on-surface">{row.commercialLimit}</td>
                    <td className="py-2.5 text-light-primary">{row.keyTrap}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tool === 'screening' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
          <div className="p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
            <h3 className="font-title text-title-md text-light-on-surface">
              AusCVD 5-Year Risk Estimator (Study Tool)
            </h3>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              Educational threshold drill aligned to the 2023 Australian CVD Risk Guideline (official calculator: cvdcheck.org.au).
            </p>
            <div className="grid grid-cols-2 gap-2.5 text-[13px]">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Age (years)</span>
                <input
                  type="number"
                  min={30}
                  max={79}
                  value={cvdAge}
                  onChange={(e) => setCvdAge(Number(e.target.value) || 45)}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Systolic BP (mmHg)</span>
                <input
                  type="number"
                  min={90}
                  max={220}
                  value={cvdSbp}
                  onChange={(e) => setCvdSbp(Number(e.target.value) || 120)}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">TC : HDL Ratio</span>
                <input
                  type="number"
                  step={0.1}
                  min={2}
                  max={10}
                  value={cvdTcHdl}
                  onChange={(e) => setCvdTcHdl(Number(e.target.value) || 4)}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest"
                />
              </label>
              <div className="flex flex-col justify-center gap-1.5 pt-3">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={cvdSmoke} onChange={(e) => setCvdSmoke(e.target.checked)} />
                  Current smoker
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={cvdDiabetes} onChange={(e) => setCvdDiabetes(e.target.checked)} />
                  Type 2 diabetes
                </label>
              </div>
            </div>
            <div className="p-3 rounded border border-light-outline-variant bg-light-surface-container-lowest">
              <p className={`font-title text-title-md ${riskTier.tone}`}>
                ~{estRiskPct}% · {riskTier.label}
              </p>
              <p className="font-body text-body-sm text-light-on-surface mt-1">{riskTier.advice}</p>
            </div>
          </div>

          <div className="p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
            <h3 className="font-title text-title-md text-light-on-surface">
              National Cervical Screening (CST / HPV) &amp; Cancer Screening
            </h3>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              Routine ages 25–74 every 5 years (self-collection available for ALL eligible people). Select test result:
            </p>
            <div className="flex flex-col gap-1.5">
              {(
                [
                  { id: 'negative', label: 'HPV Not Detected' },
                  { id: 'non1618_neg_lbc', label: 'HPV non-16/18 + Negative/LSIL LBC' },
                  { id: 'non1618_hsil', label: 'HPV non-16/18 + HSIL / pHSIL / AGC LBC' },
                  { id: '1618', label: 'HPV 16/18 Detected (any LBC result)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHpvResult(opt.id)}
                  className={`text-left px-3 py-2 rounded border font-body text-body-sm ${
                    hpvResult === opt.id
                      ? 'bg-light-secondary-container border-light-primary text-light-on-surface font-semibold'
                      : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="p-3 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface">
              {hpvResult === 'negative' && 'Low risk → Return to routine 5-yearly HPV CST screening.'}
              {hpvResult === 'non1618_neg_lbc' && 'Intermediate risk → Repeat HPV CST test in 12 months (if still positive at 12m, refer colposcopy in most cohorts).'}
              {hpvResult === 'non1618_hsil' && 'Higher risk → Refer directly for urgent COLPOSCOPY.'}
              {hpvResult === '1618' && 'Higher risk → Refer directly for COLPOSCOPY regardless of reflex LBC (if self-collected, clinician-collected LBC is done at colposcopy).'}
            </div>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              <strong>Also note:</strong> NBCSP Bowel Screening (iFOBT) expanded to ages <strong>45–74</strong> (2-yearly from July 2024). National Lung Cancer Screening Program (low-dose CT) commenced <strong>July 2025</strong> (ages 50–70, ≥30 pack-year history, current/quit ≤10 yrs).
            </p>
          </div>
        </div>
      )}

      {tool === 'ahpra' && (
        <div className="p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
          <h3 className="font-title text-title-md text-light-on-surface">
            AHPRA Mandatory Reporting Decision Helper
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Tick any conduct observed on <strong>reasonable belief</strong> regarding another registered health practitioner:
          </p>
          <div className="flex flex-col gap-2">
            {AHPRA_CONDUCTS.map((item) => (
              <label key={item.id} className="flex items-start gap-2.5 p-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest cursor-pointer font-body text-body-sm text-light-on-surface">
                <input
                  type="checkbox"
                  checked={Boolean(selectedConducts[item.id])}
                  onChange={(e) =>
                    setSelectedConducts((prev) => ({ ...prev, [item.id]: e.target.checked }))
                  }
                  className="mt-0.5 accent-light-primary"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-4 text-[13px] pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isTreatingDoctor} onChange={(e) => setIsTreatingDoctor(e.target.checked)} />
              I am this practitioner&apos;s treating doctor
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isInWa} onChange={(e) => setIsInWa(e.target.checked)} />
              Practising in Western Australia (WA)
            </label>
          </div>
          <div className={`p-3.5 rounded border ${anyConductChecked && !(isTreatingDoctor && isInWa) ? 'bg-light-error-container/40 border-light-error/50' : 'bg-light-secondary-container/50 border-light-primary/40'}`}>
            <p className="font-title text-title-sm text-light-on-surface">{ahpraDecision.status}</p>
            <p className="font-body text-body-sm text-light-on-surface mt-1">{ahpraDecision.detail}</p>
          </div>
        </div>
      )}

      {tool === 'indigenous' && (
        <div className="p-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-title text-title-md text-light-on-surface">
                Aboriginal &amp; Torres Strait Islander Cultural Safety / MBS Item 715 Drill
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Practice culturally safe yarning, Closing the Gap PBS registration, and Item 715 annual health checks.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-primary">
              {checked715Count} / {MBS_715_STEPS.length} checked
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {MBS_715_STEPS.map((step, idx) => (
              <label key={step} className="flex items-start gap-2.5 p-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest cursor-pointer font-body text-body-sm text-light-on-surface">
                <input
                  type="checkbox"
                  checked={Boolean(checked715[idx])}
                  onChange={(e) => setChecked715((prev) => ({ ...prev, [idx]: e.target.checked }))}
                  className="mt-0.5 accent-light-primary"
                />
                <span>{step}</span>
              </label>
            ))}
          </div>
          <p className="font-body text-[12px] text-light-on-surface-variant italic">
            <strong>Key phrasing:</strong> &ldquo;Are you of Aboriginal or Torres Strait Islander origin? Asking helps us ensure we offer culturally safe care and funded preventive checks tailored to you.&rdquo;
          </p>
        </div>
      )}
    </div>
  );
}
