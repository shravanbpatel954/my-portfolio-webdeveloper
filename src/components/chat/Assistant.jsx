import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Chat } from '../Icons';

const loadPanel = () => import('./ChatPanel');

/* The launcher ships with the page; the panel and its answers load on demand. */
const Assistant = () => {
  const [Panel, setPanel] = useState(null);
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const refocus = useRef(false);

  // fetch the panel while the page is idle, so the first open is instant
  useEffect(() => {
    const t = setTimeout(() => loadPanel().catch(() => {}), 3500);
    return () => clearTimeout(t);
  }, []);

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
        className={`ask ${open ? 'is-open' : ''}`}
        onClick={show}
        onPointerEnter={() => loadPanel().catch(() => {})}
        aria-label="Ask about Shravan"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Chat />
        <span>Ask<span className="ask__more"> about Shravan</span></span>
      </button>
      {open && Panel && <Panel onClose={close} />}
    </>
  );
};

export default Assistant;
