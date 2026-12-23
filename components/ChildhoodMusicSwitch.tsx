import React from 'react';
import { tr } from '../lib/i18n';
import { ToggleKnob } from './fx/ToggleKnob';
import { setChildhoodMusic, useChildhoodMusic } from '../lib/childhoodMusic';

/** On/off for "music of my childhood" (lib/childhoodMusic.ts): under the destination time and in the settings. */
export const ChildhoodMusicSwitch: React.FC<{ decade?: string; className?: string }> = ({ decade, className = '' }) => {
  const on = useChildhoodMusic();
  const era = decade ? (Number(decade) >= 2000 ? decade : decade.slice(2)) : '';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setChildhoodMusic(!on)}
      className={`rm-childhood-switch inline-flex items-center gap-3 rounded-full border border-current/30 pl-4 pr-2 py-1.5 text-sm font-semibold ${className}`}
    >
      <span className="text-left leading-tight">
        🧸 {tr('Music of my childhood', 'Musik meiner Kindheit')}
        {era && <small className="block text-[13px] font-normal opacity-80">{tr(`plays the ${era}s, whatever the date`, `spielt die ${era}er, egal welches Datum`)}</small>}
      </span>
      <ToggleKnob on={on} />
    </button>
  );
};
