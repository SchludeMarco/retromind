import React from 'react';
import { tr, getLang } from '../../lib/i18n';
import { AdventCorner } from '../AdventCorner';
import { gamingLinkProps } from '../../lib/gamingLink';
import { timetravelLinkProps, timetravelOpened, type TimetravelArea } from '../../lib/timetravelLink';

// The photo album look's frame (Marco, 2026-12-06, the new surface he chose
// from the design canvas): a greeting with the menu "M" on top, five areas in
// a bar at the bottom. Since 2026-12-21 (Marco: "Echt bequem muss das sein")
// only what friends open nearly every day: Zuhause, Heute (with the red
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
  year: number;
  hasNews: boolean;
  onMenu: () => void;
  onAdvent: () => void;
}> = ({ name, year, hasNews, onMenu, onAdvent }) => {
  const first = name.trim().split(/\s+/)[0] || '';
  const today = new Date().toLocaleDateString(getLang() === 'de' ? 'de-DE' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <header className="rm-album-head">
      <div className="min-w-0">
        <p className="rm-album-kicker">
          {today} · {tr(`Destination ${year}`, `Reiseziel ${year}`)}
        </p>
        <h1 className="rm-album-title">
          {greeting()}
          {first ? `, ${first}` : ''}
        </h1>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <AdventCorner inBar onOpen={onAdvent} />
        <button
          type="button"
          onClick={onMenu}
          className="rm-album-avatar"
          aria-label={hasNews ? tr('Menu (something new)', 'Menü (etwas Neues)') : tr('Menu', 'Menü')}
        >
          {(first[0] || 'R').toUpperCase()}
          {hasNews && <span className="rm-album-avatar-dot" aria-hidden="true" />}
        </button>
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
    { id: 'today', label: tr('Today', 'Heute') },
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
          className={`rm-album-tab ${active === t.id ? 'is-active' : ''}`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {ICONS[t.id]}
          </svg>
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

const Row: React.FC<{ tint: string; icon: React.ReactNode; label: string; note: string }> = ({ tint, icon, label, note }) => (
  <a {...gamingLinkProps()} className="rm-album-row">
    <span className="rm-album-row-icon" style={{ background: tint }} aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {icon}
      </svg>
    </span>
    <span className="flex-1 font-bold">{label}</span>
    <span className="text-sm text-retro-brown">{note}</span>
  </a>
);

/** "Tür 7 heute neu" from Dec 1 to 24, otherwise when it comes back. */
const adventNote = () => {
  const d = new Date();
  if (d.getMonth() === 11 && d.getDate() <= 24) return tr(`Door ${d.getDate()} new today`, `Tür ${d.getDate()} heute neu`);
  return tr('in December', 'im Dezember');
};

/** The area "Spielhalle": a calm doorway; inside, RetroMind Gaming stays as it is. */
export const AlbumArcade: React.FC = () => {
  return (
    <div className="space-y-4 animate-fadeIn">
      <div>
        <p className="rm-album-kicker">{tr('Play, collect, win', 'Spielen, sammeln, gewinnen')}</p>
        <h2 className="rm-album-title">{tr('Arcade', 'Spielhalle')}</h2>
      </div>
      <a {...gamingLinkProps()} className="rm-album-arcade-card">
        <span className="flex items-start justify-between gap-3">
          <span className="flex flex-col gap-2">
            <span className="rm-album-arcade-name">RetroMind Gaming</span>
            <span className="text-base leading-snug text-[#d9d3e8]">
              {tr('The hall with arcade machines, music and high scores. Inside it stays loud and colourful.', 'Die Halle mit Automaten, Musik und Highscores. Drinnen bleibt alles bunt und laut.')}
            </span>
          </span>
          <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#e86a9a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
            <rect x="6" y="2" width="12" height="20" rx="2" />
            <rect x="8" y="4" width="8" height="7" rx="1" stroke="#6ec6d9" />
            <circle cx="10" cy="15" r="1.4" />
            <path d="M14 14h2M15 13v2" />
          </svg>
        </span>
        <span className="rm-album-cta mt-4">{tr('Enter the hall', 'Halle betreten')}</span>
      </a>
      <div className="rm-album-card !p-0 overflow-hidden">
        <Row tint="#f7e3b5" icon={<path d="M13 2L4 14h7l-1 8 9-12h-7z" />} label={tr('Daily challenge', 'Tages-Challenge')} note={tr('new every day', 'jeden Tag neu')} />
        <Row tint="#f4d5c6" icon={<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" />} label={tr('Boss of the week', 'Endgegner der Woche')} note={tr('new every Monday', 'jeden Montag neu')} />
        <Row tint="#dce7e5" icon={<path d="M3 8h18v13H3zM12 8v13M3 12h18M12 8c-2-4-6-4-6-1s6 1 6 1 6 2 6-1-4-3-6 1" />} label={tr('Advent calendar', 'Adventskalender')} note={adventNote()} />
      </div>
    </div>
  );
};

/** The area "Timetravel" (Marco, 2026-12-11), since 2026-12-16 the doorway
 *  to Back to the Future (before: RetroMind Horizon), its own app like Gaming.
 *  It opens over this page with the time jump (TimetravelPortal), so the music
 *  keeps playing; the four rows jump straight into its areas. */
export const AlbumTimetravel: React.FC = () => {
  const link = (area?: TimetravelArea) => timetravelLinkProps(area);
  const rows: { area: TimetravelArea; tint: string; icon: React.ReactNode; label: string; note: string }[] = [
    { area: 'sprung', tint: '#f7d9c4', icon: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />, label: tr('Time jump', 'Zeitsprung'), note: tr('+1 to +50 years: what waits there?', '+1 bis +50 Jahre: was wartet dort?') },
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
          <img src="/bttf-logo.webp" alt="Back to the Future" width={240} height={240} className="rm-album-tt-logo" />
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
