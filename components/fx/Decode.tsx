import React, { useEffect, useState } from 'react';

const SIGNS = 'ABCDEFGHKLMNPRSTUVWXYZ0123456789#%&/*+<>';

/** Text that is deciphered letter by letter, as on an old terminal. */
export const Decode: React.FC<{ text: string; ms?: number; delay?: number }> = ({ text, ms = 800, delay = 0 }) => {
  const [shown, setShown] = useState(() => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? text : ''));
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setShown(text);
    const letters = [...text];
    const t0 = performance.now() + delay;
    const step = () => {
      const k = Math.min(1, Math.max(0, (performance.now() - t0) / ms));
      const clear = Math.floor(k * letters.length);
      setShown(letters.map((c, i) => (i < clear || !/[\p{L}\p{N}]/u.test(c) ? c : SIGNS[Math.floor(Math.random() * SIGNS.length)])).join(''));
      if (k >= 1) window.clearInterval(id);
    };
    const id = window.setInterval(step, 45);
    step();
    return () => window.clearInterval(id);
  }, [text, ms, delay]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown}</span>
    </>
  );
};
