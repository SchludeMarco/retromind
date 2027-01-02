import React, { useEffect, useId, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import { dropDraft, hasDraft, useDraft } from '../lib/drafts';
import './musicAsk.css';

// A question in two steps: first the groups (genres, TV stations), then what belongs to
// the chosen ones (bands, shows). Like every question in RetroMind it takes several
// answers, one's own words, or none. Used at the front door (components/MusicAsk.tsx) and
// at the TV (components/TvAsk.tsx).

export interface AskGroup { id: string; icon: string; name: string; /** Other spellings of the name. */ alias?: string[]; items: string[] }
export interface AskPicks { groups: string[]; ownGroups: string[]; items: string[] }
export interface AskTexts {
  /** Title and line below it, for both steps. */
  title: [string, string];
  sub: [string, string];
  otherGroup: string;
  otherItem: string;
  /** In front of one's own groups and items. */
  ownIcon: string;
  /** Only own groups: nothing to choose from. */
  typeIn: string;
  next: (n: number) => string;
  pickGroup: string;
  done: (n: number) => string;
  pickItem: string;
  /** Back to the first step. */
  back: string;
}

const Own: React.FC<{ draft: string; label: string; onAdd: (v: string) => void }> = ({ draft, label, onAdd }) => {
  const [v, setV] = useDraft(draft, '');
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    // Several at once, with commas.
    v.split(',').map((s) => s.trim().slice(0, 60)).filter(Boolean).forEach(onAdd);
    setV('');
  };
  return (
    <form className="rm-music-own" onSubmit={add}>
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={label} aria-label={label} enterKeyHint="done" autoComplete="off" />
      <button type="submit" disabled={!v.trim()} aria-label={tr('Add', 'Hinzufügen')}>＋</button>
    </form>
  );
};

