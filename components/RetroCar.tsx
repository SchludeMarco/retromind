import React from 'react';

/**
 * An original boxy 80s coupe seen at an angle from behind, parked in the
 * night to the right of the welcome screen's clock, tail lights glowing,
 * with the plate "RTRMIND" and a "TURBO" sticker on the rear window (Marco,
 * 2026-12-21). Pure SVG + CSS (no filters that blur every frame), so slow
 * phones stay smooth.
 */
export const RetroCar = React.memo(({ className = '' }: { className?: string }) => (
  <svg className={`rm-retro-car ${className}`} viewBox="0 0 300 180" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="rmCarFlank" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5a1e1a" />
        <stop offset="0.55" stopColor="#3a1210" />
        <stop offset="1" stopColor="#1a0807" />
      </linearGradient>
      <linearGradient id="rmCarRear" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6b2420" />
        <stop offset="1" stopColor="#2a0c0a" />
      </linearGradient>
      <linearGradient id="rmCarGlass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2b3448" />
        <stop offset="0.5" stopColor="#141a26" />
        <stop offset="1" stopColor="#0a0d14" />
      </linearGradient>
      <linearGradient id="rmCarLamp" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff6a4a" />
        <stop offset="0.5" stopColor="#e0241a" />
        <stop offset="1" stopColor="#8a0c08" />
      </linearGradient>
      <radialGradient id="rmCarGlow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ff3b24" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ff3b24" stopOpacity="0" />
      </radialGradient>
    </defs>

    <g transform="translate(300 0) scale(-1 1)">
    {/* ground glow and shadow */}
    <ellipse className="rm-retro-car-groundglow" cx="215" cy="160" rx="95" ry="16" fill="url(#rmCarGlow)" />
    <path d="M30 122 L150 146 L285 146 L290 152 L150 156 L25 128 Z" fill="#000" opacity="0.55" />

    {/* far rear wheel under the rear face */}
    <ellipse cx="268" cy="143" rx="9" ry="10" fill="#0b0b0b" />
    {/* wheels on the flank */}
    <ellipse cx="62" cy="118" rx="10" ry="13" fill="#0b0b0b" />
    <ellipse cx="64" cy="118" rx="5.5" ry="7.5" fill="#3b3b3f" />
    <ellipse cx="124" cy="133" rx="14" ry="18" fill="#0b0b0b" />
    <ellipse cx="127" cy="133" rx="8" ry="11" fill="#45454a" />
    <ellipse cx="127" cy="133" rx="3" ry="4" fill="#1a1a1c" />

    {/* flank (driver's side receding into the night) */}
    <path
      d="M40 80 L150 94 L150 140 L139 138 A15 19 0 0 0 110 133 L76 125 A11 14 0 0 0 52 116 L44 114 Z"
      fill="url(#rmCarFlank)"
    />
    {/* side crease and trim */}
    <path d="M42 96 L150 112" stroke="#8a3a30" strokeWidth="1" opacity="0.7" />
    <path d="M44 106 L150 124" stroke="#111" strokeWidth="2.2" />
    {/* greenhouse: side window and roof */}
    <path d="M70 80 L96 64 L176 69 L156 93 Z" fill="url(#rmCarGlass)" />
    <path d="M112 66 L120 86" stroke="#2a0c0a" strokeWidth="5" />
    <path d="M96 64 L178 68 L182 66 L100 61 Z" fill="#6b2420" />

    {/* rear face */}
    <path d="M150 94 L282 95 L284 140 L150 140 Z" fill="url(#rmCarRear)" />
    {/* rear window */}
    <path d="M160 94 L178 68 L252 69 L272 95 Z" fill="url(#rmCarGlass)" />
    <path d="M182 73 L246 73" stroke="#4a5a78" strokeWidth="0.8" opacity="0.6" />
    {/* trunk lid line */}
    <path d="M152 99 L281 100" stroke="#2a0c0a" strokeWidth="1.2" />

    {/* tail light band: two wide lamps with a dark centre panel */}
    <g className="rm-retro-car-lamps">
      <rect x="153" y="103" width="50" height="11" rx="1.5" fill="url(#rmCarLamp)" />
      <rect x="233" y="103" width="49" height="11" rx="1.5" fill="url(#rmCarLamp)" />
      <path d="M155 108.5 H201 M235 108.5 H280" stroke="#ffb199" strokeWidth="0.7" opacity="0.6" />
    </g>
    <rect x="203" y="103" width="30" height="11" fill="#1a0a08" />
    <rect x="207" y="106.5" width="22" height="4" fill="#3a1714" />

    {/* plate (its text sits outside the mirrored group so it reads right) */}
    <rect x="190" y="116" width="56" height="17" rx="2" fill="#efe9d8" stroke="#1d1d1d" strokeWidth="0.9" />

    {/* bumper */}
    <path d="M146 136 L286 136 L288 146 L146 146 Z" fill="#1c1c1f" />
    <path d="M147 137.5 L286 137.5" stroke="#9aa0a8" strokeWidth="0.9" opacity="0.7" />
    {/* exhaust */}
    <ellipse cx="164" cy="147" rx="4" ry="2" fill="#555" />
    <ellipse cx="164" cy="147" rx="2.4" ry="1.1" fill="#111" />
    <g className="rm-retro-car-smoke" fill="#cfc6b8">
      <circle cx="162" cy="152" r="5" />
      <circle cx="154" cy="155" r="7" />
    </g>

    {/* lamp glow spill */}
    <ellipse className="rm-retro-car-lampglow" cx="178" cy="109" rx="38" ry="13" fill="url(#rmCarGlow)" />
    <ellipse className="rm-retro-car-lampglow" cx="257" cy="109" rx="38" ry="13" fill="url(#rmCarGlow)" />
    </g>

    {/* rear-window sticker in white vinyl, 80s style */}
    <text
      x="84"
      y="80"
      textAnchor="middle"
      fontFamily="'Arial Black', Impact, sans-serif"
      fontWeight="900"
      fontStyle="italic"
      fontSize="10"
      letterSpacing="2.5"
      fill="#f4f1ea"
      opacity="0.92"
    >
      TURBO
    </text>
    <path d="M58 83.5 H110" stroke="#f4f1ea" strokeWidth="1" opacity="0.8" />
    <path d="M62 86 H106" stroke="#e0241a" strokeWidth="1" opacity="0.85" />

    <text
      x="82"
      y="128.6"
      textAnchor="middle"
      fontFamily="'Courier New', ui-monospace, monospace"
      fontWeight="700"
      fontSize="11.5"
      letterSpacing="0.6"
      fill="#1b2a5a"
    >
      RTRMIND
    </text>
  </svg>
));
RetroCar.displayName = 'RetroCar';
