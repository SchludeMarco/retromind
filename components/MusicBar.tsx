import React, { createContext, useContext } from 'react';

// Everything that covers the whole screen (an area of the Stube, a card of
// today, a game of the hobby room) hides the music bar at the bottom edge. So
// each of them shows this one: the same bar, handed down by App.tsx through
// the context. Without music nothing shows (Marco, 2026-12-27).
export const MusicBarContext = createContext<React.ReactNode>(null);

export const MusicBar: React.FC<{ className?: string }> = ({ className = '' }) => {
  const bar = useContext(MusicBarContext);
  return bar ? <div className={`rm-musicbar no-print ${className}`}>{bar}</div> : null;
};

// The player panel or a song card lies over a game: the game waits.
const over = typeof document === 'undefined' ? [] : ['music-dock-backdrop', 'rm-fav-card-wrap'].map((c) => document.getElementsByClassName(c));
export const musicPanelOpen = () => over.some((c) => c.length > 0);