export const TwoStepAsk: React.FC<{
  /** Under which name every tap is kept at once (lib/drafts.ts). */
  draft: string;
  groups: AskGroup[];
  /** The years it is about. */
  years: [number, number] | null;
  /** What was chosen earlier, if asked before. */
  before: AskPicks | null;
  texts: AskTexts;
  /** Another look: a class next to the basic one. */
  look?: string;
  onTick: () => void;
  onDone: (v: AskPicks) => void;
  onClose: () => void;
}> = ({ draft, groups: all, years, before: earlier, texts, look, onTick, onDone, onClose }) => {
  const [before] = useState(earlier);
  const titleId = useId();
  // Picked earlier, but never finished: it is all still there.
  const [resumed] = useState(() => hasDraft(draft));
  const finish = (v: AskPicks) => {
    dropDraft(draft);
    onDone(v);
  };
  const [step, setStep] = useDraft<0 | 1>(`${draft}/step`, 0);
  const [groups, setGroups] = useDraft<string[]>(`${draft}/groups`, before?.groups ?? []);
  const [ownGroups, setOwnGroups] = useDraft<string[]>(`${draft}/ownGroups`, before?.ownGroups ?? []);
  const [items, setItems] = useDraft<string[]>(`${draft}/items`, before?.items ?? []);
  const shown = all.filter((g) => groups.includes(g.id));
  const offered = new Set(shown.flatMap((g) => g.items));
  const known = new Set(all.flatMap((g) => g.items));
  // Ticked items of a group that was taken back don't count.
  const mine = items.filter((b) => offered.has(b) || !known.has(b));
  const ownItems = mine.filter((b) => !known.has(b));
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const add = (list: string[], v: string) => (list.some((x) => x.toLowerCase() === v.toLowerCase()) ? list : [...list, v]);
  const box = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    scroll.current?.scrollTo(0, 0);
  }, [step]);
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    } else if (e.key === 'Tab') {
      const list = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled), input')];
      const at = list.indexOf(document.activeElement as HTMLElement);
      if ((e.shiftKey && at <= 0) || (!e.shiftKey && at === list.length - 1)) {
        e.preventDefault();
        list[e.shiftKey ? list.length - 1 : 0]?.focus();
      }
    }
  };
  const chip = (key: string, label: React.ReactNode, on: boolean, press: () => void) => (
    <button key={key} type="button" aria-pressed={on} className={on ? 'is-on' : undefined} onClick={() => { onTick(); press(); }}>{label}</button>
  );
  const picked = groups.length + ownGroups.length;
  return (
    <div className={`rm-music-ask${look ? ` ${look}` : ''}`}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="rm-music-box" onKeyDown={keys}>
        <header>
          <small>{tr(`Step ${step + 1} of 2`, `Schritt ${step + 1} von 2`)}{years ? ` · ${years[0]}–${years[1]}` : ''}</small>
          <h2 id={titleId}>{texts.title[step]}</h2>
          <p>{texts.sub[step]}</p>
          {resumed && groups.length + ownGroups.length + items.length > 0 && <p role="status"><b>✔ {tr('Your picks from before are still here.', 'Deine Auswahl von vorhin ist noch da.')}</b></p>}
        </header>
        <div ref={scroll} className="rm-music-scroll">
          {step === 0 ? (
            <>
              <div className="rm-music-chips is-genres">
                {all.map((g) => chip(g.id, <><i aria-hidden="true">{g.icon}</i>{g.name}</>, groups.includes(g.id), () => setGroups(toggle(groups, g.id))))}
                {ownGroups.map((v) => chip(`own-${v}`, <><i aria-hidden="true">{texts.ownIcon}</i>{v}</>, true, () => setOwnGroups(ownGroups.filter((x) => x !== v))))}
              </div>
              <Own key="group" draft={`${draft}/newGroup`} label={texts.otherGroup} onAdd={(v) => {
                // Written out although it is on the list: tick that one.
                const hit = all.find((g) => [g.name, ...(g.alias ?? [])].some((n) => n.toLowerCase() === v.toLowerCase()));
                if (hit) setGroups((l) => add(l, hit.id));
                else setOwnGroups((l) => add(l, v));
              }} />
            </>
          ) : (
            <>
              {shown.map((g) => {
                const list = g.items;
                const full = list.every((b) => items.includes(b));
                return (
                  <section key={g.id}>
                    <h3>{g.icon} {g.name}<button type="button" onClick={() => { onTick(); setItems(full ? items.filter((b) => !list.includes(b)) : [...new Set([...items, ...list])]); }}>{full ? tr('None', 'Keine') : tr('All', 'Alle')}</button></h3>
                    <div className="rm-music-chips">{list.map((b) => chip(b, b, items.includes(b), () => setItems(toggle(items, b))))}</div>
                  </section>
                );
              })}
              {(ownItems.length > 0 || !shown.length) && (
                <section>
                  <h3>{texts.ownIcon} {tr('Your own', 'Deine eigenen')}</h3>
                  {!shown.length && !ownItems.length && <p>{texts.typeIn}</p>}
                  <div className="rm-music-chips">{ownItems.map((b) => chip(b, b, true, () => setItems(items.filter((x) => x !== b))))}</div>
                </section>
              )}
              <Own key="item" draft={`${draft}/newItem`} label={texts.otherItem} onAdd={(v) => {
                const hit = [...offered].find((b) => b.toLowerCase() === v.toLowerCase());
                setItems((l) => add(l, hit ?? v));
              }} />
            </>
          )}
        </div>
        <footer>
          {step === 0 ? (
            <button type="button" className="is-main" disabled={!picked} onClick={() => { onTick(); setStep(1); }}>{picked ? texts.next(picked) : texts.pickGroup}</button>
          ) : (
            <button type="button" className="is-main" disabled={!mine.length} onClick={() => finish({ groups, ownGroups, items: mine })}>{mine.length ? texts.done(mine.length) : texts.pickItem}</button>
          )}
          <div>
            {step === 1 && <button type="button" onClick={() => { onTick(); setStep(0); }}>‹ {texts.back}</button>}
            <button type="button" onClick={() => { if (!before) return finish({ groups: [], ownGroups: [], items: [] }); dropDraft(draft); onClose(); }}>{before ? tr('Cancel', 'Abbrechen') : tr('Skip question', 'Frage überspringen')}</button>
          </div>
        </footer>
      </div>
    </div>
  );
};
