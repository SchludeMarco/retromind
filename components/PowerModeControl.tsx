import React from 'react';
import { setEffectLevel, useEffectLevel, type EffectLevel } from '../lib/powerMode';
import { tr } from '../lib/i18n';

export const EFFECT_LEVELS: { id: EffectLevel; label: string; text: string }[] = [
  { id: 'eco', label: tr('🍃 Eco', '🍃 Sparen'), text: tr('Runs smoothest and saves battery: decoration stands still, no wind in the room, a smaller fire.', 'Läuft am flüssigsten und schont den Akku: Deko steht still, kein Wind im Zimmer, kleineres Feuer.') },
  { id: 'normal', label: tr('Normal', 'Normal'), text: tr('Effects in moderation.', 'Effekte mit Maß.') },
  { id: 'power', label: tr('⚡ Full', '⚡ Voll'), text: tr('All effects in full, and music videos on the TV under the ceiling. Needs a strong phone, more battery and more data.', 'Alle Effekte in voller Pracht, dazu Musikvideos im Fernseher unter der Decke. Braucht ein starkes Handy, mehr Akku und mehr Datenvolumen.') },
];

// The three steps of the effects (lib/powerMode.ts), under the screen color.
export const PowerModeControl: React.FC = () => {
  const level = useEffectLevel();
  return (
    <div className="mt-5">
      <span className="block text-xs uppercase font-bold text-retro-brown mb-2">{tr('Effects', 'Effekte')}</span>
      <div role="radiogroup" aria-label={tr('Effects', 'Effekte')} className="flex flex-wrap gap-2">
        {EFFECT_LEVELS.map((l) => (
          <button
            key={l.id}
            type="button"
            role="radio"
            aria-checked={level === l.id}
            onClick={() => setEffectLevel(l.id)}
            className={`retro-button px-4 py-2 border-2 border-retro-ink font-bold text-sm ${level === l.id ? 'bg-retro-ink text-white' : 'bg-white'}`}
          >
            {l.label}
          </button>
        ))}
      </div>
      <p className="text-sm mt-2">{EFFECT_LEVELS.find((l) => l.id === level)!.text}</p>
    </div>
  );
};
