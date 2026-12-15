import React, { useEffect, useRef, useState } from 'react';

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Counts from 0 up to `to` when `start` turns true. */
export const CountUp = ({ to, start = true, duration = 1100 }) => {
  const [n, setN] = useState(reduceMotion() ? to : 0);
  useEffect(() => {
    if (!start || reduceMotion()) {
      if (reduceMotion()) setN(to);
      return undefined;
    }
    let raf;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, start, duration]);
  return <span className="countup">{n}</span>;
};

/* Fixed dot navigation on the right edge (wide screens only). */
const SECTIONS = [
  ['top', 'Intro'],
  ['about', 'About'],
  ['projects', 'Projects'],
  ['skills', 'Skills'],
  ['achievements', 'Achievements'],
  ['education', 'Education'],
  ['contact', 'Contact'],
];

export const SectionDots = () => {
  const [active, setActive] = useState('top');
  useEffect(() => {
    const els = SECTIONS.map(([id]) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <nav className="dots" aria-label="Section navigation">
      {SECTIONS.map(([id, label], i) => (
        <a key={id} href={`#${id}`} className={active === id ? 'is-active' : ''} aria-label={label}>
          <span className="dots__label">
            <b>{String(i).padStart(2, '0')}</b> {label}
          </span>
          <span className="dots__dot" />
        </a>
      ))}
    </nav>
  );
};

/* Floating back-to-top button with a scroll-progress ring. */
export const BackToTop = () => {
  const [show, setShow] = useState(false);
  const ring = useRef(null);
  useEffect(() => {
    const C = 2 * Math.PI * 20;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      setShow(window.scrollY > window.innerHeight * 0.9);
      if (ring.current) ring.current.style.strokeDashoffset = String(C - C * p);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <a href="#top" className={`totop ${show ? 'is-shown' : ''}`} aria-label="Back to top" tabIndex={show ? 0 : -1}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20" className="totop__track" />
        <circle cx="24" cy="24" r="20" className="totop__ring" ref={ring} />
      </svg>
      <span aria-hidden="true">↑</span>
    </a>
  );
};
