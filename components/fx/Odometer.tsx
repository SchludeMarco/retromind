import React from 'react';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** A whole number whose digits roll like on an old mileage counter. */
export const Odometer: React.FC<{ value: number }> = ({ value }) => {
  const digits = [...String(Math.abs(Math.round(value)))];
  return (
    <>
      <span className="sr-only">{value}</span>
      <span className="rm-odo" aria-hidden="true">
        {digits.map((d, i) => (
          // Counted from the right, so the ones stay the ones.
          <span key={digits.length - i} className="rm-odo-digit">
            <span className="rm-odo-strip" style={{ transform: `translateY(${-10 * Number(d)}%)` }}>
              {DIGITS.map((n) => <span key={n}>{n}</span>)}
            </span>
          </span>
        ))}
      </span>
    </>
  );
};
