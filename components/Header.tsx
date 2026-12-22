import React from 'react';

// The metal logo (Marco, 2026-12-22: "Metal gefällt mir echt gut!"): a clock
// with blade wings and lightning hands over the name in chrome and fire. Its
// source is docs/logo/*.svg; the 8-bit logo before it is in
// _removed_content/pixel-logo. A light glint cut to the logo's own shape
// sweeps over it (.rm-logo-metal in index.css), and the big start logo sits
// above the CrtOverlay, so no scanlines, blur or wash fade it. (The former
// text headline is kept in _removed_content/Header.tsx.)
// On the start page the logo is big; once the journey is under way it
// shrinks to its winged clock, so the memories get the room (Marco, 2026-10-06).
const MetalLogo: React.FC<{ className: string; small?: boolean }> = ({ className, small = false }) => (
  <span className={`rm-logo-metal ${small ? 'rm-logo-metal-small' : ''} ${className}`}>
    {small ? (
      <img src="/retromind-emblem-metal.webp" alt="RetroMind" width={256} height={256} className="block w-full h-auto" />
    ) : (
      <>
        <img src="/retromind-logo-metal.webp" alt="RetroMind" width={1056} height={680} className="block w-full h-auto" />
        <span aria-hidden="true" className="rm-logo-glint" />
      </>
    )}
  </span>
);

export const Header: React.FC<{ compact?: boolean }> = ({ compact = false }) =>
  compact ? (
    <header className="pt-5 pb-1 text-center">
      <MetalLogo small className="mx-auto w-14" />
    </header>
  ) : (
  <header className="pt-8 pb-6 text-center">
    <h1 className="m-0">
      <MetalLogo className="mx-auto w-72 max-w-full sm:w-96 md:w-[28rem]" />
    </h1>
    {/* RetroMind's slogan, as in the intro jingle (Marco, 2026-12-18). */}
    <p className="text-lg italic text-retro-brown mt-3">The power of your past</p>
    <div className="rm-header-rule w-32 h-1 bg-retro-ink mx-auto mt-4" />
  </header>
);
