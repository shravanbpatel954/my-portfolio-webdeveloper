import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './ChatPanel.css';
import { about } from '../../data/content';
import { ask, STARTERS } from '../../data/assistant';
import { ArrowUp, ArrowUpRight, Close, Refresh } from '../Icons';
import WordReveal from './WordReveal';

const KEY = 'sp-chat';
const SHEET = '(max-width: 600px), (max-height: 520px)';

const answer = (turns, question) => {
  const last = turns[turns.length - 1];
  const a = ask(question, last && last.topic, last && last.a.follow);
  // stay on the same project until the conversation moves to another one
  return { question, a, topic: a.topic || (last && last.topic) };
};

// Only the questions are stored, for this tab; answers are worked out again.
const restore = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY)) || [];
    return saved.reduce((turns, q) => [...turns, answer(turns, q)], []);
  } catch (e) {
    return [];
  }
};

const Answer = ({ a, play, onFollow, onLeave, showFollow }) => (
  <div className={`chat__answer ${play ? 'is-new' : ''}`}>
    {a.text.filter(Boolean).map((t) => (
      <p key={t}><WordReveal text={t} play={play} /></p>
    ))}
    {a.steps && (
      <ol className="chat__steps">
        {a.steps.map((s) => <li key={s}>{s}</li>)}
      </ol>
    )}
    {a.points && (
      <ul className="chat__points">
        {a.points.map((p) => <li key={p}>{p}</li>)}
      </ul>
    )}
    {a.facts && (
      <dl className="chat__facts">
        {a.facts.map((f) => (
          <div key={f.k + f.v}>
            {f.k && <dt>{f.k}</dt>}
            <dd>{f.v}{f.s && <span>{f.s}</span>}</dd>
          </div>
        ))}
      </dl>
    )}
    {a.projects && (
      <ul className="chat__projects">
        {a.projects.map((p) => (
          <li key={p.id}>
            <a href={p.href}>
              <span><b>{p.title}</b>{p.note}</span>
              <ArrowUpRight width={16} height={16} />
            </a>
          </li>
        ))}
      </ul>
    )}
    {a.actions && a.actions.length > 0 && (
      <div className="chat__actions">
        {a.actions.map((x) => {
          const out = /^https?:/.test(x.href);
          return (
            <a key={x.label} href={x.href} download={x.download} target={out ? '_blank' : undefined} rel="noopener noreferrer">
              {x.label}
            </a>
          );
        })}
      </div>
    )}
    {a.source && (
      <a className="chat__source" href={a.source.href} onClick={onLeave}>
        From {a.source.label}
      </a>
    )}
    {a.also && (
      <div className="chat__also"><Answer a={a.also} play={play} onLeave={onLeave} onFollow={onFollow} /></div>
    )}
    {showFollow && a.follow && (
      <div className="chat__follow">
        {a.follow.map((f) => (
          <button type="button" key={f} onClick={() => onFollow(f)}>{f}</button>
        ))}
      </div>
    )}
  </div>
);

// A short beat before each answer, so it is clear a new one is coming.
const THINK_MS = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520;

