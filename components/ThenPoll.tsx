import React, { useEffect, useState } from 'react';
import { tr } from '../lib/i18n';
import { dayKey } from '../lib/dailyQuestion';
import { useInitials, INITIALS_LENGTH } from '../lib/initials';
import { AnswerThumb, PicCredits } from './CommonsPic';
import { playChime } from '../lib/uiSounds';
import { everPicked, myPick, pollNumber, pollOfDay, say, setPick, usePollPicks } from '../lib/thenPoll';

// "Damals-Umfrage" (lib/thenPoll.ts) on the start screen, under the lost
// habit: one question about back then, four answers to tap. The others'
// answers only show after your own tap, as bars with their initials.

interface Vote {
  choice: number;
  name: string;
}

export const ThenPoll: React.FC = () => {
  usePollPicks();
  const day = dayKey();
  const p = pollOfDay(day);
  const pick = myPick(day);
  const initials = useInitials();
  const [votes, setVotes] = useState<Vote[] | null>(null);
  const isNew = !everPicked();

  // Load the others' votes once you have picked; also re-sends your vote (e.g. after picking on another device).
  useEffect(() => {
    if (pick === undefined) return;
    let gone = false;
    const load = async () => {
      try {
        const res = await fetch('/api/highscores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ poll: day, choice: pick, name: initials.length === INITIALS_LENGTH ? initials : '' }),
        });
        const data = await res.json();
        if (!gone) setVotes(data.ready === false ? [] : data.votes ?? []);
      } catch {
        if (!gone) setVotes([]);
      }
    };
    void load();
    return () => { gone = true; };
  }, [day, pick, initials]);

  const choose = (i: number) => {
    if (pick === i) return;
    playChime();
    setPick(i, day);
  };

  // Always count your own pick, also when the server is not reachable.
  const all: Vote[] = votes && votes.length ? votes : pick !== undefined ? [{ choice: pick, name: initials }] : [];
  const total = all.length;

  return (
    <section aria-labelledby="rm-poll-title" className={`rm-poll${pick === undefined ? ' is-open' : ' is-done'}`}>
      <div className="rm-poll-top">
        <span className="rm-poll-kicker">📊 {tr('Back-then poll', 'Damals-Umfrage')} #{pollNumber(day)}</span>
        {isNew && <span className="rm-poll-new">{tr('New', 'Neu')}</span>}
      </div>
      <h2 id="rm-poll-title" className="rm-poll-title">
        <span aria-hidden="true">{p.emoji}</span> {say(p.q)}
      </h2>
      {pick === undefined && <p className="rm-poll-sub">{tr('Tap your answer, then see what your friends picked.', 'Tipp deine Antwort an, dann siehst du, was deine Freunde gewählt haben.')}</p>}
      <div className="rm-poll-options" role="group" aria-label={tr('Answers', 'Antworten')}>
        {p.options.map((o, i) => {
          const mine = pick === i;
          const who = all.filter((v) => v.choice === i);
          const share = total ? Math.round((who.length / total) * 100) : 0;
          return (
            <button key={i} type="button" className={`rm-poll-option${mine ? ' is-mine' : ''}`} onClick={() => choose(i)} aria-pressed={mine}>
              {pick !== undefined && <span className="rm-poll-bar" style={{ width: `${share}%` }} aria-hidden="true" />}
              <span className="rm-poll-label rm-has-pic">
                <AnswerThumb label={say(o)} />
                <span>{mine && '✔ '}{say(o)}</span>
              </span>
              {pick !== undefined && (
                <span className="rm-poll-stat">
                  {share}%
                  {who.some((v) => v.name) && (
                    <small>{who.filter((v) => v.name).map((v) => v.name).slice(0, 6).join(' · ')}</small>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <PicCredits labels={p.options.map(say)} />
      {pick !== undefined && (
        <p className="rm-poll-note">
          {total > 1
            ? tr(`${total} guests have answered. You can still change your answer.`, `${total} Gäste haben geantwortet. Du kannst deine Antwort noch ändern.`)
            : tr('You’re the first today! Check back later to see what the others say.', 'Du bist heute der oder die Erste! Schau später, was die anderen sagen.')}
        </p>
      )}
    </section>
  );
};
