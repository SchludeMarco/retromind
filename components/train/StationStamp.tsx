import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../../lib/i18n';
import { playStamp } from '../../lib/uiSounds';
import { tapFeel } from '../../lib/roomSounds';

// A station is told: a round rubber stamp "Erzählt" drops onto the card with a
// thump and a few small sparks fly off it (Marco, 2026-12-07: "eine spezielle
// Animation … kleine Funken … ein leichter Touch, den man auch sieht und
// merkt"). It waits until the card is actually in view, so the moment isn't
// missed while the window picture is still showing.

const SPARKS = 18;
const LAND_MS = 320;

export const StationStamp: React.FC<{ station: string; inline?: boolean }> = ({ station, inline }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const sparks = useMemo(
    () =>
      Array.from({ length: SPARKS }, (_, i) => {
        const a = (i / SPARKS) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const d = 52 + Math.random() * 38;
        return {
          x: Math.round(Math.cos(a) * d),
          y: Math.round(Math.sin(a) * d),
          size: 4 + Math.round(Math.random() * 5),
          star: i % 3 === 0,
          gold: i % 2 === 0,
          delay: Math.round(Math.random() * 90),
        };
      }),
    [],
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer = 0;
    const go = () => {
      setOn(true);
      playStamp(LAND_MS / 1000);
      timer = window.setTimeout(() => tapFeel(28), LAND_MS);
    };
    if (typeof IntersectionObserver === 'undefined') {
      go();
      return () => window.clearTimeout(timer);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          go();
        }
      },
      { threshold: 0.9 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div ref={ref} className={`rmt-stamp-wrap ${inline ? 'is-inline' : ''} ${on ? 'is-on' : ''}`} aria-hidden="true">
      <div className="rmt-stamp">
        <span className="rmt-stamp-check">✓</span>
        <b>{tr('Told', 'Erzählt')}</b>
        <small>{station}</small>
      </div>
      <div className="rmt-sparks">
        {sparks.map((s, i) => (
          <i
            key={i}
            className={`${s.star ? 'is-star' : ''} ${s.gold ? 'is-gold' : ''}`}
            style={{ '--x': `${s.x}px`, '--y': `${s.y}px`, '--s': `${s.size}px`, '--d': `${LAND_MS + s.delay}ms` } as React.CSSProperties}
          />
        ))}
      </div>
    </div>
  );
};
