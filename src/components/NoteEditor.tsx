import { useState } from 'react';
import { AMC_SUBJECTS } from '../data/blueprint';
import type { AmcSubject, CustomNote, NoteHighlightColor } from '../types';

interface NoteEditorProps {
  initialTitle?: string;
  initialSubject?: AmcSubject;
  initialBody?: string;
  initialTags?: string[];
  initialColor?: NoteHighlightColor;
  sourceType: CustomNote['sourceType'];
  sourceId?: string;
  saveLabel?: string;
  onSave: (draft: Omit<CustomNote, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onCancel?: () => void;
}

const COLOR_OPTIONS: Array<{ id: NoteHighlightColor; label: string; dotClass: string }> = [
  { id: 'teal', label: 'Teal Pearl', dotClass: 'bg-light-primary' },
  { id: 'amber', label: 'High Yield', dotClass: 'bg-streak' },
  { id: 'coral', label: 'Red Flag', dotClass: 'bg-light-error' },
  { id: 'slate', label: 'General', dotClass: 'bg-light-outline' },
];

export function NoteEditor({
  initialTitle = '',
  initialSubject = 'Medicine',
  initialBody = '',
  initialTags = [],
  initialColor = 'teal',
  sourceType,
  sourceId,
  saveLabel = 'Save Note to Vault',
  onSave,
  onCancel,
}: NoteEditorProps) {
  const [title, setTitle] = useState(initialTitle);
  const [subject, setSubject] = useState<AmcSubject>(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [tagsRaw, setTagsRaw] = useState(initialTags.join(', '));
  const [color, setColor] = useState<NoteHighlightColor>(initialColor);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);
    onSave({
      title: title.trim() || `${subject} Study Note`,
      subject,
      sourceType,
      sourceId,
      tags,
      color,
      body: body.trim(),
    });
    setBody('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-3"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note title (e.g. DKA Potassium Rule)"
          className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface"
        />
        <select
          aria-label="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value as AmcSubject)}
          className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface"
        >
          {AMC_SUBJECTS.map((subj) => (
            <option key={subj} value={subj}>
              {subj}
            </option>
          ))}
        </select>
      </div>

      <textarea
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write your clinical note, mnemonic, or guideline takeaway..."
        className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface"
        required
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="Tags (comma-separated)"
            className="px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface w-48"
          />
          <div className="flex items-center gap-1.5">
            {COLOR_OPTIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                title={c.label}
                aria-label={c.label}
                onClick={() => setColor(c.id)}
                className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                  color === c.id ? 'border-light-on-surface scale-110' : 'border-transparent'
                }`}
              >
                <span className={`w-4 h-4 rounded-full ${c.dotClass}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1.5 rounded border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
          >
            {saveLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
