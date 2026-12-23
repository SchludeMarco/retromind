import React, { useEffect, useRef } from 'react';
import { reducedMotion } from '../../lib/magicFx';

/** The sliding knob of an on/off switch: squashed on its way, it springs back into shape. */
export const ToggleKnob: React.FC<{ on: boolean; onColor?: string; offColor?: string }> = ({ on, onColor = '#bf4b28', offColor = '#8a7a6a' }) => {
  const knob = useRef<HTMLSpanElement>(null);
  const before = useRef(on);
  useEffect(() => {
    if (before.current === on) return;
    before.current = on;
    if (reducedMotion()) return;
    knob.current?.animate?.([{ scale: '1 1' }, { scale: '1.45 0.7', offset: 0.35 }, { scale: '0.85 1.12', offset: 0.7 }, { scale: '1 1' }], { duration: 380, easing: 'ease-out' });
  }, [on]);
  return (
    <span aria-hidden="true" className={`rm-toggle ${on ? 'is-on' : ''}`} style={{ backgroundColor: on ? onColor : offColor }}>
      <span ref={knob} className="rm-toggle-knob" />
    </span>
  );
};
