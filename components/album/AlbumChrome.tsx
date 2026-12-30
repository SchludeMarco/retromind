import React from 'react';
import { tr, getLang } from '../../lib/i18n';
import { AdventCorner } from '../AdventCorner';
import { timetravelOpened } from '../../lib/timetravelLink';

// The photo album look's frame (Marco, 2026-12-06, the new surface he chose
// from the design canvas): a greeting on top, five areas in a bar at the
// bottom; the settings behind the handle at the right edge (ControlHandle). Since 2026-12-21 (Marco: "Echt bequem muss das sein")
// only what friends open nearly every day: Zuhause, Gegenwart (with the red
// count of what is still open), Radio, Spielhalle and Future. The train ride
// and the memories wait in the photo album on the coffee table. Shown on
// the home page of the design "Fotoalbum" (lib/theme.ts useAlbum).

export type AlbumTab = 'home' | 'today' | 'radio' | 'arcade' | 'timetravel';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 5 || h >= 22) return tr('Still awake', 'Noch wach');
  if (h < 11) return tr('Good morning', 'Guten Morgen');
  if (h < 17) return tr('Hello', 'Hallo');
  return tr('Good evening', 'Guten Abend');
};

export const AlbumHeader: React.FC<{
  name: string;
  /** The day one is in now, "YYYY-MM-DD". */
  date: string;
  /** Choose another one (Marco, 2026-12-27: a button at the very top left). */
  onDate: () => void;
  onAdvent: () => void;
}> = ({ name, date, onDate, onAdvent }) => {
  const first = name.trim().split(/\s+/)[0] || '';
  const today = new Date().toLocaleDateString(getLang() === 'de' ? 'de-DE' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  const [y, m, d] = date.split('-').map(Number);
  const there = new Date(y, m - 1, d).toLocaleDateString(getLang() === 'de' ? 'de-DE' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <header className="rm-album-head">
      <button type="button" className="rm-date-btn" onClick={onDate} aria-haspopup="dialog">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path className="rm-date-btn-min" d="M12 12V6.5" />
          <path className="rm-date-btn-hour" d="M12 12h3.5" />
        </svg>
        <span>
          <b>{tr('Another date', 'Anderes Datum')}</b>
          <small>{tr(`Now: ${there}`, `Jetzt: ${there}`)}</small>
        </span>
      </button>
      <div className="rm-album-hello">
        <p className="rm-album-kicker">{today}</p>
        <h1 className="rm-album-title">
          {greeting()}
          {first ? `, ${first}` : ''}
        </h1>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <AdventCorner inBar onOpen={onAdvent} />
      </div>
    </header>
  );
};

const ICONS: Record<AlbumTab, React.ReactNode> = {
  home: <path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6" />,
  today: <path d="M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8.5 15l2.5 2.5 4.5-4.5" />,
  radio: <path d="M3 9h18v11H3zM7 9l10-5M7.5 16.5a2 2 0 1 0 0-.01M14 13h4M14 16h4" />,
  timetravel: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  arcade: <path d="M8 8h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 8zM8 11v4M6 13h4M15.5 12h.01M17.5 14h.01" />,
};

export const AlbumTabBar: React.FC<{ active: AlbumTab; onTab: (t: AlbumTab) => void; todayLeft?: number }> = ({ active, onTab, todayLeft = 0 }) => {
  const tabs: { id: AlbumTab; label: string }[] = [
    { id: 'home', label: tr('Home', 'Zuhause') },
    { id: 'today', label: tr('Present', 'Gegenwart') },
    { id: 'radio', label: 'Radio' },
    { id: 'arcade', label: tr('Arcade', 'Spielhalle') },
    { id: 'timetravel', label: 'Future' },
  ];
  return (
    <nav className="rm-album-tabs rm-fixed no-print" aria-label={tr('Areas', 'Bereiche')}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onTab(t.id)}
          aria-current={active === t.id ? 'page' : undefined}
          className={`rm-album-tab ${active === t.id ? 'is-active' : ''}${t.id === 'timetravel' ? ' is-future' : ''}`}
        >
          {t.id === 'timetravel' ? (
            // Its own glowing emblem, raised out of the bar (Marco, 2026-12-25: easier to get to).
            <img src="/bttf-emblem-metal.webp" alt="" width={46} height={46} />
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {ICONS[t.id]}
            </svg>
          )}
          {t.label}
          {t.id === 'today' && todayLeft > 0 && (
            <span className="rm-album-tab-count" aria-label={tr(`${todayLeft} open`, `${todayLeft} offen`)}>
              {todayLeft}
            </span>
          )}
          {t.id === 'timetravel' && !timetravelOpened() && <span className="rm-album-tab-dot" aria-label={tr('new', 'neu')} />}
        </button>
      ))}
    </nav>
  );
};
