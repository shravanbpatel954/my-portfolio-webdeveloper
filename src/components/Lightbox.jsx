import React, { useCallback, useEffect } from 'react';
import { Close, Chevron } from './Icons';

// items: [{ src, title, caption? }]
const Lightbox = ({ items, index, onClose, onChange }) => {
  const open = index !== null && index !== undefined;
  const go = useCallback(
    (step) => onChange((index + step + items.length) % items.length),
    [index, items.length, onChange]
  );

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, go, onClose]);

  if (!open) return null;
  const item = items[index];

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <div className="lightbox__frame" onClick={(e) => e.stopPropagation()}>
        <img src={item.src} alt={item.title} />
        <div className="lightbox__meta">
          <div>
            <p className="lightbox__title">{item.title}</p>
            {item.caption && <p className="lightbox__caption">{item.caption}</p>}
          </div>
          <span className="lightbox__count">
            {index + 1} / {items.length}
          </span>
        </div>
      </div>
      <button type="button" className="lightbox__btn lightbox__close" aria-label="Close" onClick={onClose}>
        <Close />
      </button>
      {items.length > 1 && (
        <>
          <button
            type="button"
            className="lightbox__btn lightbox__prev"
            aria-label="Previous"
            onClick={(e) => { e.stopPropagation(); go(-1); }}
          >
            <Chevron dir="left" />
          </button>
          <button
            type="button"
            className="lightbox__btn lightbox__next"
            aria-label="Next"
            onClick={(e) => { e.stopPropagation(); go(1); }}
          >
            <Chevron />
          </button>
        </>
      )}
    </div>
  );
};

export default Lightbox;
