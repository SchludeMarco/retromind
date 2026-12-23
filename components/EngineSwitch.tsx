import React from 'react';
import { setEngineOn, useEngineOn } from '../lib/stubeEngine';
import { playTap } from '../lib/uiSounds';
import { tr } from '../lib/i18n';
import { ToggleKnob } from './fx/ToggleKnob';

/** The idling engine of the Stube on or off (lib/stubeEngine.ts), under the room. */
export const EngineSwitch: React.FC = () => {
  const on = useEngineOn();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={tr('Engine sound', 'Motorgeräusch')}
      className={`rm-stube-roombtn is-engine inline-flex items-center gap-2${on ? ' is-on' : ''}`}
      onClick={() => {
        playTap();
        setEngineOn(!on);
      }}
    >
      <span aria-hidden="true">{on ? '🔊' : '🔇'}</span> {on ? tr('Engine on', 'Motor an') : tr('Engine off', 'Motor aus')}
      <ToggleKnob on={on} onColor="#e08a3c" />
    </button>
  );
};
