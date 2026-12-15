/*
 * SEO / GEO generator — runs automatically before every build (npm "prebuild").
 *
 * Reads src/data/content.js (the single source of truth) and writes the
 * crawler-facing files, so search engines and AI crawlers that don't run
 * JavaScript still see everything about you:
 *
 *   public/index.html            full text profile inside #root (React replaces it on load)
 *   public/projects/index.html   all projects on one static page
 *   public/projects/<id>/        one static, indexable page per project
 *   public/sitemap.xml           every URL above, dated today
 *   public/llms-full.txt         complete profile in plain text for LLMs
 *
 * Run by hand with:  node scripts/seo.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const PUB = path.join(ROOT, 'public');
const SITE = 'https://shravankumar.co.in';
// local date (not UTC), so a late-night build in India gets the right day
const TODAY = (() => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
})();

// Name spellings people may search for. Used in metadata only.
const NAMES = [
  'Shravankumar Patel',
  'Shravan Patel',
  'Shravan Kumar Patel',
  'Shravankumar B. Patel',
  'Shravan B. Patel',
  'Shravankumar Bhavrlal Patel',
  'Shravanakumar Patel',
  'Shrawankumar Patel',
  'Shrawan Patel',
  'Shravan',
  'Shravankumar',
];
const DISPLAY = 'Shravankumar (Shravan) Patel';

/* ---------------------------------------------------------- load content */
function loadContent() {
  let src = fs.readFileSync(path.join(ROOT, 'src/data/content.js'), 'utf8');
  const names = [];
  src = src.replace(/export const (\w+)/g, (_, n) => {
    names.push(n);
    return `const ${n}`;
  });
  src += `\nmodule.exports = { ${names.join(', ')} };`;
  const mod = { exports: {} };
  // images become their file name; the static pages don't need them
  const fakeRequire = (p) => path.basename(p);
  vm.runInNewContext(src, { module: mod, exports: mod.exports, require: fakeRequire });
  return mod.exports;
}

/* -------------------------------------------------------------- helpers */
const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const roleLabel = { ai: 'AI/ML', devops: 'DevOps & Cloud', fullstack: 'Full-Stack' };
const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
const write = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

function linkList(links = {}) {
  const out = [];
  if (links.live) out.push(`<a href="${esc(links.live)}">Live demo</a>`);
  if (links.repo) out.push(`<a href="${esc(links.repo)}">Source code (GitHub)</a>`);
  if (links.apk) out.push(`<a href="${esc(links.apk)}">Android APK</a>`);
  return out.join(' · ');
}

const STYLE = `
:root{color-scheme:dark}
body{margin:0;background:#0b0c0e;color:#e9eaee;font:16px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:820px;margin:0 auto;padding:48px 22px 80px}
a{color:#c8f169}
h1{font-size:clamp(28px,5vw,42px);line-height:1.1;letter-spacing:-.02em;margin:10px 0 8px}
h2{font-size:21px;margin:40px 0 10px;letter-spacing:-.01em}
h3{font-size:17px;margin:22px 0 4px}
.k{font:12px ui-monospace,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;color:#c8f169}
.m{color:#9a9ca5}
.chips{display:flex;flex-wrap:wrap;gap:6px;padding:0;list-style:none}
.chips li{font:12.5px ui-monospace,Consolas,monospace;padding:3px 9px;border:1px solid #2a2c33;border-radius:7px;color:#c9cad1}
.flow{font:13px ui-monospace,Consolas,monospace;color:#c9cad1}
.card{border:1px solid #23252b;border-radius:14px;padding:16px 18px;margin:10px 0;background:#121317}
nav.top{display:flex;justify-content:space-between;gap:12px;font-size:14px}
footer{margin-top:56px;padding-top:18px;border-top:1px solid #23252b;font-size:14px;color:#9a9ca5}
`;

function page({ title, description, url, body, jsonld }) {
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="author" content="Shravankumar B. Patel" />
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large" />
<link rel="canonical" href="${url}" />
<link rel="icon" href="/favicon.ico" />
<meta name="theme-color" content="#0b0c0e" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${url}" />
<meta property="og:site_name" content="${DISPLAY}" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta name="twitter:card" content="summary_large_image" />
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
<style>${STYLE}</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
}

