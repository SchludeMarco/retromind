import React, { useEffect, useState } from 'react';
import { answerPic } from '../lib/answerPics';
import { pooledPortrait, type Portrait } from '../lib/heroes';
import { tr } from '../lib/i18n';
import { viaProxy } from '../lib/privacy';
import './commonsPic.css';

// Free pictures from Wikimedia Commons, through our own server, with their
// authors: small ones at an answer (lib/answerPics.ts) and one with the
// solution of a quiz question (lib/topicQuiz.ts).

const THUMB = 120;

function usePics(files: string[], width: number): Portrait[] {
  const [got, setGot] = useState<Portrait[]>([]);
  const key = files.join('|');
  useEffect(() => {
    let gone = false;
    Promise.all(files.map((f) => pooledPortrait(f, width))).then((all) => !gone && setGot(all.filter((p): p is Portrait => !!p)));
    return () => {
      gone = true;
    };
  }, [key, width]);
  return got;
}

const Credit: React.FC<{ p: Portrait }> = ({ p }) => (
  <>
    <a href={p.page} target="_blank" rel="noreferrer">{p.author}</a>, {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : p.license}
  </>
);

/** The little picture in an answer button; nothing until it is there, or if there is none. */
export const AnswerThumb: React.FC<{ label: string }> = ({ label }) => {
  const file = answerPic(label);
  return file ? <Thumb key={file} file={file} /> : null;
};
const Thumb: React.FC<{ file: string }> = ({ file }) => {
  const [p] = usePics([file], THUMB);
  const [failed, setFailed] = useState(false);
  // The place is kept from the start, so nothing jumps under the finger.
  return <span className={`rm-pic${/logo|\.svg$/i.test(file) ? ' is-logo' : ''}`} aria-hidden="true">{p && !failed && <img src={viaProxy(p.src)} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />}</span>;
};

/** Who took the little pictures: one line that opens. */
export const PicCredits: React.FC<{ labels: string[] }> = ({ labels }) => {
  const files = [...new Set(labels.map(answerPic).filter((f): f is string => !!f))];
  const pics = usePics(files, THUMB);
  if (!pics.length) return null;
  return (
    <details className="rm-pic-credits">
      <summary>{tr('Pictures: Wikimedia Commons', 'Bilder: Wikimedia Commons')}</summary>
      <ul>
        {pics.map((p) => <li key={p.page}><Credit p={p} /></li>)}
      </ul>
    </details>
  );
};

/** One picture with its author underneath. */
export const CommonsPhoto: React.FC<{ file: string; alt?: string }> = ({ file, alt = '' }) => {
  const [p] = usePics([file], 480);
  const [failed, setFailed] = useState(false);
  if (!p || failed) return null;
  return (
    <figure className="rm-commons-photo">
      <img src={viaProxy(p.src)} alt={alt} decoding="async" onError={() => setFailed(true)} />
      <figcaption>{tr('Photo', 'Foto')}: <Credit p={p} /></figcaption>
    </figure>
  );
};
