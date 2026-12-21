import React from 'react';

/**
 * A photorealistic 80s coupe at night, seen at an angle from behind, with
 * the plate "RTRMIND" and a "TURBO" sticker on the rear window, standing to
 * the right of the welcome screen's clock, zoomed in on the rear (Marco, 2026-12-21; picture made
 * with ChatGPT). The photo fades into the night through a CSS mask, and a
 * soft red glow over the tail lights pulses like the old drawing did.
 */
export const RetroCar = React.memo(({ className = '' }: { className?: string }) => (
  <div className={`rm-retro-car ${className}`} aria-hidden="true">
    <img src="/splash/retro-car.webp" alt="" width={880} height={645} decoding="async" draggable={false} />
    <span className="rm-retro-car-lampglow" />
  </div>
));
RetroCar.displayName = 'RetroCar';
