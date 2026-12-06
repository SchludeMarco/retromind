import React from 'react';
import { tr } from '../lib/i18n';

// "Wie RetroMind mit deinen Daten umgeht", folded: on the classic start page
// and in the side panel (the Retro Warm Stube no longer shows it, 2026-12-06).
export const DataNotes: React.FC = () => (
  <>
      <details className="mt-2 text-left text-sm text-retro-brown">
        <summary className="cursor-pointer font-bold uppercase tracking-widest text-xs">
          {tr('How RetroMind handles your data', 'Wie RetroMind mit deinen Daten umgeht')}
        </summary>
        {tr(
        <ul className="list-disc pl-5 mt-3 space-y-1">
          <li>Your profile, answers and diary stay <strong>in this browser only</strong> (localStorage).</li>
          <li>Signing in with Google is <strong>optional</strong>. If you sign in, RetroMind takes your name and age from your account, and your journey is also backed up to your <strong>own private Google Drive</strong> (the “appData” folder, only for RetroMind, visible to no one else) – so you can pick up where you left off on another device. The sign-in then applies to all RetroMind modules (e.g. RetroMind – Gaming too) until you sign out. There is no central RetroMind database; your data stays in your Google account.</li>
          <li>With a Spotify sign-in we only fetch your name and your Premium/Free status (scopes <code>user-read-private</code>, <code>user-read-email</code>) – it isn’t stored anywhere except in this browser, and there’s no separate RetroMind server for it.</li>
          <li>If you upload a photo, it is sent to the Google Gemini API to be described (and to Veo for the optional video feature). Otherwise nothing leaves your device.</li>
          <li>With “Save session” you can export everything as a file, and with “Start over” you can delete everything – including in your Drive if you’re signed in with Google.</li>
        </ul>,
        <ul className="list-disc pl-5 mt-3 space-y-1">
          <li>Profil, Antworten und Tagebuch bleiben <strong>nur in diesem Browser</strong> (localStorage).</li>
          <li>Die Anmeldung mit Google ist <strong>freiwillig</strong>. Meldest du dich an, übernimmt RetroMind Namen und Alter aus deinem Konto, und deine Reise wird zusätzlich in deinem <strong>eigenen, privaten Google-Drive</strong> gesichert (Ordner „appData", nur für RetroMind, für niemand anderen sichtbar) – so kannst du auf einem anderen Gerät weitermachen. Die Anmeldung gilt dann für alle RetroMind-Module (z.&nbsp;B. auch RetroMind – Gaming), bis du dich abmeldest. Es gibt keine zentrale RetroMind-Datenbank; deine Daten bleiben in deinem Google-Konto.</li>
          <li>Mit Spotify-Anmeldung holen wir nur deinen Namen und deinen Premium-/Free-Status ab (Scopes <code>user-read-private</code>, <code>user-read-email</code>) – wird nirgends gespeichert außer in diesem Browser, es gibt keinen eigenen RetroMind-Server dafür.</li>
          <li>Lädst du ein Foto hoch, wird es zur Beschreibung an die Google-Gemini-API gesendet (und für die optionale Video-Funktion an Veo). Sonst verlässt nichts dein Gerät.</li>
          <li>Über „Sitzung sichern" kannst du alles als Datei exportieren, über „Neu beginnen" alles löschen – bei bestehender Google-Anmeldung auch in deinem Drive.</li>
        </ul>
        )}
      </details>
  </>
);

