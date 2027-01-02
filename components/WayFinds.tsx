import React, { useState } from 'react';
import { AnswerThumb } from './CommonsPic';
import { tr } from '../lib/i18n';
import { playTap } from '../lib/uiSounds';
import type { CapturedMemory } from '../types';
import { thingOfMemory, wayNote, type WayThing } from '../lib/wayThings';
import { answerPic } from '../lib/answerPics';
import { WayCard } from './WayThings';
import './wayThings.css';

/** The things kept on the way to the pub, in the photo album; a tap opens one. */
export const WayFinds: React.FC<{ memories: CapturedMemory[]; birthYear: number | null; onSave: (m: CapturedMemory) => void; onRemove: (id: string) => void }> = ({ memories, birthYear, onSave, onRemove }) => {
  const [open, setOpen] = useState<WayThing | null>(null);
  const finds = memories.flatMap((m) => {
    const t = thingOfMemory(m.id);
    return t ? [{ m, t }] : [];
  });
  if (!finds.length) return <p className="rm-way-none">{tr('Nothing kept yet. Go out of the front door towards the S’Kneiple, and tap what appears there.', 'Noch nichts gemerkt. Geh durch die Haustür Richtung S’Kneiple und tipp an, was dort erscheint.')}</p>;
  return (
    <>
      <div className="rm-way-finds">
        {finds.map(({ m, t }) => (
          <button key={m.id} type="button" onClick={() => { playTap(); setOpen(t); }}>
            {answerPic(t.pic) ? <AnswerThumb label={t.pic} /> : <i aria-hidden="true">{t.emoji}</i>}
            <span><b>{t.name}</b>{wayNote(m)}</span>
          </button>
        ))}
      </div>
      {open && <WayCard thing={open} memory={memories.find((m) => thingOfMemory(m.id)?.pic === open.pic)} birthYear={birthYear} onSave={onSave} onRemove={onRemove} onClose={() => { playTap(); setOpen(null); }} closeLabel={tr('Close', 'Schließen')} page />}
    </>
  );
};