const personRef = { '@id': `${SITE}/#person` };

/* --------------------------------------------------------- project pages */
function projectPage(p, all) {
  const url = `${SITE}/projects/${p.id}/`;
  const title = clip(`${p.title} — ${p.tagline} | ${DISPLAY}`, 70);
  const description = clip(`${p.title} by Shravan Patel: ${p.summary}`, 158);
  const others = all.filter((o) => o.id !== p.id);
  const body = `
<nav class="top"><a href="/">← ${DISPLAY} — portfolio</a><a href="/projects/">All projects</a></nav>
<p class="k" style="margin-top:36px">${esc((p.roles || []).map((r) => roleLabel[r]).join(' · '))} project${p.badge ? ` · ${esc(p.badge)}` : ''}</p>
<h1>${esc(p.title)} — ${esc(p.tagline)}</h1>
<p class="m">Built by <a href="/">Shravankumar (Shravan) Patel</a>${p.myRole ? `, ${esc(p.myRole)}` : ''}${p.period ? ` · ${esc(p.period)}` : ''}</p>
<p>${esc(p.summary)}</p>
${p.problem ? `<h2>The problem</h2><p>${esc(p.problem)}</p>` : ''}
${p.pipeline ? `<h2>How it works</h2><p class="flow">${p.pipeline.map(esc).join(' → ')}</p>` : ''}
${p.highlights ? `<h2>Highlights</h2><ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
${p.stack ? `<h2>Tech stack</h2><ul class="chips">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
${linkList(p.links) ? `<h2>Links</h2><p>${linkList(p.links)}</p>` : ''}
${p.links && p.links.note ? `<p class="m">${esc(p.links.note)}</p>` : ''}
<h2>More projects by Shravan Patel</h2>
<ul>${others.map((o) => `<li><a href="/projects/${o.id}/">${esc(o.title)}</a> — ${esc(o.tagline)}</li>`).join('')}</ul>
<footer>© ${new Date().getFullYear()} Shravankumar (Shravan) Patel · AI/ML engineer, DevOps &amp; full-stack developer · Navi Mumbai, India · <a href="/">shravankumar.co.in</a></footer>`;
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': p.links && p.links.repo ? 'SoftwareSourceCode' : 'CreativeWork',
        '@id': `${url}#project`,
        name: p.title,
        alternativeHeadline: p.tagline,
        description: p.problem || p.summary,
        url,
        author: personRef,
        creator: personRef,
        keywords: (p.stack || []).join(', '),
        ...(p.links && p.links.repo ? { codeRepository: p.links.repo } : {}),
        ...(p.links && p.links.live ? { sameAs: p.links.live } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: DISPLAY, item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Projects', item: `${SITE}/projects/` },
          { '@type': 'ListItem', position: 3, name: p.title, item: url },
        ],
      },
    ],
  };
  return page({ title, description, url, body, jsonld });
}

function projectsIndex(projects) {
  const url = `${SITE}/projects/`;
  const body = `
<nav class="top"><a href="/">← ${DISPLAY} — portfolio</a><a href="/resume.pdf">Résumé (PDF)</a></nav>
<p class="k" style="margin-top:36px">Projects · ${projects.length}</p>
<h1>Projects by Shravankumar (Shravan) Patel</h1>
<p class="m">AI/ML, DevOps &amp; cloud, and full-stack work — ${projects.filter((p) => p.links && p.links.live).length} live in production.</p>
${projects
  .map(
    (p) => `<div class="card"><h3><a href="/projects/${p.id}/">${esc(p.title)}</a> — ${esc(p.tagline)}</h3>
<p>${esc(p.summary)}</p><p class="m">${(p.stack || []).map(esc).join(' · ')}</p></div>`
  )
  .join('\n')}
<footer>© ${new Date().getFullYear()} Shravankumar (Shravan) Patel · <a href="/">shravankumar.co.in</a></footer>`;
  const jsonld = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Projects by ${DISPLAY}`,
    url,
    author: personRef,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: projects.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE}/projects/${p.id}/`,
        name: p.title,
      })),
    },
  };
  return page({
    title: `Projects — ${DISPLAY}`,
    description: clip(
      `${projects.length} projects by Shravan Patel: RAG and document-AI, AWS and Docker deployments, React/Node and mobile apps.`,
      158
    ),
    url,
    body,
    jsonld,
  });
}

