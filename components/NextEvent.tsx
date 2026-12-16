import React, { useEffect, useState } from 'react';
import { tr } from '../lib/i18n';
import { monthLabel, nextBigEvent, type BigEvent } from '../lib/sinceThen';
import { fetchSummary, type WikiSummary } from '../gaming/lib/wiki';
import { Modal } from './Modal';

// The next big event after the date you travelled to, in the green
// "Als Nächstes" box (Marco, 2026-12-16): a picture, the month and what
// happened; a tap opens more about it (Wikipedia, through /api/proxy).

const useSummary = (ev: BigEvent | null) => {
  const [sum, setSum] = useState<WikiSummary | null | undefined>(undefined);
  useEffect(() => {
    setSum(undefined);
    if (!ev) return;
    let alive = true;
    void fetchSummary(ev.wiki).then((s) => { if (alive) setSum(s); });
    return () => { alive = false; };
  }, [ev?.wiki]);
  return sum;
};

export const NextEvent: React.FC<{ date?: string }> = ({ date }) => {
  const ev = date ? nextBigEvent(date) : null;
  const sum = useSummary(ev);
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => { setImgFailed(false); setOpen(false); }, [ev?.wiki]);
  if (!ev) return null;
  const thumb = !imgFailed ? sum?.thumbnailSmall || sum?.thumbnail : undefined;
  const big = !imgFailed ? sum?.thumbnail || sum?.thumbnailSmall : undefined;
  return (
    <>
      <button
        type="button"
        className="rm-nextevent"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        <span className="rm-nextevent-pic" aria-hidden="true">
          {thumb ? <img src={thumb} alt="" loading="lazy" onError={() => setImgFailed(true)} /> : <span className="rm-nextevent-emoji">{ev.emoji}</span>}
        </span>
        <span className="rm-nextevent-info">
          <span className="rm-nextevent-kicker">{tr('The next big event', 'Das nächste große Ereignis')} · {monthLabel(ev)}</span>
          <span className="rm-nextevent-title">{ev.emoji} {ev.text}</span>
          <span className="rm-nextevent-more">{tr('Tap for more', 'Antippen für mehr')} ›</span>
        </span>
      </button>
      {open && (
        <Modal label={ev.text} onClose={() => setOpen(false)}>
          <button type="button" onClick={() => setOpen(false)} className="absolute top-3 right-4 text-2xl font-bold rm-tap" aria-label={tr('Close', 'Schließen')}>×</button>
          <p className="text-xs uppercase tracking-widest font-bold text-retro-amber-dark mb-1">{monthLabel(ev)}</p>
          <h2 className="text-2xl mb-3 pr-8">{ev.emoji} {ev.text}</h2>
          {big && (
            <img src={big} alt={sum?.title ?? ''} className="w-full max-h-72 object-cover rounded-xl mb-3" onError={() => setImgFailed(true)} />
          )}
          {sum ? (
            <>
              <p className="text-retro-brown leading-relaxed mb-3">{sum.extract}</p>
              <a href={sum.url} target="_blank" rel="noopener noreferrer" className="underline font-semibold">
                {tr('Read more on Wikipedia ›', 'Mehr dazu auf Wikipedia ›')}
              </a>
            </>
          ) : sum === undefined ? (
            <p className="text-retro-brown italic">{tr('Loading more about it …', 'Mehr dazu wird geladen …')}</p>
          ) : (
            <p className="text-retro-brown italic">{tr('More about it could not be loaded right now.', 'Mehr dazu ließ sich gerade nicht laden.')}</p>
          )}
        </Modal>
      )}
    </>
  );
};
