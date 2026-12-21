import React, { useMemo, useState } from 'react';
import { CapturedMemory } from '../../types';
import { tr } from '../../lib/i18n';

// "Erinnerungen" in the photo album look (step 3 of the new design, canvas
// "Erinnerungen"): everything you have told, as polaroids sorted by decade,
// filtered by Kindheit / Jugend / Später. "Als Buch durchblättern" opens the
// life line (components/LifeLine) as before.

type Span = 'all' | 'child' | 'teen' | 'later';

const yearOf = (m: CapturedMemory): number | null => {
  if (m.year) return m.year;
  const d = parseInt(m.decade, 10);
  return Number.isFinite(d) && d > 1900 ? d + 5 : null;
};

/** Which part of life a memory belongs to (by the year, or the interview chapter). */
const spanOf = (m: CapturedMemory, birthYear: number | null): Exclude<Span, 'all'> | null => {
  if (m.id.startsWith('iv-')) {
    if (/Kindheit|Childhood|Ankommen|Arriving/.test(m.term)) return 'child';
    if (/Jugend|Youth/.test(m.term)) return 'teen';
  }
  const y = m.year ?? null;
  if (!birthYear || !y) return null;
  const age = y - birthYear;
  return age <= 12 ? 'child' : age <= 19 ? 'teen' : 'later';
};

const decadeOf = (m: CapturedMemory): number | null => {
  const y = yearOf(m);
  return y ? Math.floor(y / 10) * 10 : null;
};

const decadeName = (d: number) => (d >= 2000 ? tr(`The ${d}s`, `Die ${d}er`) : tr(`The ${String(d).slice(2)}s`, `Die ${String(d).slice(2)}er`));

/** Where the memory comes from, in plain words. */
const sourceOf = (m: CapturedMemory): string => {
  const when = m.year ? ` · ${m.year}` : '';
  if (m.id.startsWith('iv-')) return m.term.replace(/^Interview/, tr('Train ride', 'Zugfahrt'));
  if (m.id.startsWith('lq-')) return tr('How it was back then', 'Wie war’s damals') + when;
  if (m.kind === 'photo') return tr('Your photo', 'Dein Foto') + when;
  if (m.kind === 'buzzword') return tr(`Keyword: ${m.term}`, `Stichwort: ${m.term}`);
  return m.term + when;
};

const TINTS = ['#D9642B', '#1F4E5A', '#B58A1E', '#7A5C8E', '#3F7A5A'];
const ICON: Record<CapturedMemory['kind'], string> = { note: '✎', buzzword: '★', perspective: '👁', photo: '📷' };

const Polaroid: React.FC<{ m: CapturedMemory; i: number }> = ({ m, i }) => (
  <span className="rm-polaroid" style={{ transform: `rotate(${i % 2 ? 2.5 : -3}deg)` }} aria-hidden="true">
    {m.photo ? (
      <img src={m.photo} alt="" />
    ) : (
      <span className="rm-polaroid-fill" style={{ background: TINTS[i % TINTS.length] }}>{m.year ?? ICON[m.kind]}</span>
    )}
  </span>
);