const ChatPanel = ({ onClose, suggestion }) => {
  const [turns, setTurns] = useState(restore);
  const [fresh, setFresh] = useState(-1); // index of the answer to animate
  const [typing, setTyping] = useState(false);
  // a first-time visitor finds the launcher's question ready to send
  const [input, setInput] = useState(() => (turns.length ? '' : suggestion || ''));
  const panel = useRef(null);
  const field = useRef(null);
  const log = useRef(null);

  // On phones the panel is a full sheet: lock the page behind it and follow the keyboard.
  useEffect(() => {
    const mq = window.matchMedia(SHEET);
    const root = document.documentElement;
    const vv = window.visualViewport;
    const fit = () => {
      root.classList.toggle('chat-locked', mq.matches);
      if (vv && panel.current) {
        panel.current.style.setProperty('--vvh', `${vv.height}px`);
        panel.current.style.setProperty('--vvt', `${vv.offsetTop}px`);
      }
    };
    fit();
    mq.addEventListener('change', fit);
    vv?.addEventListener('resize', fit);
    vv?.addEventListener('scroll', fit);
    // opening the keyboard straight away would hide the suggestions on a phone
    (mq.matches ? panel : field).current?.focus({ preventScroll: true });
    if (!mq.matches) field.current?.select();
    return () => {
      root.classList.remove('chat-locked');
      mq.removeEventListener('change', fit);
      vv?.removeEventListener('resize', fit);
      vv?.removeEventListener('scroll', fit);
    };
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(turns.map((t) => t.question).slice(-20)));
    } catch (e) {
      // storage blocked: the chat still works, it just isn't remembered
    }
  }, [turns]);

  useEffect(() => {
    if (!typing) return undefined;
    const t = setTimeout(() => setTyping(false), THINK_MS);
    return () => clearTimeout(t);
  }, [typing, turns]);

  // Keep the newest answer in view. A long one is read from its question down; a short one
  // stays at the bottom with the earlier messages above it.
  useLayoutEffect(() => {
    const last = log.current?.querySelector('.chat__turn:last-child');
    if (last) log.current.scrollTop = last.offsetTop - 16;
  }, [turns, typing]);

  const send = (text) => {
    const question = text.trim().slice(0, 200);
    if (!question) return;
    setFresh(turns.length);
    setTurns([...turns, answer(turns, question)]);
    setInput('');
    setTyping(THINK_MS > 0);
  };

  const reset = () => {
    setTurns([]);
    setFresh(-1);
    field.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    }
    // as a full sheet, keep Tab inside
    if (e.key === 'Tab' && window.matchMedia(SHEET).matches) {
      const items = [...panel.current.querySelectorAll('a[href], button:not(:disabled), input')];
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge || (e.shiftKey && document.activeElement === panel.current)) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    }
  };

  const leave = () => {
    if (window.matchMedia(SHEET).matches) onClose(false);
  };

  return (
    <section className="chat" role="dialog" aria-label="Ask about Shravan" ref={panel} tabIndex={-1} onKeyDown={onKeyDown}>
      <header className="chat__head">
        <img className="chat__photo" src={about.photo} alt="" />
        <div>
          <h2>Ask about Shravan</h2>
          <p>Answers come from this portfolio</p>
        </div>
        {turns.length > 0 && (
          <button type="button" onClick={reset} aria-label="Start over" title="Start over"><Refresh /></button>
        )}
        <button type="button" onClick={() => onClose()} aria-label="Close chat" title="Close"><Close /></button>
      </header>

      <div className="chat__log" ref={log} role="log" aria-live="polite" tabIndex={turns.length ? 0 : -1} aria-label="Conversation">
        {turns.length === 0 ? (
          <div className="chat__start">
            <p>Ask about projects, skills, experience or hiring. Every answer links to the section it came from.</p>
            <ul>
              {STARTERS.map((s) => (
                <li key={s}><button type="button" onClick={() => send(s)}>{s}</button></li>
              ))}
            </ul>
          </div>
        ) : (
          turns.map((t, i) => (
            <div className="chat__turn" key={i}>
              <p className="chat__question">{t.question}</p>
              {typing && i === turns.length - 1 ? (
                <div className="chat__typing"><span className="sr-only">Looking that up</span><i /><i /><i /></div>
              ) : (
                <Answer a={t.a} play={i === fresh} showFollow={i === turns.length - 1} onFollow={send} onLeave={leave} />
              )}
            </div>
          ))
        )}
      </div>

      <form
        className="chat__form"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          ref={field}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question"
          aria-label="Your question"
          maxLength={200}
          enterKeyHint="send"
          autoComplete="off"
        />
        <button type="submit" disabled={!input.trim()} aria-label="Send question"><ArrowUp /></button>
      </form>
    </section>
  );
};

export default ChatPanel;
