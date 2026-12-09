import React from 'react';
import { tr, getLang } from '../../lib/i18n';
import { AdventCorner } from '../AdventCorner';
import { gamingHref } from '../../lib/gamingLink';

// The photo album look's frame (Marco, 2026-12-06, the new surface he chose
// from the design canvas): a greeting with the menu "M" on top, four areas in
// a bar at the bottom (Zuhause, Zugfahrt, Erinnerungen, Spielhalle). Shown on
// the home page of the design "Fotoalbum" (lib/theme.ts useAlbum).

export type AlbumTab = 'home' | 'train' | 'memories' | 'arcade';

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
  train: <path d="M7 3h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM5 11h14M8 17l-2 4M16 17l2 4" />,
  memories: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M9 7h6" />,
  arcade: <path d="M8 8h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 8zM8 11v4M6 13h4M15.5 12h.01M17.5 14h.01" />,
};

export const AlbumTabBar: React.FC<{ active: AlbumTab; onTab: (t: AlbumTab) => void }> = ({ active, onTab }) => {
  const tabs: { id: AlbumTab; label: string }[] = [
    { id: 'home', label: tr('Home', 'Zuhause') },
    { id: 'train', label: tr('Train ride', 'Zugfahrt') },
    { id: 'memories', label: tr('Memories', 'Erinnerungen') },
    { id: 'arcade', label: tr('Arcade', 'Spielhalle') },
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
        </button>
      ))}
    </nav>
  );
};

const Row: React.FC<{ href: string; tint: string; icon: React.ReactNode; label: string; note: string }> = ({ href, tint, icon, label, note }) => (
  <a href={href} className="rm-album-row">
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
  const href = gamingHref();
  return (
    <div className="space-y-4 animate-fadeIn">
      <div>
        <p className="rm-album-kicker">{tr('Play, collect, win', 'Spielen, sammeln, gewinnen')}</p>
        <h2 className="rm-album-title">{tr('Arcade', 'Spielhalle')}</h2>
      </div>
      <a href={href} className="rm-album-arcade-card">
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
        <Row href={href} tint="#f7e3b5" icon={<path d="M13 2L4 14h7l-1 8 9-12h-7z" />} label={tr('Daily challenge', 'Tages-Challenge')} note={tr('new every day', 'jeden Tag neu')} />
        <Row href={href} tint="#f4d5c6" icon={<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" />} label={tr('Boss of the week', 'Endgegner der Woche')} note={tr('new every Monday', 'jeden Montag neu')} />
        <Row href={href} tint="#dce7e5" icon={<path d="M3 8h18v13H3zM12 8v13M3 12h18M12 8c-2-4-6-4-6-1s6 1 6 1 6 2 6-1-4-3-6 1" />} label={tr('Advent calendar', 'Adventskalender')} note={adventNote()} />
      </div>
    </div>
  );
};
