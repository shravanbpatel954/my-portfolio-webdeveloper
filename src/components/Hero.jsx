import React, { useEffect, useRef, useState } from 'react';
import { profile, roles, unstop, about, projects, certificates, techStrip } from '../data/content';
import { ArrowDown, ArrowUpRight, Download, GitHub, LinkedIn, Mail } from './Icons';
import { useRole } from './RoleContext';
import { CountUp } from './Extras';
const cv = `${process.env.PUBLIC_URL}/resume.pdf`;

const ROTATE_MS = 4500;
const liveCount = projects.filter((p) => p.links.live).length;

const RoleSwitch = () => {
  const { roleId, rotating, pickRole } = useRole();
  return (
    <div className="roleswitch" role="tablist" aria-label="View portfolio as">
      {roles.map((r) => (
        <button
          key={r.id}
          type="button"
          role="tab"
          aria-selected={roleId === r.id}
          className={roleId === r.id ? 'is-active' : ''}
          style={{ '--c': r.accent }}
          onClick={() => pickRole(r.id)}
        >
          <span className="roleswitch__dot" aria-hidden="true" />
          {r.label}
          {roleId === r.id && rotating && (
            <span className="roleswitch__timer" style={{ animationDuration: `${ROTATE_MS}ms` }} key={r.id} />
          )}
        </button>
      ))}
    </div>
  );
};

const Bento = ({ ready }) => {
  const { role } = useRole();
  return (
  <div className="bento">
    <div className="tile tile--profile spot">
      <div className="pf__top">
        <div className="pf__avatar">
          <span className="pf__ring" aria-hidden="true" />
          <img src={about.photo} alt={profile.name} />
        </div>
        <span className="pf__open">
          <span className="pulse" aria-hidden="true" /> Open to work
        </span>
      </div>
      <div className="pf__id">
        <strong>{profile.shortName}</strong>
        <span key={role.id} className="pf__role swap">{role.title}</span>
      </div>
      <ul className="pf__meta">
        <li><span>Now</span>{profile.current.replace(' @ ', ' · ')}</li>
        <li><span>Study</span>MCA · BVIMIT</li>
        <li><span>Base</span>Navi Mumbai, IN</li>
      </ul>
      <div className="pf__links">
        <a href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><GitHub width={16} height={16} /></a>
        <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><LinkedIn width={16} height={16} /></a>
        <a href={profile.unstop} target="_blank" rel="noopener noreferrer" aria-label="Unstop" className="pf__un">un</a>
        <a href={`mailto:${profile.email}`} aria-label="Email"><Mail width={16} height={16} /></a>
      </div>
    </div>

    <a href={profile.unstop} target="_blank" rel="noopener noreferrer" className="tile tile--unstop tilt spot">
      <span className="tile__kicker">Unstop rank</span>
      <span className="tile__big">{unstop.percentile}</span>
      <span className="tile__sub">
        #{unstop.rank} among {unstop.pool} users
      </span>
      <span className="tile__globe" aria-hidden="true" />
    </a>

    <a href="#achievements" className="tile tile--award tilt spot">
      <span className="tile__kicker">🏆 Innov8 · Pixels 2026</span>
      <span className="tile__big">
        2<sup>nd</sup>
      </span>
      <span className="tile__sub">out of 600+ teams</span>
    </a>

    <a href="#projects" className="tile tile--count tilt spot">
      <span className="tile__big"><CountUp to={projects.length} start={ready} /></span>
      <span className="tile__sub">
        projects · <b>{liveCount} live</b>
      </span>
    </a>

    <a href="#certifications" className="tile tile--count tilt spot">
      <span className="tile__big"><CountUp to={certificates.length} start={ready} /></span>
      <span className="tile__sub">
        certifications · <b>NPTEL top 5%</b>
      </span>
    </a>
  </div>
  );
};

const Marquee = () => {
  const item = (t, dup) => (
    <li key={`${t.name}${dup ? '-d' : ''}`} aria-hidden={dup || undefined}>
      {t.icon ? (
        <img
          src={t.icon}
          alt=""
          className={t.invert ? 'is-invert' : ''}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      ) : (
        <span className="marquee__dot" aria-hidden="true" />
      )}
      {t.name}
    </li>
  );
  return (
    <div className="marquee" aria-label="Technologies I use">
      <ul className="marquee__track">
        {techStrip.map((t) => item(t))}
        {techStrip.map((t) => item(t, true))}
      </ul>
    </div>
  );
};

const Hero = ({ ready }) => {
  const { role, rotating, rotateRole, settle } = useRole();
  const ref = useRef(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio > 0.35), {
      threshold: [0, 0.35, 1],
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  // Hold the current role as soon as the visitor scrolls, taps or types,
  // so the site never changes colour while someone is reading.
  useEffect(() => {
    if (!ready || !rotating) return undefined;
    if (window.scrollY > 8 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      settle();
      return undefined;
    }
    const events = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'];
    events.forEach((e) => window.addEventListener(e, settle, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, settle));
  }, [ready, rotating, settle]);

  // Cycle through the role lenses until then (only while the hero is on screen).
  useEffect(() => {
    if (!ready || !rotating || !inView) return undefined;
    const t = setTimeout(() => {
      const i = roles.findIndex((r) => r.id === role.id);
      rotateRole(roles[(i + 1) % roles.length].id);
    }, ROTATE_MS);
    return () => clearTimeout(t);
  }, [ready, rotating, inView, role.id, rotateRole]);

  return (
    <section ref={ref} className={`hero ${ready ? 'is-ready' : ''} ${inView ? '' : 'is-paused'}`} id="top">
      <div className="hero__fade" aria-hidden="true" />
      <div className="container hero__grid">
        <div className="hero__copy">
          <p className="hero__status intro" style={{ '--i': 0 }}>
            <span className="pulse" aria-hidden="true" />
            {profile.status}
          </p>

          <div className="intro" style={{ '--i': 1 }}>
            <RoleSwitch />
          </div>

          <p className="hero__name intro" style={{ '--i': 2 }}>
            {profile.name} — <span key={role.id} className="swap">{role.title}</span>
          </p>
          <h1 className="hero__title intro" style={{ '--i': 2 }}>
            <span key={role.id} className="swap">
              {role.headline[0]}
              <em>{role.headline[1]}</em>
              {role.headline[2]}
            </span>
          </h1>
          <p className="hero__lede intro" style={{ '--i': 3 }}>
            <span key={role.id} className="swap">{role.summary}</span>
          </p>

          <ul className="hero__stack intro" style={{ '--i': 3 }} key={`stack-${role.id}`}>
            {role.stack.map((s, i) => (
              <li key={s} style={{ '--k': i }}>{s}</li>
            ))}
          </ul>

          <div className="hero__actions intro" style={{ '--i': 4 }}>
            <a href="#projects" className="btn btn--primary">
              See {role.label} projects <ArrowDown width={16} height={16} />
            </a>
            <a href={cv} download="Shravankumar-Patel-Resume.pdf" className="btn btn--ghost">
              <Download width={16} height={16} /> Résumé
            </a>
            <a href={profile.github} target="_blank" rel="noopener noreferrer" className="btn btn--ghost btn--icon" aria-label="GitHub">
              GitHub <ArrowUpRight width={14} height={14} />
            </a>
          </div>
        </div>

        <div className="intro" style={{ '--i': 3 }}>
          <Bento ready={ready} />
        </div>
      </div>

      <div className="intro" style={{ '--i': 6 }}>
        <Marquee />
      </div>
    </section>
  );
};

export default Hero;
