import React, { useMemo } from 'react';
import { skillGroups, roles, projects, certificates } from '../data/content';
import { useRole } from './RoleContext';
import { ArrowUpRight } from './Icons';

const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Which projects actually list this skill in their stack.
const usedIn = (item) => {
  const words = (item.m || [item.n]).map((w) => new RegExp(`(^|[^a-z])${esc(w.toLowerCase())}($|[^a-z])`));
  return projects.filter((p) => p.stack.some((s) => words.some((re) => re.test(s.toLowerCase()))));
};

const accentOf = (id) => roles.find((r) => r.id === id).accent;

const Skills = () => {
  const { roleId, pickRole } = useRole();
  const group = skillGroups.find((g) => g.role === roleId) || skillGroups[0];

  const stats = useMemo(
    () =>
      skillGroups.map((g) => {
        const ps = projects.filter((p) => p.roles.includes(g.role));
        return {
          role: g.role,
          projects: ps.length,
          live: ps.filter((p) => p.links.live).length,
          certs: certificates.filter((c) => c.role === g.role).length,
        };
      }),
    []
  );
  const st = stats.find((s) => s.role === group.role);

  const items = useMemo(
    () =>
      group.items
        .map((it) => ({ ...it, used: usedIn(it) }))
        .sort((a, b) => b.used.length - a.used.length),
    [group]
  );
  const maxUse = Math.max(1, ...items.map((i) => i.used.length));
  const showcase = projects.filter((p) => p.roles[0] === group.role || p.roles.includes(group.role)).slice(0, 4);

  const jumpToProjects = () => {
    pickRole(group.role);
    document.getElementById('projects')?.scrollIntoView();
  };

  return (
    <section className="section section--alt skills-sec" id="skills">
      <div className="container">
        <div className="section-head reveal">
          <p className="kicker"><span>03</span> Skills</p>
          <h2 className="section-title">Three toolkits, one engineer.</h2>
          <p className="section-intro">Pick a toolkit — the whole site re-themes around it.</p>
        </div>

        <div className="sk">
          <div className="sk__tabs" role="tablist" aria-label="Toolkits">
            {skillGroups.map((g) => {
              const s = stats.find((x) => x.role === g.role);
              const active = g.role === group.role;
              return (
                <button
                  key={g.role}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`${g.title} toolkit`}
                  className={`sk__tab ${active ? 'is-active' : ''}`}
                  style={{ '--c': accentOf(g.role) }}
                  onClick={() => pickRole(g.role)}
                >
                  <span className="sk__glyph" aria-hidden="true">{g.glyph}</span>
                  <span className="sk__tabtext">
                    <span className="sk__tabtitle">{g.title}</span>
                    <span className="sk__tabmeta">
                      {g.items.length} tools · {s.projects} projects
                    </span>
                  </span>
                  <span className="sk__chev" aria-hidden="true">→</span>
                </button>
              );
            })}
          </div>

          <div className="sk__panel" key={group.role} style={{ '--c': accentOf(group.role) }}>
            <div className="sk__head">
              <div>
                <p className="sk__eyebrow">{group.glyph} Toolkit</p>
                <h3>{group.title}</h3>
                <p className="sk__blurb">{group.blurb}</p>
              </div>
              <dl className="sk__stats">
                <div><dt>Projects</dt><dd>{st.projects}</dd></div>
                <div><dt>Live</dt><dd>{st.live}</dd></div>
                <div><dt>Certs</dt><dd>{st.certs}</dd></div>
              </dl>
            </div>

            <ul className="sk__grid">
              {items.map((it, i) => (
                <li
                  key={it.n}
                  className="sk__tile"
                  style={{ '--k': i }}
                  title={it.used.length ? `Used in: ${it.used.map((p) => p.title).join(', ')}` : undefined}
                >
                  <span className="sk__logo">
                    {it.i ? (
                      <img
                        src={it.i}
                        alt=""
                        loading="lazy"
                        className={it.inv ? 'is-invert' : ''}
                        onError={(e) => {
                          e.currentTarget.replaceWith(Object.assign(document.createElement('b'), { textContent: it.n.slice(0, 2) }));
                        }}
                      />
                    ) : (
                      <b>{it.n.replace(/[^A-Za-z0-9]/g, '').slice(0, 2)}</b>
                    )}
                  </span>
                  <span className="sk__name">{it.n}</span>
                  <span className="sk__use">
                    {it.used.length ? (
                      <>
                        <span className="sk__bar">
                          <span style={{ width: `${(it.used.length / maxUse) * 100}%` }} />
                        </span>
                        {it.used.length} proj
                      </>
                    ) : (
                      <span className="sk__core">daily use</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>

            <div className="sk__foot">
              <p className="sk__eyebrow">Built with this toolkit</p>
              <div className="sk__projects">
                {showcase.map((p) => (
                  <button key={p.id} type="button" onClick={jumpToProjects} className="sk__proj">
                    {p.image ? <img src={p.image} alt="" loading="lazy" /> : <span className="sk__projglyph">{p.art?.glyph}</span>}
                    <span>{p.title}</span>
                  </button>
                ))}
                <button type="button" onClick={jumpToProjects} className="sk__all">
                  All {st.projects} <ArrowUpRight width={14} height={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Skills;
