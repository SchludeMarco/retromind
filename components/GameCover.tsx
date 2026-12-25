import React, { useState } from 'react';
import { useCoverLookup } from '../gaming/lib/covers';
import { GENRE, isFree } from '../lib/gameYouth';
import type { Genre } from '../lib/youthGames';

/** A game's box: the cover from Wikipedia (gaming/lib/covers.ts), until then or without one a neon box of our own. */
export const GameCover: React.FC<{ wiki: string; title: string; genre?: Genre }> = ({ wiki, title, genre }) => {
  const src = useCoverLookup(isFree(wiki) ? '' : wiki);
  const [ready, setReady] = useState(false);
  const look = genre ? GENRE[genre] : { icon: '🎮', color: '#8fd0ff' };
  return (
    <span className="rm-gy-cover" style={{ ['--gy' as string]: look.color }} aria-hidden="true">
      <span className="rm-gy-blank">
        <i>{look.icon}</i>
        <b>{title}</b>
      </span>
      {src && <img src={src} alt="" decoding="async" className={ready ? 'is-ready' : ''} onLoad={() => setReady(true)} onError={() => setReady(false)} />}
    </span>
  );
};