/* ------------------------------------------- static profile in index.html */
function staticProfile(c) {
  const { profile, about, experience, projects, skillGroups, achievements, certificates, education } = c;
  const L = [];
  L.push(`<main id="static-profile" style="font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 18px;color:#e9eaee;line-height:1.6">`);
  L.push(`<h1>${DISPLAY} — AI/ML Engineer, DevOps &amp; Full-Stack Developer</h1>`);
  L.push(`<p>${esc(profile.location)} · ${esc(profile.current)} · MCA, BVIMIT · ${esc(profile.status)}</p>`);
  L.push(`<p>Also known as Shravan Patel, Shravan Kumar Patel and Shravankumar B. Patel.</p>`);
  about.paragraphs.forEach((t) => L.push(`<p>${esc(t)}</p>`));
  L.push(`<h2>Experience</h2><ul>`);
  experience.forEach((x) =>
    L.push(`<li><strong>${esc(x.title)}</strong> — ${esc(x.org)}, ${esc(x.place)} (${esc(x.period)}). ${x.points.map(esc).join(' ')}</li>`)
  );
  L.push(`</ul><h2>Projects</h2><ul>`);
  projects.forEach((p) =>
    L.push(`<li><a href="/projects/${p.id}/"><strong>${esc(p.title)}</strong></a> — ${esc(p.tagline)}. ${esc(p.summary)} <em>${(p.stack || []).map(esc).join(', ')}</em></li>`)
  );
  L.push(`</ul><h2>Skills</h2><ul>`);
  skillGroups.forEach((g) => L.push(`<li><strong>${esc(g.title)}</strong>: ${g.items.map((i) => esc(i.n)).join(', ')}</li>`));
  L.push(`</ul><h2>Achievements</h2><ul>`);
  achievements.forEach((a) => L.push(`<li><strong>${esc(a.title)}</strong> — ${esc(a.body)}</li>`));
  L.push(`</ul><h2>Certifications</h2><ul>`);
  certificates.forEach((x) => L.push(`<li>${esc(x.title)} — ${esc(x.issuer)}${x.detail ? ` (${esc(x.detail)})` : ''}${x.date ? `, ${esc(x.date)}` : ''}</li>`));
  L.push(`</ul><h2>Education</h2><ul>`);
  education.forEach((e) => L.push(`<li>${esc(e.degree)} — ${esc(e.school)} (${esc(e.period)})</li>`));
  L.push(`</ul><h2>Contact</h2>`);
  L.push(
    `<p><a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a> · <a href="${profile.github}">GitHub</a> · <a href="${profile.linkedin}">LinkedIn</a> · <a href="${profile.unstop}">Unstop</a> · <a href="/resume.pdf">Résumé (PDF)</a> · <a href="/projects/">All projects</a></p>`
  );
  L.push(`</main>`);
  return L.map((l) => `      ${l}`).join('\n');
}

function updateIndex(c) {
  const file = path.join(PUB, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  const start = '<!-- seo:profile:start -->';
  const end = '<!-- seo:profile:end -->';
  const block = `${start}\n${staticProfile(c)}\n      ${end}`;
  if (html.includes(start)) {
    html = html.replace(new RegExp(`${start}[\\s\\S]*?${end}`), block);
  } else {
    // first run: replace whatever static profile sits inside #root
    html = html.replace(/<div id="root">[\s\S]*?<\/main>\s*<\/div>/, `<div id="root">\n      ${block}\n    </div>`);
  }
  // keep every spelling in the structured data
  html = html.replace(/"alternateName": \[[^\]]*\]/, `"alternateName": ${JSON.stringify(NAMES)}`);
  fs.writeFileSync(file, html);
}

