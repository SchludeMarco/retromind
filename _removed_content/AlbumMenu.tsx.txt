import React, { useEffect, useRef, useState } from 'react';
import { LANG, setLang, tr } from '../../lib/i18n';
import { toggleMuted, useMuted } from '../../lib/mute';
import { setEffectLevel, useEffectLevel, type EffectLevel } from '../../lib/powerMode';
import { EFFECT_LEVELS } from '../PowerModeControl';
import { THEMES, useTheme } from '../../lib/theme';
import { useNotifySettings } from '../../lib/push';
import { installSteps, promptInstall, useInstall } from '../../lib/install';
import { playPop } from '../../lib/uiSounds';
import { DataNotes } from '../DataNotes';
import { timetravelOpened } from '../../lib/timetravelLink';
import { GoogleUser } from '../../types';
import { GoogleAuthStatus } from '../../hooks/useGoogleAuth';

// The menu of the photo album look (step 4 of the new design, canvas "Menü"):
// instead of the long side panel, a calm sheet with clear groups. Everything
// that needs more room (designs, Christmas look, the Spotify account …) is one
// tap away under "Alle Einstellungen" (the old SettingsModal).

export interface AlbumMenuProps {
  name: string;
  googleStatus: GoogleAuthStatus;
  googleUser: GoogleUser | null;
  onGoogleSignIn: () => void;
  fontScale: number;
  onFontScale: (n: number) => void;
  musicPlaying: boolean;
  onOpenMusic: () => void;
  hasNews: boolean;
  onWhatsNew: () => void;
  onHelp: () => void;
  onFeedback: () => void;
  onTimetable?: () => void;
  onLifeLine?: () => void;
  /** RetroMind Timetravel (lib/timetravelLink.ts), over this page. */
  onTimetravel?: () => void;
  onGuestChat?: () => void;
  chatNews?: boolean;
  onAllSettings: () => void;
  onClose: () => void;
}

const Row: React.FC<{ icon: string; label: string; note?: React.ReactNode; onClick?: () => void; dot?: boolean; children?: React.ReactNode }> = ({ icon, label, note, onClick, dot, children }) => {
  const body = (
    <>
      <span className="rm-menu-icon" aria-hidden="true">{icon}</span>
      <span className="rm-menu-label">
        {label}
        {dot && <span className="rm-menu-dot" aria-label={tr('new', 'neu')} />}
      </span>
      {note !== undefined && <span className="rm-menu-note">{note}</span>}
      {children}
      {onClick && <span className="rm-menu-chev" aria-hidden="true">›</span>}
    </>
  );
  return onClick ? (
    <button type="button" className="rm-menu-row" onClick={onClick}>{body}</button>
  ) : (
    <div className="rm-menu-row">{body}</div>
  );
};

const Group: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section>
    <h3 className="rm-menu-group">{title}</h3>
    <div className="rm-menu-card">{children}</div>
  </section>
);

const Seg: React.FC<{ label: string; options: { id: string; label: string; aria?: string }[]; value: string; onChange: (id: string) => void }> = ({ label, options, value, onChange }) => (
  <span className="rm-menu-seg" role="radiogroup" aria-label={label}>
    {options.map((o) => (
      <button key={o.id} type="button" role="radio" aria-checked={value === o.id} aria-label={o.aria} className={value === o.id ? 'is-on' : ''} onClick={() => onChange(o.id)}>
        {o.label}
      </button>
    ))}
  </span>
);

