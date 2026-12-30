import type { AccountProgress } from '../types';

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const str = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportProgressAsCsv(email: string, account: AccountProgress): void {
  const headers = [
    'questionId',
    'selected',
    'correct',
    'confidence',
    'errorType',
    'timeTakenSec',
    'answeredAt',
    'personalNote',
  ];

  const rows = Object.entries(account.answeredMap).map(([qid, rec]) =>
    [
      qid,
      rec.selected,
      rec.correct ? 'true' : 'false',
      rec.confidence ?? '',
      rec.errorType ?? '',
      rec.timeTakenSec ?? '',
      rec.answeredAt,
      account.notesMap?.[qid] ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const safeEmail = email.replace(/[\r\n]/g, ' ').trim();
  const csv = [
    `# AMC MasterFLO Decrypted Study Export for ${safeEmail} (${new Date().toISOString()})`,
    headers.join(','),
    ...rows,
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `amc-masterflo-export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Triggers browser print-to-PDF cleanly without relying on popup window.open. */
export function exportProgressAsPrintablePdf(): void {
  window.print();
}

export function downloadRecoveryPhraseFile(phrase: string): void {
  const content = [
    'AMC MasterFLO — Personal End-to-End Encryption Recovery Phrase',
    `Generated: ${new Date().toISOString()}`,
    '',
    'IMPORTANT: Store this phrase somewhere safe offline.',
    'If you lose this recovery phrase, encrypted study notes cannot be recovered.',
    '',
    phrase,
    '',
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'amc-masterflo-recovery-phrase.txt';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
