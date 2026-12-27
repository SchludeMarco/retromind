import React, { Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../lib/i18n';
import { lazyLoad } from '../lib/lazyLoad';
import { challengeAt, challengesOfDay, nextToday, onOpenChallenge, openChallenge, starsToday, useChallenges, type ChallengeId } from '../lib/challenges';
import './challenge.css';

const ChallengePlay = lazyLoad(() => import('./ChallengePlay').then((m) => m.ChallengePlay));

export const Stars: React.FC<{ n: number }> = ({ n }) => (
  <span className="rm-ch-stars" role="img" aria-label={tr(`${n} of 3 stars`, `${n} von 3 Sternen`)}>
    {[1, 2, 3].map((i) => <i key={i} className={i <= n ? 'is-on' : ''} aria-hidden="true">★</i>)}
  </span>
);

/** The challenge at home here (lib/challenges.ts), as one glowing row on top of an area.
 *  Without a place of its own: the next open one of today. */
export const ChallengeSpot: React.FC<{ at?: string }> = ({ at }) => {
  const { best } = useChallenges();
  const c = at ? challengeAt(at) : nextToday();
  if (!c) return null;
  const today = challengesOfDay().some((t) => t.id === c.id);
  const got = starsToday(c.id);
  const mine = best[c.id];
  return (
    <button type="button" className="rm-ch-spot" style={{ ['--cc' as string]: c.color }} onClick={() => openChallenge(c.id)}>
      <span className="rm-ch-disc" aria-hidden="true">{c.icon}</span>
      <span className="rm-ch-spot-text">
        <small>{today ? (got === undefined ? tr('Today’s challenge', 'Challenge des Tages') : tr('Played today', 'Heute gespielt')) : 'Challenge'}</small>
        <strong>{c.title}</strong>
        {mine !== undefined && <small>{tr('Your best:', 'Dein Rekord:')} {c.show(mine)}</small>}
      </span>
      {today && got !== undefined ? <Stars n={got} /> : <span className="rm-ch-spot-go">{tr('Play', 'Los')}</span>}
    </button>
  );
};

const STEP = 'rmChallenge';
const hasStep = () => !!window.history.state?.[STEP];

/** Once in App.tsx: plays the challenge that was asked for, over everything else. The phone's
 *  back button closes it and leaves an open area of the Stube as it is. */
export const ChallengeHost: React.FC = () => {
  const [id, setId] = useState<ChallengeId | null>(null);
  useEffect(() => {
    const off = onOpenChallenge((next) => {
      try {
        if (!hasStep()) window.history.pushState({ ...(window.history.state || {}), [STEP]: true }, '');
      } catch {
        /* no history: the button still closes it */
      }
      setId(next);
    });
    const onPop = () => !hasStep() && setId(null);
    window.addEventListener('popstate', onPop);
    return () => {
      off();
      window.removeEventListener('popstate', onPop);
    };
  }, []);
  const close = () => (hasStep() ? window.history.back() : setId(null));
  if (!id) return null;
  return createPortal(
    <Suspense fallback={null}>
      <ChallengePlay key={id} id={id} onClose={close} />
    </Suspense>,
    document.body
  );
};
