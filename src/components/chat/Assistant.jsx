import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './Assistant.css';
import { about } from '../../data/content';
import { ArrowUp, Chat } from '../Icons';
import WordReveal from './WordReveal';

const loadPanel = () => import('./ChatPanel');

// What the launcher asks, one after another. Keep each under 30 characters.
const QUESTIONS = ['What is Shravan working on?', 'Which projects use AWS?', 'How does DupSense work?', 'How do I get in touch?'];
const STEP_MS = 3400;
const phone = () => window.matchMedia('(max-width: 720px)').matches;

/* The launcher ships with the page; the panel and its answers load on demand. */
const Assistant = () => {
  const [Panel, setPanel] = useState(null);
  const [open, setOpen] = useState(false);
  const [talking, setTalking] = useState(false);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const button = useRef(null);
  const refocus = useRef(false);
  const last = QUESTIONS.length - 1;

  // fetch the panel while the page is idle, so the first open is instant
  useEffect(() => {
    const t = setTimeout(() => loadPanel().catch(() => {}), 3500);
    return () => clearTimeout(t);
  }, []);

  // The bubble speaks up once. Desktop: while the hero is on screen. Phone: it would cover
  // the hero buttons there, so it waits until they are scrolled past.
  useEffect(() => {
    if (done) return undefined;
    const onScroll = () => setTalking((was) => (phone() ? was || window.scrollY > window.innerHeight : window.scrollY < 300));
    const start = setTimeout(onScroll, 1200);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(start);
      window.removeEventListener('scroll', onScroll);
    };
  }, [done]);

  // Go through the questions once, then fold away. Hover or focus brings the bubble back.
  useEffect(() => {
    if (!talking || open) return undefined;
    const t = setTimeout(() => {
      if (step < last && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setStep(step + 1);
      } else {
        setDone(true);
        setTalking(false);
      }
    }, STEP_MS);
    return () => clearTimeout(t);
  }, [talking, open, step, last]);

  const show = () =>
    loadPanel()
      .then((m) => {
        setPanel(() => m.default);
        setOpen(true);
      })
      // offline, or the site was redeployed since this tab opened
      .catch(() => {
        window.location.hash = '#contact';
      });

  const close = useCallback((returnFocus = true) => {
    refocus.current = returnFocus;
    setOpen(false);
  }, []);

  // the launcher is hidden while the panel is open, so focus it once it is back
  useLayoutEffect(() => {
    if (!open && refocus.current) button.current?.focus({ preventScroll: true });
    refocus.current = false;
  }, [open]);

  return (
    <>
      <button
        type="button"
        ref={button}
        className={`ask ${open ? 'is-open' : ''} ${talking ? 'is-talking' : ''}`}
        onClick={show}
        onPointerEnter={() => loadPanel().catch(() => {})}
        aria-label="Ask about Shravan"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className="ask__bubble" aria-hidden="true">
          <span className="ask__text">
            <span className="ask__label">Ask about Shravan</span>
            <span className="ask__question">
              <WordReveal key={`${step}${talking}`} text={QUESTIONS[step]} play={talking} />
            </span>
          </span>
          <span className="ask__go"><ArrowUp /><ArrowUp /></span>
        </span>
        <span className="ask__face" aria-hidden="true">
          <svg className="ask__ring" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="30.5" />
            <circle cx="32" cy="32" r="30.5" pathLength="100" strokeDashoffset={100 - ((step + 1) * 100) / QUESTIONS.length} />
          </svg>
          <img src={about.photo} alt="" />
          <span className="ask__badge"><Chat width={12} height={12} /></span>
        </span>
      </button>
      {open && Panel && <Panel onClose={close} suggestion={QUESTIONS[step]} />}
    </>
  );
};

export default Assistant;
