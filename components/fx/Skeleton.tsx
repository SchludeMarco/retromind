import React, { useEffect, useRef, useState } from 'react';

const WIDTHS = ['92%', '100%', '78%', '96%', '64%'];

/** Grey lines where text is about to appear. `label` is what a screen reader hears. */
export const Skeleton: React.FC<{ lines?: number; label: string; leaving?: boolean }> = ({ lines = 4, label, leaving }) => (
  <div className={`rm-skel ${leaving ? 'is-leaving' : ''}`} role={leaving ? undefined : 'status'} aria-label={leaving ? undefined : label} aria-hidden={leaving || undefined}>
    {Array.from({ length: lines }, (_, i) => (
      <span key={i} className="rm-skel-line" style={{ width: WIDTHS[i % WIDTHS.length] }} />
    ))}
  </div>
);

/** Hands over from the grey lines to the real thing: they fade while it rises into their place. */
export const Handoff: React.FC<{ loading: boolean; lines?: number; label: string; children: React.ReactNode }> = ({ loading, lines, label, children }) => {
  const was = useRef(loading);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const over = was.current && !loading;
    was.current = loading;
    if (!over) return;
    setLeaving(true);
    const t = window.setTimeout(() => setLeaving(false), 360);
    return () => window.clearTimeout(t);
  }, [loading]);
  if (loading) return <Skeleton lines={lines} label={label} />;
  return (
    <div className="rm-handoff">
      {leaving && <Skeleton lines={lines} label={label} leaving />}
      <div className={leaving ? 'rm-handoff-in' : undefined}>{children}</div>
    </div>
  );
};
