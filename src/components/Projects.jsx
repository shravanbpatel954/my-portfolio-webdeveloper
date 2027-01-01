import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { projects, roles } from '../data/content';
import { useRole } from './RoleContext';
import { ArrowUpRight, Close, GitHub, Download } from './Icons';

const INITIAL = window.matchMedia('(max-width: 720px)').matches ? 3 : 6; // fewer on phones
const ROTATE_MS = 7000;

const filters = [{ id: 'all', label: 'All' }, ...roles.map((r) => ({ id: r.id, label: r.label }))];
const host = (url) => {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch (e) {
    return '';
  }
};
const pad = (n) => String(n).padStart(2, '0');

/* Animated pipeline: steps joined by lines with a travelling pulse. */
const Flow = ({ steps, max = 6, className = '' }) => {
  const list = steps.slice(0, max);
  return (
    <ol className={`flow ${className}`}>
      {list.map((s, i) => (
        <React.Fragment key={s}>
          <li className="flow__step" style={{ '--i': i }}>{s}</li>
          {i < list.length - 1 && <li className="flow__link" aria-hidden="true" style={{ '--i': i }} />}
        </React.Fragment>
      ))}
    </ol>
  );
};

/* Media: a screenshot in a browser frame, or a generated pipeline diagram. */
const Media = ({ p, size = 'card' }) => {
  const url = p.links.live ? host(p.links.live) : p.links.repo ? 'github.com' : 'local';
  return (
    <div className={`media media--${size}`}>
      <div className="media__bar" aria-hidden="true">
        <i /><i /><i />
        <span className="media__url">
          {p.links.live && <span className="media__lock">●</span>}
          {url}
        </span>
      </div>
      {p.image ? (
        <div className={`media__shot ${p.imageFit === 'contain' ? 'is-contain' : ''}`}>
          <img src={p.image} alt={`${p.title} screenshot`} loading="lazy" />
        </div>
      ) : (
        <div className="media__art" aria-hidden="true">
          <span className="media__glyph">{p.art?.glyph}</span>
          <Flow steps={p.pipeline} max={size === 'card' ? 4 : 5} className="flow--mini" />
          <span className="media__label">{p.art?.label}</span>
        </div>
      )}
    </div>
  );
};

const Links = ({ p, compact }) => (
  <>
    {p.links.live && (
      <a className={compact ? 'ilink' : 'btn btn--primary'} href={p.links.live} target="_blank" rel="noopener noreferrer" aria-label={compact ? `${p.title} live site` : undefined}>
        {compact ? <ArrowUpRight width={15} height={15} /> : <>Open live <ArrowUpRight width={15} height={15} /></>}
      </a>
    )}
    {p.links.repo && (
      <a className={compact ? 'ilink' : 'btn btn--ghost'} href={p.links.repo} target="_blank" rel="noopener noreferrer" aria-label={compact ? `${p.title} source code` : undefined}>
        <GitHub width={15} height={15} />{!compact && ' Code'}
      </a>
    )}
    {p.links.apk && (
      <a className={compact ? 'ilink' : 'btn btn--ghost'} href={p.links.apk} rel="noopener noreferrer" download aria-label={compact ? `${p.title} Android APK` : undefined}>
        <Download width={15} height={15} />{!compact && ' APK'}
      </a>
    )}
  </>
);

