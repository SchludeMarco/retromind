import React, { useEffect, useState } from 'react';
import { tr } from '../lib/i18n';
import { EASED_EVENT, type Eased } from '../lib/powerMode';

// Says that the effects went one step down because the phone could not keep up
// (lib/powerMode.ts), and where to get them back. Mounted once in start.tsx.
export const SmoothNote: React.FC = () => {
  const [eased, setEased] = useState<Eased | null>(null);
  useEffect(() => {
    const on = (e: Event) => setEased((e as CustomEvent<Eased>).detail);
    window.addEventListener(EASED_EVENT, on);
    return () => window.removeEventListener(EASED_EVENT, on);
  }, []);
  useEffect(() => {
    if (!eased) return;
    const t = window.setTimeout(() => setEased(null), 9000);
    return () => window.clearTimeout(t);
  }, [eased]);
  if (!eased) return null;
  return (
    <button type="button" className="rm-smooth-note" onClick={() => setEased(null)}>
      <strong>{tr('It was jerky, so I eased off', 'Es hat geruckelt, ich nehme Gas weg')}</strong>
      <span>
        {eased.to === 'normal'
          ? tr('Effects are now on “Normal”; the music videos under the ceiling pause. Change it in Settings.', 'Die Effekte stehen jetzt auf „Normal“, die Musikvideos unter der Decke pausieren. Ändern kannst du es in den Einstellungen.')
          : tr('Effects are now on “Eco”. Change it in Settings.', 'Die Effekte stehen jetzt auf „Sparen“. Ändern kannst du es in den Einstellungen.')}
      </span>
    </button>
  );
};
