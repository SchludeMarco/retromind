import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../../lib/i18n';
import { WHATS_NEW } from '../../lib/whatsNew';
import { markNewsSeen } from '../../lib/newsSeen';

// "What's new?" in the arcade's settings (Marco, 2026-11-29: "Was ist neu?
// … wie in RetroMind allgemein"): the very same list as in the main app's
// settings (components/WhatsNewModal.tsx, fed from CHANGELOG.md), with the
// same "seen" mark and the area of each change, in the hall's look.

const FIRST_BATCH = 8;

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return tr(`${m}/${d}/${y}`, `${d}.${m}.${y}`);
};

export const WhatsNew: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [showAll, setShowAll] = useState(false);
  useEffect(() => {
    markNewsSeen();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  let shown = 0;
  const total = WHATS_NEW.reduce((n, s) => n + s.entries.length, 0);

  // On top of everything: the settings box would otherwise hold it inside.
  return createPortal(
    <div className="overlay news-overlay" onClick={onClose}>
      <div className="dialog news" role="dialog" aria-modal="true" aria-label={tr('What’s new?', 'Was ist neu?')} onClick={(e) => e.stopPropagation()}>
        <button className="px-btn close-x" onClick={onClose} aria-label={tr('Close', 'Schließen')} data-nav>
          ✕
        </button>
        <p className="pixel-font news-kicker">RETROMIND GAMING</p>
        <h2 className="pixel-font news-title">{tr('✨ WHAT’S NEW?', '✨ WAS IST NEU?')}</h2>
        {WHATS_NEW.map((section) => {
          if (!showAll && shown >= FIRST_BATCH) return null;
          const entries = showAll ? section.entries : section.entries.slice(0, FIRST_BATCH - shown);
          shown += entries.length;
          return (
            <section key={section.version} className="news-section">
              <h3 className="pixel-font news-version">
                {section.version === 'Unreleased' ? tr('LATEST CHANGES', 'NEUESTE ÄNDERUNGEN') : `VERSION ${section.version}`}
              </h3>
              <ul className="news-list">
                {entries.map((e) => (
                  <li key={e.id} lang={e.germanOnly ? 'de' : undefined}>
                    {(e.module || e.date || e.germanOnly) && (
                      <div className="news-meta">
                        {e.module && (
                          <span className="news-module">{e.module === 'Gaming-Edition' ? '🕹️ GAMING' : e.module === 'Zeitreise' ? tr('TIME TRAVEL', 'ZEITREISE') : e.module.toUpperCase()}</span>
                        )}
                        {e.date && <span>{formatDate(e.date)}</span>}
                        {e.germanOnly && (
                          <span lang="en-US" className="news-german">
                            GERMAN ONLY
                          </span>
                        )}
                      </div>
                    )}
                    {e.title && <strong className="news-entry-title">{e.title}</strong>}
                    {e.text && <p className="news-text">{e.text}</p>}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {!showAll && total > FIRST_BATCH && (
          <button className="px-btn" onClick={() => setShowAll(true)} data-nav>
            {tr('SHOW OLDER CHANGES', 'ÄLTERE ÄNDERUNGEN ANZEIGEN')}
          </button>
        )}
      </div>
    </div>,
    document.querySelector('.arcade') ?? document.body
  );
};
