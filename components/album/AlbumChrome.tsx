import React from 'react';
import { tr, getLang } from '../../lib/i18n';
import { AdventCorner } from '../AdventCorner';
import { timetravelLinkProps, timetravelOpened, type TimetravelArea } from '../../lib/timetravelLink';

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

/** The area "Timetravel" (Marco, 2026-12-11), since 2026-12-16 the doorway
 *  to Back to the Future (before: RetroMind Horizon), its own app like Gaming.
 *  It opens over this page with the time jump (TimetravelPortal), so the music
 *  keeps playing; the rows jump straight into its areas. */
export const AlbumTimetravel: React.FC = () => {
  const link = (area?: TimetravelArea) => timetravelLinkProps(area);
  const rows: { area: TimetravelArea; tint: string; icon: React.ReactNode; label: string; note: string }[] = [
    { area: 'sprung', tint: '#f7d9c4', icon: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />, label: tr('Time jump', 'Zeitsprung'), note: tr('+1 to +50 years: what waits there?', '+1 bis +50 Jahre: was wartet dort?') },
    { area: 'labor', tint: '#dcd3fa', icon: <path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9" />, label: tr('Think lab', 'Denklabor'), note: tr('think a “What if …” through', 'ein „Was wäre, wenn …“ zu Ende denken') },
    { area: 'fest', tint: '#cdeee8', icon: <path d="M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M9 15l2 2 4-4" />, label: tr('Already set', 'Steht fest'), note: tr('confirmed dates and clear trends', 'feste Termine und klare Trends') },
    { area: 'vermutung', tint: '#f5d3e6', icon: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />, label: tr('Guesses & what if', 'Vermutungen & Was wäre wenn'), note: tr('believe it or never?', 'glaubst du dran oder niemals?') },
    { area: 'kapsel', tint: '#e5dcf5', icon: <path d="M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3" />, label: tr('Time capsule', 'Zeitkapsel'), note: tr('your own predictions', 'deine eigenen Prognosen') },
  ];
  return (
    <div className="space-y-4 animate-fadeIn">
      <div>
        <p className="rm-album-kicker">{tr('Only forward', 'Nur noch nach vorn')}</p>
        <h2 className="rm-album-title">Back to the Future</h2>
      </div>
      <a {...link()} className="rm-album-tt-card">
        <span className="flex items-center gap-4">
          <img src="/bttf-logo-metal.webp" alt="Back to the Future" width={960} height={647} className="rm-album-tt-logo" />
          <span className="rm-album-tt-line flex-1" aria-hidden="true">
            <span className="rm-album-tt-dot" />
            <span className="rm-album-tt-future" />
          </span>
        </span>
        <span className="flex flex-col gap-2">
          <span className="text-base leading-snug text-[#c9cbe0]">
            {tr(
              'Jump 1 to 50 years ahead and see what probably waits there: confirmed dates, trends, bold guesses and what-ifs. Your own predictions go into a time capsule.',
              'Spring 1 bis 50 Jahre nach vorn und sieh, was dort wahrscheinlich wartet: feste Termine, Trends, mutige Vermutungen und Was-wäre-wenn. Deine eigenen Prognosen kommen in eine Zeitkapsel.'
            )}
          </span>
        </span>
        <span className="rm-album-tt-cta">{tr('Jump in', 'Losspringen')} ›</span>
        <span className="text-sm text-[#a3a6bf]">{tr('Opens right here; your music keeps playing.', 'Öffnet sich gleich hier, deine Musik läuft weiter.')}</span>
      </a>
      <div className="rm-album-card !p-0 overflow-hidden">
        {rows.map((r) => (
          <a key={r.area} {...link(r.area)} className="rm-album-row">
            <span className="rm-album-row-icon" style={{ background: r.tint }} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {r.icon}
              </svg>
            </span>
            <span className="flex-1 min-w-0 flex flex-col">
              <span className="font-bold">{r.label}</span>
              <span className="text-sm text-retro-brown">{r.note}</span>
            </span>
            <span className="text-retro-brown" aria-hidden="true">›</span>
          </a>
        ))}
      </div>
    </div>
  );
};
