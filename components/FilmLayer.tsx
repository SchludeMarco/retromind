import React, { useLayoutEffect, useRef } from 'react';

/** Puts a film that is ready (lib/films.ts) on the page; it is played by whoever shows it. */
export const FilmLayer: React.FC<{ film: HTMLVideoElement; className?: string }> = ({ film, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    ref.current?.appendChild(film);
    return () => {
      film.pause();
      film.remove();
    };
  }, [film]);
  return <div ref={ref} className={`rm-film-layer ${className}`} aria-hidden="true" />;
};
