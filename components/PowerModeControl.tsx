import React from 'react';
import { setPowerMode, usePowerMode } from '../lib/powerMode';
import { tr } from '../lib/i18n';

// The switch for the power mode (lib/powerMode.ts), under the screen color.
export const PowerModeControl: React.FC = () => {
  const on = usePowerMode();
  return (
    <div className="mt-5">
      <span className="block text-xs uppercase font-bold text-retro-brown mb-2">{tr('Power mode', 'Power-Modus')}</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={tr('Power mode', 'Power-Modus')}
        onClick={() => setPowerMode(!on)}
        className={`retro-button px-4 py-2 border-2 border-retro-ink font-bold text-sm ${on ? 'bg-retro-amber-dark text-white' : 'bg-white'}`}
      >
        ⚡ {on ? tr('On', 'An') : tr('Off', 'Aus')}
      </button>
      <p className="text-sm mt-2">
        {on
          ? tr('All effects in full. Needs a strong phone and more battery.', 'Alle Effekte in voller Pracht. Braucht ein starkes Handy und mehr Akku.')
          : tr('Runs light and saves battery. Turn it on for all effects in full.', 'Läuft sparsam und schont den Akku. Schalte ihn ein für alle Effekte in voller Pracht.')}
      </p>
    </div>
  );
};