/* ------------------------------------------------------------- sitemap */
function sitemap(projects) {
  const u = (loc, freq, pri, extra = '') =>
    `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${freq}</changefreq>\n    <priority>${pri}</priority>${extra}\n  </url>`;
  const home = u(
    `${SITE}/`,
    'weekly',
    '1.0',
    `
    <xhtml:link rel="alternate" hreflang="en-IN" href="${SITE}/" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/" />
    <image:image>
      <image:loc>${SITE}/og-image.png</image:loc>
      <image:title>${DISPLAY} — AI/ML Engineer, DevOps and Full-Stack Developer, Navi Mumbai</image:title>
    </image:image>`
  );
  const rows = [
    home,
    u(`${SITE}/projects/`, 'monthly', '0.9'),
    ...projects.map((p) => u(`${SITE}/projects/${p.id}/`, 'monthly', p.featured ? '0.8' : '0.6')),
    u(`${SITE}/resume.pdf`, 'monthly', '0.8'),
    u(`${SITE}/llms.txt`, 'monthly', '0.5'),
    u(`${SITE}/llms-full.txt`, 'monthly', '0.5'),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${rows.join('\n')}
</urlset>
`;
}

/* -------------------------------------------------------- llms-full.txt */
function llmsFull(c) {
  const { profile, about, experience, projects, skillGroups, achievements, certificates, education } = c;
  const o = [];
  o.push(`# ${DISPLAY} — full profile`, '');
  o.push(`> AI/ML engineer, DevOps and full-stack developer in ${profile.location}. ${profile.current}. ${profile.status}.`, '');
  o.push(`Also known as: ${NAMES.join(', ')}.`, '');
  o.push(`Website: ${SITE}/ · Email: ${profile.email} · GitHub: ${profile.github} · LinkedIn: ${profile.linkedin} · Unstop: ${profile.unstop}`, '');
  o.push('## About', ...about.paragraphs, '');
  o.push('## Experience');
  experience.forEach((x) => o.push(`- ${x.title} — ${x.org}, ${x.place} (${x.period}): ${x.points.join(' ')}`));
  o.push('', '## Projects');
  projects.forEach((p) => {
    o.push('', `### ${p.title} — ${p.tagline}`);
    o.push(`Page: ${SITE}/projects/${p.id}/`);
    if (p.badge || p.period) o.push(`${[p.badge, p.period, p.myRole].filter(Boolean).join(' · ')}`);
    o.push(p.summary);
    if (p.problem) o.push(`Problem: ${p.problem}`);
    if (p.pipeline) o.push(`How it works: ${p.pipeline.join(' → ')}`);
    if (p.highlights) p.highlights.forEach((h) => o.push(`- ${h}`));
    if (p.stack) o.push(`Stack: ${p.stack.join(', ')}`);
    const l = p.links || {};
    ['live', 'repo', 'apk'].forEach((k) => l[k] && o.push(`${k === 'repo' ? 'Code' : k === 'live' ? 'Live' : 'APK'}: ${l[k]}`));
  });
  o.push('', '## Skills');
  skillGroups.forEach((g) => o.push(`- ${g.title}: ${g.items.map((i) => i.n).join(', ')}`));
  o.push('', '## Achievements');
  achievements.forEach((a) => o.push(`- ${a.title}: ${a.body}`));
  o.push('', '## Certifications');
  certificates.forEach((x) => o.push(`- ${x.title} — ${x.issuer}${x.detail ? ` (${x.detail})` : ''}${x.date ? `, ${x.date}` : ''}`));
  o.push('', '## Education');
  education.forEach((e) => o.push(`- ${e.degree} — ${e.school} (${e.period})`));
  return `${o.join('\n')}\n`;
}

/* ---------------------------------------------------------------- run */
const c = loadContent();
const projects = c.projects;

fs.rmSync(path.join(PUB, 'projects'), { recursive: true, force: true });
write(path.join(PUB, 'projects/index.html'), projectsIndex(projects));
projects.forEach((p) => write(path.join(PUB, `projects/${p.id}/index.html`), projectPage(p, projects)));
write(path.join(PUB, 'sitemap.xml'), sitemap(projects));
write(path.join(PUB, 'llms-full.txt'), llmsFull(c));
updateIndex(c);

console.log(`seo: ${projects.length} project pages, sitemap with ${projects.length + 5} URLs, llms-full.txt, index.html profile — ${TODAY}`);