export const AlbumMenu: React.FC<AlbumMenuProps> = (p) => {
  const ref = useRef<HTMLDivElement>(null);
  const muted = useMuted();
  const effects = useEffectLevel();
  const theme = useTheme();
  const notify = useNotifySettings();
  const install = useInstall();
  const [steps, setSteps] = useState<string[] | null>(null);
  const [dataOpen, setDataOpen] = useState(false);
  const closeRef = useRef(p.onClose);
  closeRef.current = p.onClose;

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    const pop = window.setTimeout(playPop, 60);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(pop);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, []);

  const signedIn = p.googleStatus === 'signed_in' && !!p.googleUser;
  const themeName = THEMES.find((t) => t.id === theme)?.name ?? '';
  const pushOk = notify.device !== null && notify.device !== 'unsupported';

  const doInstall = async () => {
    if (install.canPrompt && (await promptInstall())) return;
    setSteps((s) => (s ? null : installSteps(install.platform)));
  };

  return (
    <div className="rm-fixed rm-menu-backdrop" onClick={p.onClose}>
      <div ref={ref} className="rm-menu-sheet" role="dialog" aria-modal="true" aria-label={tr('Menu', 'Menü')} onClick={(e) => e.stopPropagation()}>
        <div className="rm-menu-top">
          <h2 className="rm-menu-title">{tr('Menu', 'Menü')}</h2>
          <button type="button" className="rm-menu-close" onClick={p.onClose} aria-label={tr('Close menu', 'Menü schließen')}>✕</button>
        </div>

        <div className="rm-menu-profile">
          <span className="rm-menu-avatar" aria-hidden="true">{(p.name.trim()[0] || 'R').toUpperCase()}</span>
          <span className="min-w-0 flex-1">
            <span className="block rm-menu-name">{p.name.trim() || tr('Traveller', 'Reisende:r')}</span>
            <span className="block rm-menu-sub">
              {signedIn ? tr('Signed in with Google · backed up', 'Mit Google angemeldet · gesichert') : tr('Only saved on this device', 'Nur auf diesem Gerät gespeichert')}
            </span>
          </span>
          {!signedIn && p.googleStatus !== 'not_configured' && (
            <button type="button" className="rm-menu-small" onClick={p.onGoogleSignIn} disabled={p.googleStatus === 'signing_in'}>
              {p.googleStatus === 'signing_in' ? tr('One moment …', 'Moment …') : tr('Back up', 'Sichern')}
            </button>
          )}
        </div>

        <Group title={tr('Listen and look', 'Hören und Sehen')}>
          <Row icon="♫" label={tr('Music', 'Musik')} note={p.musicPlaying ? tr('playing', 'läuft') : 'Spotify'} onClick={p.onOpenMusic} />
          <Row icon={muted ? '🔇' : '🔊'} label={tr('Sound', 'Ton')}>
            <Seg label={tr('Sound', 'Ton')} value={muted ? 'off' : 'on'} onChange={(v) => (v === 'off') !== muted && toggleMuted()} options={[{ id: 'on', label: tr('On', 'An') }, { id: 'off', label: tr('Off', 'Aus') }]} />
          </Row>
          <Row icon="Aa" label={tr('Text size', 'Schriftgröße')}>
            <Seg
              label={tr('Text size', 'Schriftgröße')}
              value={String(p.fontScale)}
              onChange={(v) => p.onFontScale(Number(v))}
              options={[1, 2, 3].map((n) => ({ id: String(n), label: 'A', aria: tr(['normal', 'large', 'extra large'][n - 1], ['normal', 'groß', 'sehr groß'][n - 1]) }))}
            />
          </Row>
          <Row icon="◐" label={tr('Look', 'Aussehen')} note={themeName} onClick={p.onAllSettings} />
          <Row icon="⚡" label={tr('Effects', 'Effekte')}>
            <Seg label={tr('Effects', 'Effekte')} value={effects} onChange={(v) => setEffectLevel(v as EffectLevel)} options={EFFECT_LEVELS.map(({ id, label }) => ({ id, label: label.replace(/^\S+ (?=\S)/, ''), aria: label }))} />
          </Row>
        </Group>

        <Group title={tr('On the go', 'Unterwegs')}>
          {pushOk && (
            <Row icon="🔔" label={tr('Notifications', 'Benachrichtigungen')}>
              <Seg label={tr('Notifications', 'Benachrichtigungen')} value={notify.prefs.on ? 'on' : 'off'} onChange={(v) => !notify.busy && notify.setMain(v === 'on')} options={[{ id: 'on', label: tr('On', 'An') }, { id: 'off', label: tr('Off', 'Aus') }]} />
            </Row>
          )}
          <Row icon="🌐" label={tr('Language', 'Sprache')}>
            <Seg label={tr('Language', 'Sprache')} value={LANG} onChange={(v) => v !== LANG && setLang(v as typeof LANG)} options={[{ id: 'de', label: 'Deutsch' }, { id: 'en', label: 'English' }]} />
          </Row>
          {!install.installed && <Row icon="⤓" label={tr('Install as an app', 'Als App installieren')} onClick={doInstall} />}
          {steps && (
            <ol className="rm-menu-steps">
              {steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          )}
        </Group>

        {(p.onTimetable || p.onLifeLine || p.onGuestChat || p.onTimetravel) && (
          <Group title={tr('Your journey', 'Deine Reise')}>
            {p.onTimetable && <Row icon="🚂" label={tr('Train timetable', 'Fahrplan der Zugfahrt')} onClick={p.onTimetable} />}
            {p.onLifeLine && <Row icon="📖" label={tr('Life line', 'Lebensleiste')} onClick={p.onLifeLine} />}
            {p.onTimetravel && <Row icon="⚡" label="Back to the Future" dot={!timetravelOpened()} onClick={p.onTimetravel} />}
            {p.onGuestChat && <Row icon="💬" label={tr('Chat corner', 'Plauderecke')} dot={p.chatNews} onClick={p.onGuestChat} />}
          </Group>
        )}

        <Group title={tr('Help', 'Hilfe')}>
          <Row icon="✦" label={tr('What’s new?', 'Was ist neu?')} dot={p.hasNews} onClick={p.onWhatsNew} />
          <Row icon="?" label={tr('Questions about the app', 'Fragen zur App')} onClick={p.onHelp} />
          <Row icon="✉" label={tr('Give feedback', 'Feedback geben')} onClick={p.onFeedback} />
          <Row icon="🔒" label={tr('Your data', 'Deine Daten')} onClick={() => setDataOpen((v) => !v)} />
          {dataOpen && <div className="rm-menu-data"><DataNotes /></div>}
        </Group>

        <button type="button" className="rm-menu-all" onClick={p.onAllSettings}>{tr('All settings', 'Alle Einstellungen')}</button>
      </div>
    </div>
  );
};
