import React, { useEffect, useState } from 'react';
import { activeQuests, duelGame, effectOn, freshLog, PRIZES, streakReward, today } from '../lib/quests';
import { ADVENT_PRIZES } from '../lib/advent';
import { Entry, fetchDayBoard, fetchWeekBoard, formatScore } from '../lib/highscores';
import { CHALLENGE_REWARD, dailyChallenge, todaysLog } from '../lib/challenge';
import { MINI_GAMES, MiniGameId } from './MiniGames';
import { EGGS } from '../lib/eggs';
import { ArcadeState } from '../lib/useArcadeState';
import { tr } from '../../lib/i18n';

// The quest board (today's three quests plus the weekly one), the easter egg
// hunt and the prize counter where the tokens buy extra designs and hub tunes.
export const QuestBoard: React.FC<{
  state: ArcadeState;
  signedIn: boolean;
  onBuy: (id: string) => void;
  onUse: (id: string) => void;
  onOpenSettings: () => void;
  onPlay: (id: MiniGameId) => void;
}> = ({ state, signedIn, onBuy, onUse, onOpenSettings, onPlay }) => {
  const quests = activeQuests(freshLog(state.quests));
  const found = EGGS.filter((e) => state.eggs.includes(e.id)).length;
  const duel = duelGame();
  const duelInfo = MINI_GAMES.find((m) => m.id === duel);
  const [week, setWeek] = useState<Entry[] | null>(null);
  const challenge = dailyChallenge();
  const challengeLog = todaysLog(state.challenge);
  const [day, setDay] = useState<Entry[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetchWeekBoard(duel).then((w) => alive && setWeek(w));
    fetchDayBoard(challenge.game).then((d) => alive && setDay(d));
    return () => {
      alive = false;
    };
  }, [duel, challenge.game]);
  const streak = state.streak?.last === today() ? state.streak.count : 0;
  const days = new Date().getDay();
  const daysLeft = days === 0 ? 1 : 8 - days;
  return (
    <div className="quest-board">
      {/* Without Google the balance lives only in this browser (Marco, 2026-10-08). */}
      <div className={`panel token-save${signedIn ? ' safe' : ''}`} role="note">
        {signedIn ? (
          <span>
            {tr(
              <>
                🪙 You have <strong className="pixel-font tokens">{state.tokens}</strong> Coins. They’re backed up in your Google Drive
                and come with you to every device.
              </>,
              <>
                🪙 Du hast <strong className="pixel-font tokens">{state.tokens}</strong> Coins. Sie sind in deinem Google
                Drive gesichert und kommen auf jedes Gerät mit.
              </>
            )}
          </span>
        ) : (
          <>
            <span>
              {tr(
                <>
                  🪙 You have <strong className="pixel-font tokens">{state.tokens}</strong> Coins.{' '}
                  <strong>Heads up: without a Google sign-in they’re only saved on this device.</strong> If you clear your
                  browser data or switch devices, they’re gone.
                </>,
                <>
                  🪙 Du hast <strong className="pixel-font tokens">{state.tokens}</strong> Coins.{' '}
                  <strong>Achtung: Ohne Google-Anmeldung sind sie nur auf diesem Gerät gespeichert.</strong> Löschst du die
                  Browserdaten oder wechselst das Gerät, sind sie weg.
                </>
              )}
            </span>
            <button className="px-btn" onClick={onOpenSettings} data-nav>
              {tr('SAVE WITH GOOGLE', 'MIT GOOGLE SICHERN')}
            </button>
          </>
        )}
      </div>

      {/* Coming back pays (tester feedback, 2026-10-18): the daily streak and the weekly duel. */}
      <section className="panel quest-panel">
        <h3 className="pixel-font">
          🔥 {tr('STREAK', 'SERIE')} {streak}
        </h3>
        <p className="dim">
          {tr(
            `Every day in a row in the arcade pays Coins: tomorrow it’s +${streakReward(streak + 1)}. Every 7th day there’s 25 extra, and one missed day per week is forgiven. Your best: ${state.streak?.best ?? streak} days.`,
            `Jeder Tag in Folge in der Spielhalle bringt Coins: morgen gibt es +${streakReward(streak + 1)}. Jeder 7. Tag bringt 25 extra, und ein verpasster Tag pro Woche wird verziehen. Dein Rekord: ${state.streak?.best ?? streak} Tage.`
          )}
        </p>
      </section>

      {/* The daily challenge (Marco, 2026-10-21): short, the same for everyone, its own table for the day. */}
      <section className="panel quest-panel">
        <h3 className="pixel-font">⚡ {tr('BLITZ CHALLENGE', 'BLITZ-CHALLENGE')}</h3>
        <p>{challenge.text}</p>
        <p className="dim">
          {challengeLog.won
            ? tr(`Made it today, +${CHALLENGE_REWARD} Coins. Tomorrow there’s a new one.`, `Heute geschafft, +${CHALLENGE_REWARD} Coins. Morgen kommt eine neue.`)
            : tr(
                `${challenge.length[0].toUpperCase()}${challenge.length.slice(1)}. Make it today for +${CHALLENGE_REWARD} Coins. Everyone gets the same challenge, and the best scores of the day stand here until midnight. Want a reminder? Set it with the bell next to the daily challenge under Play.`,
                `${challenge.length[0].toUpperCase()}${challenge.length.slice(1)} Heute schaffen bringt +${CHALLENGE_REWARD} Coins. Alle bekommen dieselbe Challenge, und die besten Punkte des Tages stehen hier bis Mitternacht. Erinnert werden? Das stellst du mit der Glocke neben der Tages-Challenge unter Zocken ein.`
              )}
          {challengeLog.wins > 0 && tr(` Challenges made so far: ${challengeLog.wins}.`, ` Bisher geschafft: ${challengeLog.wins}.`)}
        </p>
        {day && day.length > 0 ? (
          <ol className="hs-table pixel-font">
            {day.slice(0, 5).map((e, i) => (
              <li key={`${e.name}-${e.score}-${i}`} className={e.me ? 'me' : undefined}>
                <span>{i + 1}.</span>
                <span>{e.name}</span>
                <span>{formatScore(challenge.game, e.score)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="dim">{tr('Nobody on today’s table yet. Go first!', 'Heute steht noch keiner auf der Liste. Leg vor!')}</p>
        )}
        <div className="settings-row" style={{ marginTop: 10 }}>
          <button className="px-btn" onClick={() => onPlay(challenge.game)} data-nav>
            {MINI_GAMES.find((m) => m.id === challenge.game)?.icon} {tr('PLAY', 'SPIELEN')}
          </button>
        </div>
      </section>

      {duelInfo && (
        <section className="panel quest-panel">
          <h3 className="pixel-font">{tr('WEEKLY DUEL', 'WOCHEN-DUELL')}</h3>
          <p className="dim">
            {tr(
              `This week everyone plays ${duelInfo.title}. The best scores of the week stand here until Sunday night (${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left), then a new game starts.`,
              `Diese Woche spielen alle ${duelInfo.title}. Die besten Punkte der Woche stehen hier bis Sonntagnacht (noch ${daysLeft} ${daysLeft === 1 ? 'Tag' : 'Tage'}), dann kommt ein neues Spiel.`
            )}
          </p>
          {week && week.length > 0 ? (
            <ol className="hs-table pixel-font">
              {week.slice(0, 5).map((e, i) => (
                <li key={`${e.name}-${e.score}-${i}`}>
                  <span>{i + 1}.</span>
                  <span>{e.name}</span>
                  <span>{e.score.toLocaleString('en-US')}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="dim">{tr('No scores yet this week. Go first!', 'Diese Woche noch keine Punkte. Leg vor!')}</p>
          )}
          <div className="settings-row" style={{ marginTop: 10 }}>
            <button className="px-btn" onClick={() => onPlay(duel)} data-nav>
              {duelInfo.icon} {tr('PLAY', 'SPIELEN')}
            </button>
          </div>
        </section>
      )}

      <section className="panel quest-panel">
        <h3 className="pixel-font">QUESTS</h3>
        <p className="dim">{tr('Three new ones every day, plus a big one each week. Every quest earns you Coins.', 'Jeden Tag drei neue, dazu eine große pro Woche. Jede bringt Coins.')}</p>
        <ul className="quest-list">
          {quests.map((q) => {
            const done = q.claimed || q.progress >= q.goal;
            return (
              <li key={q.key} className={`quest${done ? ' done' : ''}`}>
                <span className="quest-tag pixel-font">{q.weekly ? tr('WEEK', 'WOCHE') : tr('TODAY', 'HEUTE')}</span>
                <span className="quest-text">
                  {done ? tr('DONE: ', 'GESCHAFFT: ') : ''}
                  {q.text}
                </span>
                <span className="quest-meter" aria-label={tr(`${q.progress} of ${q.goal}`, `${q.progress} von ${q.goal}`)}>
                  <span style={{ width: `${(100 * q.progress) / q.goal}%` }} />
                </span>
                <span className="quest-reward pixel-font">
                  {q.progress}/{q.goal} · +{q.reward} COINS
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel quest-panel">
        <h3 className="pixel-font">
          EASTER EGGS {found}/{EGGS.length}
        </h3>
        <p className="dim">{tr('There’s stuff hidden all over the arcade. Every egg you find pays out Coins once.', 'Überall in der Halle ist was versteckt. Jedes gefundene Ei bringt einmal Coins.')}</p>
        <ul className="egg-list">
          {EGGS.map((e) => {
            const got = state.eggs.includes(e.id);
            return (
              <li key={e.id} className={`egg${got ? ' found' : ''}`}>
                <span className="egg-icon" aria-hidden="true">
                  {got ? '🥚' : '❔'}
                </span>
                <span className="egg-body">
                  <span className="pixel-font egg-title">{got ? e.title.toUpperCase() : '???'}</span>
                  <span className="egg-text">{got ? e.text : tr(`Hint: ${e.hint}`, `Tipp: ${e.hint}`)}</span>
                </span>
                <span className="pixel-font egg-reward">{got ? tr('FOUND', 'GEFUNDEN') : `+${e.reward}`}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel quest-panel prize-counter">
        <h3 className="pixel-font">{tr('PRIZE COUNTER', 'PREIS-TRESEN')}</h3>
        <p className="dim">
          {tr(
            <>
              You have <strong className="pixel-font tokens">{state.tokens}</strong> Coins. Cash them in here, just like at the
              old ticket counter.
            </>,
            <>
              Du hast <strong className="pixel-font tokens">{state.tokens}</strong> Coins. Lös sie hier ein, wie früher an
              der Ticket-Theke.
            </>
          )}
        </p>
        {/* Stays at the top while scrolling down the counter, and shows the
            coins left right after every purchase (Marco, 2026-11-28). */}
        <div className="prize-wallet" role="status" aria-live="polite">
          <span className="pixel-font prize-wallet-coins">
            🪙{' '}
            <strong key={state.tokens} className="tokens prize-wallet-num">
              {state.tokens}
            </strong>{' '}
            {tr('COINS LEFT', 'COINS ÜBRIG')}
          </span>
          <span className="pixel-font prize-count">
            {tr(`COLLECTED: ${PRIZES.filter((p) => state.owned.includes(p.id)).length} / ${PRIZES.length}`, `GESAMMELT: ${PRIZES.filter((p) => state.owned.includes(p.id)).length} / ${PRIZES.length}`)}
          </span>
        </div>
        <div className="prize-list">
          {/* Cheapest first, the VIP crown last (Marco, 2026-11-27: more to spend coins on). */}
          {[...PRIZES].sort((a, b) => a.price - b.price).map((p) => {
            const owned = state.owned.includes(p.id);
            const inUse = p.kind === 'palette' ? state.palette === p.id : p.kind === 'track' ? state.track === p.id : effectOn(p.id, state);
            return (
              <div key={p.id} className={`prize${owned ? ' owned' : ''}`}>
                <span className="pixel-font prize-kind">{p.kind === 'palette' ? 'DESIGN' : p.kind === 'track' ? tr('MUSIC', 'MUSIK') : tr('EFFECT', 'EFFEKT')}</span>
                <span className="pixel-font prize-name">{p.label}</span>
                <span className="prize-text">{p.text}</span>
                {owned && p.kind === 'effect' ? (
                  <button className="px-btn" aria-pressed={inUse} onClick={() => onUse(p.id)} data-nav>
                    {inUse ? tr('ON', 'AN') : tr('OFF', 'AUS')}
                  </button>
                ) : owned ? (
                  <button className="px-btn" aria-pressed={inUse} onClick={() => onUse(p.id)} disabled={inUse} data-nav>
                    {inUse ? tr('ACTIVE', 'AKTIV') : tr('USE', 'BENUTZEN')}
                  </button>
                ) : (
                  <button className="px-btn" onClick={() => onBuy(p.id)} disabled={state.tokens < p.price} data-nav>
                    {p.price} COINS
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {/* The advent calendar's presents (lib/advent.ts): never for sale, switched here once owned. */}
        {ADVENT_PRIZES.some((p) => state.owned.includes(p.id)) && (
          <>
            <h4 className="pixel-font advent-prizes-title">{tr('🎄 ADVENT PRESENTS', '🎄 ADVENTSGESCHENKE')}</h4>
            <div className="prize-list">
              {ADVENT_PRIZES.filter((p) => state.owned.includes(p.id)).map((p) => {
                const inUse = p.kind === 'palette' ? state.palette === p.id : p.kind === 'track' ? state.track === p.id : effectOn(p.id, state);
                return (
                  <div key={p.id} className="prize owned advent-prize">
                    <span className="pixel-font prize-kind">{p.kind === 'palette' ? 'DESIGN' : p.kind === 'track' ? tr('MUSIC', 'MUSIK') : tr('EFFECT', 'EFFEKT')}</span>
                    <span className="pixel-font prize-name">{p.label}</span>
                    <span className="prize-text">{p.text}</span>
                    <button className="px-btn" aria-pressed={inUse} onClick={() => onUse(p.id)} disabled={p.kind !== 'effect' && inUse} data-nav>
                      {p.kind === 'effect' ? (inUse ? tr('ON', 'AN') : tr('OFF', 'AUS')) : inUse ? tr('ACTIVE', 'AKTIV') : tr('USE', 'BENUTZEN')}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
