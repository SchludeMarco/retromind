import React from 'react';
import { STUBE_COLORS, setStubeColor, useStubeColor, type StubeColorId } from '../lib/stubeStyle';
import { tr } from '../lib/i18n';
import { playTap } from '../lib/uiSounds';

// The colour of the Stube (lib/stubeStyle.ts), in the settings.
export const StubeColorControl: React.FC = () => {
  const picked = useStubeColor();
  const options: { id: StubeColorId | null; color: string; name: string }[] = [
    { id: null, color: 'conic-gradient(#64b4ea, #86bd48, #f0c02e, #dd742a, #f192ab, #a386e2, #64b4ea)', name: tr('Like the time', 'Wie die Zeit') },
    ...STUBE_COLORS,
  ];
  return (
    <div className="mt-5">
      <span className="block text-xs uppercase font-bold text-retro-brown mb-2">{tr('Color of the living room', 'Farbe der Stube')}</span>
      <div role="radiogroup" aria-label={tr('Color of the living room', 'Farbe der Stube')} className="grid grid-cols-3 gap-2">
        {options.map((o) => (
          <button
            key={o.id ?? 'auto'}
            type="button"
            role="radio"
            aria-checked={picked === o.id}
            onClick={() => { playTap(); setStubeColor(o.id); }}
            className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 px-1 py-2.5 text-[13px] font-bold ${picked === o.id ? 'border-retro-ink bg-white' : 'border-transparent'}`}
          >
            <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full border border-black/20 text-lg text-white" style={{ background: o.color, textShadow: '0 1px 3px #000' }}>
              {picked === o.id ? '✓' : ''}
            </span>
            {o.name}
          </button>
        ))}
      </div>
      <p className="text-[13px] text-retro-tan mt-2">
        {tr('Holds until your next time jump. Another time brings its own color and decoration.', 'Gilt bis zu deinem nächsten Zeitsprung. Eine andere Zeit bringt ihre eigene Farbe und Dekoration mit.')}
      </p>
    </div>
  );
};
