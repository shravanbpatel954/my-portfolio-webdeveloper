import React, { useCallback, useEffect, useState } from 'react';
import './App.css';

import Loader from './components/Loader';
import Nav from './components/Nav';
import Hero from './components/Hero';
import Projects from './components/Projects';
import Skills from './components/Skills';
import SystemBg from './components/SystemBg';
import { SectionDots, BackToTop } from './components/Extras';
import Assistant from './components/chat/Assistant';
import { About, Achievements, Education, Contact, Footer } from './components/Sections';
import { RoleProvider } from './components/RoleContext';

// Fade elements in as they enter the viewport. Uses a data attribute (not a class)
// so React re-renders that rewrite className can't hide them again.
const useReveal = () => {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      document.documentElement.classList.add('no-io');
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.setAttribute('data-shown', '');
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
    );
    const watched = new WeakSet();
    const scan = () =>
      document.querySelectorAll('.reveal:not([data-shown])').forEach((el) => {
        if (watched.has(el)) return;
        watched.add(el);
        io.observe(el);
      });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    // Fail-safes so content is never left invisible:
    //  - anything already scrolled past (fast jumps, anchor links) is shown
    //  - full-page screenshot tools, printing and very tall windows show everything
    const showAll = () =>
      document.querySelectorAll('.reveal:not([data-shown])').forEach((el) => el.setAttribute('data-shown', ''));
    const showPassed = () => {
      const limit = window.innerHeight;
      document.querySelectorAll('.reveal:not([data-shown])').forEach((el) => {
        if (el.getBoundingClientRect().top < limit) el.setAttribute('data-shown', '');
      });
    };
    const onResize = () => {
      if (window.innerHeight > (window.screen?.height || 1000) * 1.4) showAll();
      else showPassed();
    };
    let st;
    const onScroll = () => {
      clearTimeout(st);
      st = setTimeout(showPassed, 120);
    };
    onResize();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('beforeprint', showAll);
    return () => {
      io.disconnect();
      mo.disconnect();
      clearTimeout(st);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('beforeprint', showAll);
    };
  }, []);
};

// Scroll progress bar width
const useScrollProgress = () => {
  useEffect(() => {
    const bar = document.getElementById('progress');
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? window.scrollY / h : 0})`;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
};

// Cursor spotlight on cards marked .spot
const useSpotlight = () => {
  useEffect(() => {
    const onMove = (e) => {
      const el = e.target.closest && e.target.closest('.spot');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
      if (el.classList.contains('tilt') && e.pointerType === 'mouse' && !reduce) {
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`);
        el.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`);
      }
    };
    const onLeave = (e) => {
      const el = e.target.closest && e.target.closest('.tilt');
      if (el && !el.contains(e.relatedTarget)) {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      }
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onLeave, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onLeave);
    };
  }, []);
};

function App() {
  const [loading, setLoading] = useState(true);
  const done = useCallback(() => setLoading(false), []);
  const [revealed, setRevealed] = useState(false);
  const reveal = useCallback(() => setRevealed(true), []);
  useReveal();
  useSpotlight();
  useScrollProgress();

  useEffect(() => {
    document.body.classList.toggle('is-loading', loading);
  }, [loading]);

  return (
    <RoleProvider>
      <SystemBg />
      <div id="progress" className="progress" aria-hidden="true" />
      {loading && <Loader onDone={done} onReveal={reveal} />}
      <a href="#projects" className="skip-link">Skip to projects</a>
      <Nav />
      <main>
        <Hero ready={revealed || !loading} />
        <About />
        <Projects />
        <Skills />
        <Achievements />
        <Education />
        <Contact />
      </main>
      <Footer />
      <SectionDots />
      <BackToTop />
      {!loading && <Assistant />}
    </RoleProvider>
  );
}

export default App;
