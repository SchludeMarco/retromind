import React, { useState } from 'react';
import { tr } from '../lib/i18n';
import { INITIALS_LENGTH, cleanInitials, setInitials, useInitials } from '../lib/initials';
import type { Row } from '../lib/challenges';

export const RecordRows: React.FC<{ rows: Row[]; show: (score: number) => string }> = ({ rows, show }) => (
  <ol className="rm-ch-rows">
    {rows.map((r, i) => (
      <li key={r.name} className={r.me ? 'is-me' : ''}>
        <span>{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`}</span>
        <b>{r.name}</b>
        <span>{show(r.score)}</span>
      </li>
    ))}
  </ol>
);

/** Asks for the three letters once, so the friends can see who it was. */
export const InitialsForm: React.FC = () => {
  const initials = useInitials();
  const [draft, setDraft] = useState('');
  if (initials.length === INITIALS_LENGTH) return null;
  const ok = cleanInitials(draft).length === INITIALS_LENGTH;
  return (
    <form className="rm-ch-ini" onSubmit={(e) => { e.preventDefault(); if (ok) setInitials(draft); }}>
      <label>
        {tr('Your three letters for the table:', 'Dein Kürzel für die Tabelle:')}
        <input value={draft} maxLength={3} placeholder="ABC" autoCapitalize="characters" autoComplete="off" onChange={(e) => setDraft(cleanInitials(e.target.value))} />
      </label>
      <button type="submit" disabled={!ok}>{tr('Enter', 'Eintragen')}</button>
    </form>
  );
};
