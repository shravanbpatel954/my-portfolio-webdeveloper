import React, { useRef, useState } from 'react';
import {
  profile,
  about,
  experience,
  now,
  roles,
  achievements,
  hackathonGallery,
  certificates,
  education,
} from '../data/content';
import { ArrowUpRight, Download, GitHub, LinkedIn, WhatsApp } from './Icons';
import Lightbox from './Lightbox';
const cv = `${process.env.PUBLIC_URL}/resume.pdf`;

const accentOf = (id) => roles.find((r) => r.id === id)?.accent;

const Head = ({ index, kicker, title, intro }) => (
  <div className="section-head reveal">
    <p className="kicker"><span>{index}</span> {kicker}</p>
    <h2 className="section-title">{title}</h2>
    {intro && <p className="section-intro">{intro}</p>}
  </div>
);

/* --------------------------------------------------- About + Experience */

export const About = () => (
  <section className="section" id="about">
    <div className="container about">
      <div className="about__left">
        <Head index="01" kicker="About" title="I build AI that’s ready to use." />
        <div className="about__text reveal">
          {about.paragraphs.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
        <dl className="about__facts reveal">
          {about.facts.map((f) => (
            <div key={f.k}>
              <dt>{f.k}</dt>
              <dd>{f.v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="about__right reveal">
        <p className="label">Experience</p>
        <ol className="xp">
          {experience.map((x) => (
            <li
              key={x.org}
              className={`xp__item spot ${x.current ? 'is-current' : ''}`}
              style={{ '--xc': accentOf(x.roles[0]) }}
            >
              <span className="xp__dot" aria-hidden="true" />
              <div className="xp__head">
                <h3>{x.title}</h3>
                {x.current && (
                  <span className="badge badge--live xp__now">
                    <i className="xp__live" aria-hidden="true" /> Current
                  </span>
                )}
              </div>
              <p className="xp__org">
                {x.org} · <span>{x.place}</span>
              </p>
              <p className="xp__period">{x.period}</p>
              <ul>
                {x.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              <div className="xp__roles">
                {x.roles.map((r) => (
                  <span key={r} style={{ '--c': accentOf(r) }}>{roles.find((o) => o.id === r).label}</span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
    <div className="container">
      <ul className="now">
        {now.map((n, i) => (
          <li key={n.k} className="now__card tilt spot reveal" style={{ '--c': accentOf(n.role), '--d': `${i * 80}ms` }}>
            <span className="now__k">{n.k}</span>
            <span className="now__glyph" aria-hidden="true">{n.glyph}</span>
            <strong>{n.title}</strong>
            <span className="now__body">{n.body}</span>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

/* --------------------------------------------------------- Achievements */

export const Achievements = () => {
  const [gallery, setGallery] = useState(null);
  const [cert, setCert] = useState(null);
  const railRef = useRef(null);
  const certImages = certificates.filter((c) => c.src);
  const certItems = certImages.map((c) => ({
    src: c.src,
    title: c.title,
    caption: [c.issuer, c.detail, c.date].filter(Boolean).join(' · '),
  }));

  return (
    <section className="section" id="achievements">
      <div className="container">
        <Head index="04" kicker="Achievements" title="Proof, not adjectives." />

        <div className="ach">
          {achievements.map((a) => {
            const inner = (
              <>
                {a.image && <img className="ach__bg" src={a.image} alt="" loading="lazy" />}
                <span className="ach__shade" aria-hidden="true" />
                <span className={`badge badge--${a.tone}`}>{a.kicker}</span>
                <span className="ach__stat">{a.stat}</span>
                <span className="ach__title">{a.title}</span>
                <span className="ach__body">{a.body}</span>
                <span className="ach__cta">
                  {a.cta || (a.gallery ? 'View photos' : a.href ? 'Open profile' : 'View certificate')}
                  <ArrowUpRight width={14} height={14} />
                </span>
              </>
            );
            if (a.href) {
              return (
                <a key={a.id} href={a.href} target="_blank" rel="noopener noreferrer" className={`ach__card ach__card--${a.id} tilt spot reveal`}>
                  {inner}
                </a>
              );
            }
            const idx = a.gallery ? 0 : hackathonGallery.findIndex((g) => g.src === a.image);
            return (
              <button key={a.id} type="button" className={`ach__card ach__card--${a.id} tilt spot reveal`} onClick={() => setGallery(idx)}>
                {inner}
              </button>
            );
          })}
        </div>

        <div className="certs" id="certifications">
          <div className="certs__head reveal">
            <p className="label">Certifications · {certificates.length}</p>
            <div className="certs__nav">
              <button type="button" aria-label="Previous certificates" onClick={() => railRef.current?.scrollBy({ left: -500, behavior: 'smooth' })}>←</button>
              <button type="button" aria-label="Next certificates" onClick={() => railRef.current?.scrollBy({ left: 500, behavior: 'smooth' })}>→</button>
            </div>
          </div>
          <ul className="certs__rail" ref={railRef}>
            {certificates.map((c) => {
              const imgIdx = certImages.indexOf(c);
              const body = (
                <>
                  <span className="cert__thumb" style={{ '--c': accentOf(c.role) }}>
                    {c.src ? <img src={c.src} alt="" loading="lazy" /> : <span className="cert__seal">{c.issuer.split(' ')[0]}</span>}
                  </span>
                  <span className="cert__body">
                    <span className="cert__title">{c.title}</span>
                    <span className="cert__issuer">{c.issuer}</span>
                    {(c.detail || c.date) && (
                      <span className="cert__detail">{[c.detail, c.date].filter(Boolean).join(' · ')}</span>
                    )}
                    {c.credential && <span className="cert__id">ID {c.credential}</span>}
                  </span>
                </>
              );
              return (
                <li key={`${c.title}-${c.issuer}`}>
                  {c.src ? (
                    <button type="button" className="cert" onClick={() => setCert(imgIdx)} aria-label={`View certificate: ${c.title}`}>
                      {body}
                    </button>
                  ) : (
                    <div className="cert">{body}</div>
                  )}
                  {c.verify && (
                    <a
                      className="cert__verify"
                      href={c.verify}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Verify ${c.title} on ${c.issuer}`}
                    >
                      <span className="cert__tick" aria-hidden="true">✓</span> Verify
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <Lightbox items={hackathonGallery} index={gallery} onClose={() => setGallery(null)} onChange={setGallery} />
      <Lightbox items={certItems} index={cert} onClose={() => setCert(null)} onChange={setCert} />
    </section>
  );
};

/* ------------------------------------------------------------ Education */

export const Education = () => (
  <section className="section section--alt section--tight" id="education">
    <div className="container">
      <Head index="05" kicker="Education" title="Academic path." />
      <ol className="edu">
        {education.map((e) => (
          <li key={e.degree} className={`edu__card spot reveal ${e.current ? 'is-current' : ''}`}>
            <span className="edu__period">{e.period}</span>
            <h3>{e.degree}</h3>
            <p>{e.school}</p>
            {e.current && <span className="badge badge--live">In progress</span>}
          </li>
        ))}
      </ol>
    </div>
  </section>
);

/* -------------------------------------------------------------- Contact */

const CopyEmail = () => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
    } catch (e) {
      const t = document.createElement('textarea');
      t.value = profile.email;
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <>
      <button type="button" className={`copy ${copied ? 'is-copied' : ''}`} onClick={copy}>
        {copied ? '✓ Copied' : 'Copy email'}
      </button>
      <span className={`toast ${copied ? 'is-shown' : ''}`} role="status" aria-live="polite">
        {copied ? `${profile.email} copied to clipboard` : ''}
      </span>
    </>
  );
};

export const Contact = () => (
  <section className="section contact" id="contact">
    <div className="container">
      <p className="kicker reveal"><span>06</span> Contact</p>
      <h2 className="contact__title reveal">
        Hiring for AI/ML, DevOps or Full-Stack?
        <br />
        <span>Let’s talk.</span>
      </h2>
      <p className="contact__avail reveal">
        <span className="pulse" aria-hidden="true" /> {profile.status} · based in Navi Mumbai, India
      </p>
      <div className="contact__row reveal">
        <a className="contact__email" href={`mailto:${profile.email}`}>
          {profile.email} <ArrowUpRight width={28} height={28} />
        </a>
        <CopyEmail />
      </div>
      <div className="contact__links reveal">
        <a href={profile.linkedin} target="_blank" rel="noopener noreferrer"><LinkedIn /> LinkedIn</a>
        <a href={profile.github} target="_blank" rel="noopener noreferrer"><GitHub /> GitHub</a>
        <a href={profile.unstop} target="_blank" rel="noopener noreferrer"><span className="un">un</span> Unstop</a>
        <a href={profile.whatsapp} target="_blank" rel="noopener noreferrer"><WhatsApp /> WhatsApp</a>
        <a href={cv} download="Shravankumar-Patel-Resume.pdf"><Download /> Résumé (PDF)</a>
      </div>
    </div>
  </section>
);

export const Footer = () => (
  <footer className="footer">
    <div className="container footer__grid">
      <div className="footer__brand">
        <a href="#top" className="footer__logo"><span>SP</span> {profile.name}</a>
        <p>Shravankumar (Shravan) Patel — AI/ML engineer, DevOps and full-stack developer building document-AI, cloud deploys and full-stack products from Navi Mumbai, India.</p>
      </div>
      <nav className="footer__col" aria-label="Footer">
        <p className="label">Explore</p>
        <a href="#about">About</a>
        <a href="#projects">Projects</a>
        <a href="#skills">Skills</a>
        <a href="#achievements">Achievements</a>
        <a href="#contact">Contact</a>
        <a href="/projects/">All project pages</a>
      </nav>
      <div className="footer__col">
        <p className="label">Elsewhere</p>
        <a href={profile.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
        <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
        <a href={profile.unstop} target="_blank" rel="noopener noreferrer">Unstop ↗</a>
        <a href={cv} download="Shravankumar-Patel-Resume.pdf">Résumé PDF ↓</a>
      </div>
    </div>
    <div className="container footer__bar">
      <span>© {new Date().getFullYear()} {profile.name}</span>
      <span className="muted">Designed & built with React · updated Dec 2026</span>
      <a href="#top">Back to top ↑</a>
    </div>
  </footer>
);