/* ------------------------------------------------------------- Case study */
const Drawer = ({ p, onClose }) => {
  useEffect(() => {
    if (!p) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [p, onClose]);

  if (!p) return null;
  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label={p.title} onClick={onClose}>
      <aside className="drawer__panel" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="drawer__close" onClick={onClose} aria-label="Close">
          <Close />
        </button>
        <Media p={p} size="drawer" />
        <div className="drawer__body">
          <span className={`badge badge--${p.tone}`}>{p.badge}</span>
          <h3>{p.title}</h3>
          <p className="drawer__tagline">{p.tagline}</p>

          <dl className="drawer__facts">
            <div><dt>When</dt><dd>{p.period}</dd></div>
            <div><dt>Role</dt><dd>{p.myRole}</dd></div>
          </dl>

          <p className="label">Problem</p>
          <p className="drawer__problem">{p.problem}</p>

          <p className="label">Pipeline</p>
          <Flow steps={p.pipeline} max={8} className="flow--wrap" />

          <p className="label">What I built</p>
          <ul className="drawer__points">
            {p.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>

          <p className="label">Stack</p>
          <ul className="tags">
            {p.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>

          {p.note && <p className="drawer__note">{p.note}</p>}

          <div className="drawer__links">
            <Links p={p} />
          </div>
        </div>
      </aside>
    </div>
  );
};

/* -------------------------------------------------------------- Flagship */
const Stage = ({ list, onOpen }) => {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => setIdx(0), [list]);
  const next = useCallback(() => setIdx((i) => (i + 1) % list.length), [list.length]);

  if (!list.length) return null;
  const p = list[Math.min(idx, list.length - 1)];

  return (
    <div
      className={`stage reveal ${paused || reduce ? 'is-paused' : ''}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="stage__main" key={p.id}>
        <button type="button" className="stage__media" onClick={() => onOpen(p)} aria-label={`Open ${p.title} case study`}>
          <Media p={p} size="stage" />
        </button>

        <div className="stage__info">
          <div className="stage__meta">
            <span className="stage__count">
              <b>{pad(idx + 1)}</b> / {pad(list.length)}
            </span>
            <span className={`badge badge--${p.tone}`}>{p.badge}</span>
            {p.links.live && <span className="status"><span className="pulse" /> Live</span>}
          </div>
          <h3 className="stage__title">{p.title}</h3>
          <p className="stage__tagline">{p.tagline}</p>
          <p className="stage__problem">{p.problem}</p>

          <Flow steps={p.pipeline} max={6} className="flow--stage" />

          <ul className="stage__points">
            {p.highlights.slice(0, 2).map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>

          <div className="stage__actions">
            <button type="button" className="btn btn--ghost" onClick={() => onOpen(p)}>
              Case study
            </button>
            <Links p={p} />
          </div>
        </div>
      </div>

      {list.length > 1 && (
        <div className="stage__rail" role="tablist" aria-label="Flagship projects">
          {list.map((q, i) => (
            <button
              key={q.id}
              type="button"
              role="tab"
              aria-selected={i === idx}
              className={`rail__item ${i === idx ? 'is-active' : ''}`}
              onClick={() => setIdx(i)}
            >
              <span className="rail__num">{pad(i + 1)}</span>
              <span className="rail__text">
                <span className="rail__title">{q.title}</span>
                <span className="rail__tag">{q.tagline}</span>
              </span>
              {i === idx && (
                <span
                  className="rail__progress"
                  style={{ animationDuration: `${ROTATE_MS}ms` }}
                  onAnimationEnd={next}
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------- Section */
const Projects = () => {
  const { roleId, locked, pickRole } = useRole();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null);
  const [expanded, setExpanded] = useState(false);

  // When the visitor picks a role in the hero, follow it here.
  useEffect(() => {
    if (locked) setFilter(roleId);
  }, [roleId, locked]);

  const byRole = useMemo(
    () => (filter === 'all' ? projects : projects.filter((p) => p.roles.includes(filter))),
    [filter]
  );
  const flagship = useMemo(
    () => byRole.filter((p) => p.featured).sort((a, b) => a.featured - b.featured),
    [byRole]
  );

  const q = query.trim().toLowerCase();
  const rest = useMemo(() => {
    const pool = q ? byRole : byRole.filter((p) => !p.featured);
    if (!q) return pool;
    return pool.filter((p) =>
      [p.title, p.tagline, p.summary, p.badge, ...p.stack].join(' ').toLowerCase().includes(q)
    );
  }, [byRole, q]);

  const shown = expanded || q ? rest : rest.slice(0, INITIAL);
  const liveCount = projects.filter((p) => p.links.live).length;

  const choose = (id) => {
    setFilter(id);
    setExpanded(false);
    if (id !== 'all') pickRole(id);
  };

  return (
    <section className="section projects-sec" id="projects">
      <div className="container">
        <div className="section-head section-head--row reveal">
          <div>
            <p className="kicker"><span>02</span> Projects</p>
            <h2 className="section-title">Things I’ve built and shipped.</h2>
            <p className="section-intro">
              {projects.length} projects · {liveCount} live in production · hackathon finalists and client work.
            </p>
          </div>
          <div className="filters" role="tablist" aria-label="Filter projects">
            {filters.map((f) => {
              const count = f.id === 'all' ? projects.length : projects.filter((p) => p.roles.includes(f.id)).length;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  className={filter === f.id ? 'is-active' : ''}
                  onClick={() => choose(f.id)}
                >
                  {f.label} <span>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {!q && <Stage list={flagship} onOpen={setOpen} />}

        <div className="archive__head reveal">
          <p className="archive__title">
            {q ? `Results for “${query.trim()}”` : flagship.length ? 'More builds' : 'Builds'}
            <span>{rest.length}</span>
          </p>
          <label className="search">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects or tech — e.g. FastAPI"
              aria-label="Search projects"
            />
            <kbd>{rest.length}</kbd>
          </label>
        </div>

        {shown.length ? (
          <ul className="pgrid" key={`${filter}-${expanded}-${q}`}>
            {shown.map((p, i) => (
              <li key={p.id} className="pcard tilt spot" style={{ '--k': i }}>
                <button type="button" className="pcard__hit" onClick={() => setOpen(p)} aria-label={`Open ${p.title} case study`} />
                <Media p={p} />
                <div className="pcard__body">
                  <div className="pcard__row">
                    <span className={`badge badge--${p.tone}`}>{p.badge}</span>
                    <span className="pcard__period">{p.period}</span>
                  </div>
                  <h3>{p.title}</h3>
                  <p className="pcard__tagline">{p.tagline}</p>
                  <p className="pcard__summary">{p.summary}</p>
                  <div className="pcard__foot">
                    <ul className="tags tags--quiet">
                      {p.stack.slice(0, 3).map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                      {p.stack.length > 3 && <li>+{p.stack.length - 3}</li>}
                    </ul>
                    <span className="pcard__links">
                      <Links p={p} compact />
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No projects match “{query.trim()}”. Try a technology like React, Docker or Python.</p>
        )}

        {!q && rest.length > INITIAL && (
          <div className="pmore">
            <button type="button" className="btn btn--ghost" onClick={() => {
              if (expanded) document.getElementById('projects').scrollIntoView();
              setExpanded((x) => !x);
            }}>
              {expanded ? 'Show fewer' : `Show all ${rest.length} builds`}
              <span className="pmore__count">{expanded ? '−' : `+${rest.length - INITIAL}`}</span>
            </button>
          </div>
        )}
      </div>
      <Drawer p={open} onClose={() => setOpen(null)} />
    </section>
  );
};

export default Projects;
