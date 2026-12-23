import React, { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { WHATS_NEW } from '../lib/whatsNew';
import { markNewsSeen } from '../lib/newsSeen';
import { tr } from '../lib/i18n';

const FIRST_BATCH = 8;

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return tr(`${m}/${d}/${y}`, `${d}.${m}.${y}`);
};

export const WhatsNewModal: React.FC<{
  onDismiss: () => void;
  onCloseClick: () => void;
  aboveSplash?: boolean;
}> = ({ onDismiss, onCloseClick, aboveSplash = false }) => {
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    markNewsSeen();
  }, []);

  let shown = 0;
  const total = WHATS_NEW.reduce((n, s) => n + s.entries.length, 0);

  return (
    <Modal onClose={onDismiss} label={tr('What’s new?', 'Was ist neu?')} above={aboveSplash}>
      <button onClick={onCloseClick} aria-label={tr('Close', 'Schließen')} className="absolute top-3 right-3 text-2xl leading-none">
        ✕
      </button>
      <span className="text-xs uppercase font-bold text-retro-amber-dark block">RetroMind</span>
      <h3 className="text-3xl font-bold mb-5">{tr('What’s new?', 'Was ist neu?')}</h3>

      {WHATS_NEW.map((section) => {
        if (!showAll && shown >= FIRST_BATCH) return null;
        const entries = showAll ? section.entries : section.entries.slice(0, FIRST_BATCH - shown);
        shown += entries.length;
        return (
          <section key={section.version} className="mb-5">
            <span className="block text-xs uppercase font-bold text-retro-brown mb-3 pb-1 border-b border-retro-ink/20">
              {section.version === 'Unreleased' ? tr('Latest changes', 'Neueste Änderungen') : `Version ${section.version}`}
            </span>
            <ul className="space-y-4">
              {entries.map((e) => (
                <li key={e.id} lang={e.germanOnly ? 'de' : undefined}>
                  {(e.module || e.date || e.germanOnly) && (
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {e.module && (
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 border border-retro-ink/40 text-retro-brown">
                          {e.module === 'Gaming-Edition' ? '🕹️ Gaming' : e.module === 'Zeitreise' ? tr('Time Travel', 'Zeitreise') : e.module}
                        </span>
                      )}
                      {e.germanOnly && (
                        <span lang="en-US" className="text-[10px] uppercase font-bold px-1.5 py-0.5 border border-retro-ink/40 text-retro-tan">
                          German only
                        </span>
                      )}
                      {e.date && <span className="text-[10px] text-retro-tan">{formatDate(e.date)}</span>}
                    </div>
                  )}
                  {e.title && <strong className="block text-sm mb-1">{e.title}</strong>}
                  {e.text && <p className="text-xs leading-relaxed">{e.text}</p>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {!showAll && total > FIRST_BATCH && (
        <button
          onClick={() => setShowAll(true)}
          className="retro-button px-4 py-2 border-2 border-retro-ink bg-white font-bold text-sm"
        >
          {tr('Show older changes', 'Ältere Änderungen anzeigen')}
        </button>
      )}
    </Modal>
  );
};
