import { useMemo, useState } from 'react';
import {
  AUSTRALIAN_DRUG_FORMULARY,
  AUSTRALIAN_LAB_RANGES,
  GUIDELINE_SUMMARIES,
} from '../data/referenceLibrary';

type LibrarySection = 'labs' | 'drugs' | 'guidelines';

export function ReferenceLibraryView() {
  const [section, setSection] = useState<LibrarySection>('labs');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const labs = useMemo(
    () =>
      AUSTRALIAN_LAB_RANGES.filter(
        (l) => !q || `${l.analyte} ${l.category} ${l.notes} ${l.source}`.toLowerCase().includes(q)
      ),
    [q]
  );

  const drugs = useMemo(
    () =>
      AUSTRALIAN_DRUG_FORMULARY.filter(
        (d) =>
          !q ||
          `${d.name} ${d.drugClass} ${d.pbsStatus} ${d.pbsNote} ${d.renalCaution}`.toLowerCase().includes(q)
      ),
    [q]
  );

  const guidelines = useMemo(
    () =>
      GUIDELINE_SUMMARIES.filter(
        (g) =>
          !q ||
          `${g.title} ${g.subject} ${g.edition} ${g.summary} ${g.keyThresholds.join(' ')}`.toLowerCase().includes(q)
      ),
    [q]
  );

  return (
    <section className="flex flex-col gap-gutter-md" aria-label="Offline Australian reference library">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
        <div className="inline-flex p-1 rounded border border-light-outline-variant bg-light-surface-container-low w-fit">
          {(
            [
              { id: 'labs', label: 'Lab Ranges (SI)' },
              { id: 'drugs', label: 'Drug Formulary & PBS' },
              { id: 'guidelines', label: 'Guideline Summaries' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`px-3 py-1.5 rounded-sm font-label text-label-sm whitespace-nowrap ${
                section === t.id
                  ? 'bg-light-surface-container-lowest text-light-primary shadow-xs'
                  : 'text-light-on-surface-variant'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <label className="relative flex items-center w-full sm:w-72">
          <span className="sr-only">Search reference library</span>
          <span
            className="material-symbols-outlined text-title-lg text-light-on-surface-variant absolute left-3 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search offline library..."
            className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:outline-none"
          />
        </label>
      </div>

      {section === 'labs' && (
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant font-label text-label-sm">
                <th className="py-3 px-4">Analyte</th>
                <th className="py-3 px-4">Reference Range</th>
                <th className="py-3 px-4">Unit</th>
                <th className="py-3 px-4">Clinical Note</th>
                <th className="py-3 px-4">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
              {labs.map((lab) => (
                <tr key={lab.id}>
                  <td className="py-3 px-4 font-label text-label-md text-light-on-surface">
                    {lab.analyte}
                    <div className="font-body text-body-sm text-light-on-surface-variant">
                      {lab.category}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-mono-sm text-light-primary tabular-nums whitespace-nowrap">
                    {lab.range}
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-variant whitespace-nowrap">
                    {lab.unit}
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-variant">{lab.notes}</td>
                  <td className="py-3 px-4 text-light-on-surface-variant whitespace-nowrap">
                    {lab.source} ({lab.year})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'drugs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {drugs.map((drug) => (
            <article
              key={drug.id}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-title text-title-md text-light-primary">{drug.name}</h3>
                <span className="font-label text-label-sm text-light-secondary">
                  {drug.pbsStatus}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {drug.drugClass} · {drug.source} ({drug.year})
              </p>
              <p className="font-body text-body-sm text-light-on-surface pt-1">
                <strong>Adult dose:</strong> {drug.adultDose}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                <strong>PBS:</strong> {drug.pbsNote}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                <strong>Renal:</strong> {drug.renalCaution}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                <strong>Pregnancy:</strong> {drug.pregnancyCategory}
              </p>
            </article>
          ))}
        </div>
      )}

      {section === 'guidelines' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {guidelines.map((g) => (
            <article
              key={g.id}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-xs"
            >
              <p className="font-label text-label-sm text-light-secondary">
                {g.subject} · {g.edition} ({g.year})
              </p>
              <h3 className="font-title text-title-md text-light-primary">{g.title}</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                {g.summary}
              </p>
              <ul className="pl-gutter-md list-disc font-body text-body-sm text-light-on-surface flex flex-col gap-1 pt-1">
                {g.keyThresholds.map((th) => (
                  <li key={th}>{th}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
