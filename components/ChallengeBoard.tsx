import React, { useEffect, useState } from 'react';
import { tr } from '../lib/i18n';
import { useInitials } from '../lib/initials';
import { CHALLENGES, MAX_DAY, allStars, better, challengeById, challengeStreak, challengesOfDay, dare, dayStars, nextToday, openChallenge, rank, starsToday, useChallenges, weekStars, weekTable, type Row } from '../lib/challenges';
import { Stars } from './ChallengeSpot';
import { InitialsForm, RecordRows } from './ChallengeRows';
import './challenge.css';

/** Under the room: today's three challenges, all eight, and who has the most stars this week. */
export const ChallengeBoard: React.FC = () => {
  const store = useChallenges();
  const initials = useInitials();
  const [all, setAll] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const stars = dayStars();
  const week = weekStars();
  const next = nextToday();
  const fire = challengeStreak();
  const at = rank();
  useEffect(() => {
    let gone = false;
    void weekTable(initials).then((r) => !gone && setRows(r));
    return () => { gone = true; };
  }, [week, initials]);
  // A friend's dare hangs here until it is beaten.
  const theirs = dare && challengeById(dare.id);
  const mine = dare ? store.best[dare.id] : undefined;
  const dared = theirs && (mine === undefined || !better(theirs, mine, dare!.value)) ? theirs : null;

  return (
    <section className="rm-ch-board" aria-labelledby="rm-ch-title">
      <div className="rm-ch-head">
        <h2 id="rm-ch-title">🏆 Challenges</h2>
        {fire > 1 && <span title={tr('Days in a row', 'Tage in Folge')}>🔥 {fire}</span>}
        <span className="rm-ch-sum" aria-label={tr(`${stars} of ${MAX_DAY} stars today`, `Heute ${stars} von ${MAX_DAY} Sternen`)}>★ {stars}/{MAX_DAY}</span>
      </div>
      {dare && dared && (
        <button type="button" className="rm-ch-spot is-dare" style={{ ['--cc' as string]: dared.color }} onClick={() => openChallenge(dared.id)}>
          <span className="rm-ch-disc" aria-hidden="true">{dared.icon}</span>
          <span className="rm-ch-spot-text">
            <small>{dare.name ? tr(`${dare.name} dares you`, `${dare.name} fordert dich heraus`) : tr('You have been dared', 'Du wirst herausgefordert')}</small>
            <strong>{dared.title}</strong>
            <small>{tr('To beat:', 'Zu schlagen:')} {dared.show(dare.value)}</small>
          </span>
          <span className="rm-ch-spot-go">{tr('Accept', 'Annehmen')}</span>
        </button>
      )}
      <div className="rm-ch-today">
        {challengesOfDay().map((c, i) => {
          const got = starsToday(c.id);
          return (
            <button
              key={c.id}
              type="button"
              className={`rm-ch-tile${next?.id === c.id ? ' is-next' : ''}${got !== undefined ? ' is-done' : ''}`}
              style={{ ['--cc' as string]: c.color, ['--i' as string]: i }}
              onClick={() => openChallenge(c.id)}
            >
              <span className="rm-ch-disc" aria-hidden="true">{c.icon}</span>
              <strong>{c.title}</strong>
              <Stars n={got ?? 0} />
            </button>
          );
        })}
      </div>
      {next ? (
        <button type="button" className="rm-ch-go" style={{ ['--cc' as string]: next.color }} onClick={() => openChallenge(next.id)}>
          {tr('Play now:', 'Jetzt spielen:')} {next.title}
        </button>
      ) : (
        <p className="rm-ch-note">
          {stars === MAX_DAY
            ? tr('Nine out of nine! Tomorrow brings three new ones.', 'Neun von neun! Morgen kommen drei neue.')
            : tr('All three played. Want more stars? You can play them again until midnight.', 'Alle drei gespielt. Noch mehr Sterne? Bis Mitternacht kannst du sie wiederholen.')}
        </p>
      )}
      <p className="rm-ch-note">
        <b>{at.name}</b>, {tr(`${allStars()} stars`, `${allStars()} Sterne`)}
        {at.next && <> · {tr(`${at.next.missing} more to “${at.next.name}”`, `noch ${at.next.missing} bis „${at.next.name}“`)}</>}
      </p>
      {rows && (rows.length > 0 || week > 0) && (
        <div className="rm-ch-week">
          <h3>{tr('Most stars this week', 'Die meisten Sterne diese Woche')}</h3>
          {week > 0 && <InitialsForm />}
          <RecordRows rows={rows.slice(0, 5)} show={(n) => `★ ${n}`} />
        </div>
      )}
      <button type="button" className="rm-ch-more" aria-expanded={all} onClick={() => setAll((o) => !o)}>
        {all ? tr('Show less', 'Weniger zeigen') : tr(`All ${CHALLENGES.length} challenges and your records`, `Alle ${CHALLENGES.length} Challenges und deine Rekorde`)}
      </button>
      {all && (
        <ul className="rm-ch-all">
          {CHALLENGES.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => openChallenge(c.id)} style={{ ['--cc' as string]: c.color }}>
                <span aria-hidden="true">{c.icon}</span>
                <strong>{c.title}</strong>
                <small>{store.best[c.id] !== undefined ? c.show(store.best[c.id]!) : tr('not played yet', 'noch nicht gespielt')}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
