import React from 'react';
import { tr } from '../lib/i18n';
import { startTopics } from '../lib/landing';
import { useTopic } from '../lib/topics';
import './topicCheck.css';

/** Under the room: the topic one is into right now (lib/topics.ts), its next questions, and another one. */
export const TopicTeaser: React.FC = () => {
  const topic = useTopic();
  return (
    <div className="rm-topic-teaser" style={{ ['--tc' as string]: topic?.color ?? '#ff4fd8' }}>
      <button type="button" className="rm-topic-teaser-main" onClick={() => startTopics(topic?.id)}>
        <i aria-hidden="true">{topic?.icon ?? '✨'}</i>
        <span>
          <small>{topic ? tr('Your topic right now', 'Dein Thema gerade') : tr('Your topic', 'Dein Thema')}</small>
          <strong>{topic ? tr(`${topic.name}: 3 new questions`, `${topic.name}: 3 neue Fragen`) : tr('What are you into right now?', 'Was interessiert dich gerade?')}</strong>
        </span>
      </button>
      {topic && <button type="button" className="rm-topic-teaser-swap" onClick={() => startTopics()}>{tr('Change', 'Wechseln')}</button>}
    </div>
  );
};
