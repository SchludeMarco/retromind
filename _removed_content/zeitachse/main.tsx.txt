// Catches Android's install prompt before anything else loads (lib/install.ts).
import '../lib/install';
import { bootSync } from '../lib/sync';

// The Zeitachse belongs to the Zeitreise: its time capsules and guesses travel
// with the Zeitreise data (Google Drive copy), so it boots the same way.
bootSync('zeitreise').finally(() => import('./start'));