export const AlbumMemories: React.FC<{
  memories: CapturedMemory[];
  birthYear: number | null;
  onOpenBook: () => void;
  onOpenTrain: () => void;
}> = ({ memories, birthYear, onOpenBook, onOpenTrain }) => {
  const [span, setSpan] = useState<Span>('all');
  const [shared, setShared] = useState(false);
  const told = useMemo(() => memories.filter((m) => m.answer.trim() || m.photo), [memories]);
  const shown = told.filter((m) => span === 'all' || spanOf(m, birthYear) === span);
  const groups = useMemo(() => {
    const map = new Map<number | null, CapturedMemory[]>();
    [...shown].sort((a, b) => (yearOf(a) ?? 9999) - (yearOf(b) ?? 9999) || a.createdAt - b.createdAt).forEach((m) => {
      const d = decadeOf(m);
      map.set(d, [...(map.get(d) ?? []), m]);
    });
    return [...map.entries()];
  }, [shown]);
  const decades = new Set(told.map(decadeOf).filter((d) => d !== null)).size;

  const share = async () => {
    const lines = told.slice(0, 12).map((m) => `• ${m.answer.trim()}${m.year ? ` (${m.year})` : ''}`);
    const text = `${tr('From my RetroMind memory book:', 'Aus meinem RetroMind-Erinnerungsbuch:')}\n${lines.join('\n')}`;
    try {
      if (navigator.share) await navigator.share({ title: tr('My memories', 'Meine Erinnerungen'), text });
      else {
        await navigator.clipboard.writeText(text);
        setShared(true);
        window.setTimeout(() => setShared(false), 2500);
      }
    } catch {
      /* cancelled */
    }
  };

  const tabs: { id: Span; label: string }[] = [
    { id: 'all', label: tr('All', 'Alle') },
    { id: 'child', label: tr('Childhood', 'Kindheit') },
    { id: 'teen', label: tr('Youth', 'Jugend') },
    { id: 'later', label: tr('Later', 'Später') },
  ];

  return (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="rm-album-kicker">
            {tr(`${told.length} ${told.length === 1 ? 'memory' : 'memories'} · ${decades} ${decades === 1 ? 'decade' : 'decades'}`, `${told.length} ${told.length === 1 ? 'Erinnerung' : 'Erinnerungen'} · ${decades} ${decades === 1 ? 'Jahrzehnt' : 'Jahrzehnte'}`)}
          </p>
          <h2 className="rm-album-title">{tr('Your book', 'Dein Buch')}</h2>
        </div>
        {told.length > 0 && (
          <button type="button" className="rm-mem-share" onClick={share}>
            {shared ? tr('Copied ✓', 'Kopiert ✓') : tr('Share', 'Teilen')}
          </button>
        )}
      </div>

      {told.length > 0 && (
        <div className="rm-mem-filter" role="tablist" aria-label={tr('Part of life', 'Lebensabschnitt')}>
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={span === t.id} className={span === t.id ? 'is-on' : ''} onClick={() => setSpan(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      {told.length === 0 && (
        <div className="rm-album-card text-center space-y-3">
          <p className="text-lg font-bold">{tr('Your book is still empty.', 'Dein Buch ist noch leer.')}</p>
          <p className="text-retro-brown">{tr('Every answer on the train ride lands here as a little photo.', 'Jede Antwort auf der Zugfahrt landet hier als kleines Foto.')}</p>
          <button type="button" className="rm-album-cta w-full" onClick={onOpenTrain}>{tr('Get on the train', 'In den Zug steigen')}</button>
        </div>
      )}

      {told.length > 0 && shown.length === 0 && (
        <p className="rm-album-card text-retro-brown">{tr('Nothing told for this part of life yet.', 'Für diesen Lebensabschnitt ist noch nichts erzählt.')}</p>
      )}

      {groups.map(([decade, list]) => (
        <section key={decade ?? 'none'} className="space-y-2.5">
          <div className="rm-mem-decade">
            <h3>{decade ? decadeName(decade) : tr('Without a year', 'Ohne Jahr')}</h3>
            <span aria-hidden="true" />
          </div>
          {list.map((m, i) => (
            <button key={m.id} type="button" className="rm-mem-card" onClick={onOpenBook}>
              <Polaroid m={m} i={i} />
              <span className="flex flex-col gap-1 min-w-0 text-left">
                {m.prompt && m.prompt !== 'x' && m.answer.trim().length < 40 && <span className="rm-mem-prompt">{m.prompt}</span>}
                <span className="rm-mem-quote">„{m.answer.trim() || m.term}“</span>
                <span className="rm-mem-source">{sourceOf(m)}</span>
              </span>
            </button>
          ))}
        </section>
      ))}

      {told.length > 0 && (
        <button type="button" className="rm-mem-book" onClick={onOpenBook}>
          📖 {tr('Leaf through as a book', 'Als Buch durchblättern')}
        </button>
      )}
    </div>
  );
};
