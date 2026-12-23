import React from 'react';

export type ProgressState = 'idle' | 'busy' | 'done';

/** How long the full bar stays before the button makes way. */
export const DONE_MS = 450;

/** A button that turns into its own progress bar while its work is running. */
export const ProgressButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { state: ProgressState; busyLabel: string; doneLabel?: string }
> = ({ state, busyLabel, doneLabel = '✓', className = '', disabled, children, ...rest }) => (
  <button {...rest} disabled={disabled || state !== 'idle'} aria-busy={state === 'busy'} className={`rm-progress ${state === 'busy' ? 'is-busy' : state === 'done' ? 'is-busy is-done' : ''} ${className}`}>
    <span className="rm-progress-bar" aria-hidden="true" />
    <span className="rm-progress-label">{state === 'busy' ? busyLabel : state === 'done' ? doneLabel : children}</span>
  </button>
);
