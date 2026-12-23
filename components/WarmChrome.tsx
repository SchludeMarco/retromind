import React from 'react';
import { AppPhase } from '../types';
import { tr } from '../lib/i18n';
import { STATION_NAME } from '../lib/stations';
import { GamingCorner } from './GamingCorner';
import { TimetravelCorner } from './TimetravelCorner';
import { AdventCorner } from './AdventCorner';

// The top strip of the "Retro Warm" design (lib/theme.ts), after the Google
// Stitch mock-ups: logo, RETROMIND and the stop you are at, and at the
// right end the small Gaming joystick (components/GamingCorner, 2026-11-25).
// Since
// 2026-10-18 it holds no buttons any more: sound, settings, accounts, music
// and the bottom navigation moved behind the handle at the right edge
// (components/ControlHandle; the old bars are in _removed_content/).
// The logo is the way home: a tap leads back into the Stube (2026-12-23).
export const WarmTopBar: React.FC<{ phase: AppPhase; onHome: () => void; onAdvent: () => void }> = ({ phase, onHome, onAdvent }) => (
  <header className="rm-fixed fixed top-0 inset-x-0 z-[60] bg-retro-paper/95 backdrop-blur">
    <div className="max-w-6xl mx-auto px-3 sm:px-4 md:px-8 h-16 flex items-center gap-3">
      <button
        type="button"
        onClick={onHome}
        aria-label={tr('Back to the living room', 'Zurück in die Stube')}
        className="h-full flex items-center flex-shrink-0 cursor-pointer transition-transform active:scale-95"
      >
        <img src="/retromind-emblem-metal.webp" alt="" width={384} height={230} className="w-16 sm:w-[4.5rem] h-auto" />
      </button>
      <div className="rm-bar-name leading-tight min-w-0 flex-grow overflow-hidden">
        <span className="block font-serif font-bold text-base sm:text-lg md:text-xl tracking-tight text-retro-amber-dark truncate">RETROMIND</span>
        <span className="block text-xs text-retro-brown truncate">{STATION_NAME[phase]}</span>
      </div>
      <AdventCorner inBar onOpen={onAdvent} />
      <GamingCorner inBar />
      <TimetravelCorner inBar />
    </div>
    <div aria-hidden="true" className="rm-wood-rail" />
  </header>
);
