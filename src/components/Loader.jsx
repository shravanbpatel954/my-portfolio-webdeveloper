import React, { useEffect, useState } from 'react';
import { profile } from '../data/content';

const steps = [
  'loading embeddings',
  'building vector index',
  'warming up models',
  'deploying portfolio',
];

// Boot-sequence loader. Calls onDone when finished; parent unmounts it.
const Loader = ({ onDone, onReveal }) => {
  const [pct, setPct] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = reduce ? 400 : 1500;
    const start = performance.now();
    let raf;
    let t1;
    let t2;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / total);
      // ease-out so the bar slows near the end
      setPct(Math.round((1 - Math.pow(1 - p, 2.2)) * 100));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        // Start revealing the hero while the loader fades, not after it.
        t1 = setTimeout(() => {
          setLeaving(true);
          if (onReveal) onReveal();
        }, 80);
        t2 = setTimeout(onDone, 80 + 450);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone, onReveal]);

  const doneSteps = Math.min(steps.length, Math.floor(pct / (100 / steps.length)));

  return (
    <div className={`loader ${leaving ? 'loader--out' : ''}`} role="status" aria-label="Loading portfolio">
      <div className="loader__inner">
        <div className="loader__mark" aria-hidden="true">
          <span>SP</span>
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" />
            <circle
              cx="50"
              cy="50"
              r="46"
              className="loader__ring"
              style={{ strokeDashoffset: 289 - (289 * pct) / 100 }}
            />
          </svg>
        </div>
        <p className="loader__name">{profile.name}</p>
        <p className="loader__role">AI/ML · DevOps · Full-Stack</p>

        <ul className="loader__log" aria-hidden="true">
          {steps.map((s, i) => (
            <li key={s} className={i < doneSteps ? 'is-done' : i === doneSteps ? 'is-active' : ''}>
              <span className="loader__prompt">&gt;</span>
              <span className="loader__step">{s}</span>
              <span className="loader__state">{i < doneSteps ? 'ok' : i === doneSteps ? '…' : ''}</span>
            </li>
          ))}
        </ul>

        <div className="loader__bar">
          <span style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <p className="loader__pct">{String(pct).padStart(3, '0')}%</p>
      </div>
    </div>
  );
};

export default Loader;
