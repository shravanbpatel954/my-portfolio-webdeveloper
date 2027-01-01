// Answers for the chat assistant, worked out in the browser from content.js.
// There is no server, API key or language model: a question is matched to the facts
// on this site, and every answer names the section it came from. If a fact isn't in
// content.js the assistant says so, so keep new facts there rather than here.
import { achievements, certificates, education, experience, profile, projects, skillGroups } from './content';

const RESUME = `${process.env.PUBLIC_URL}/resume.pdf`;

/* ------------------------------------------------------------------ text */
const clean = (s) =>
  ` ${s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’']/g, '')
    .replace(/[^a-z0-9+#]+/g, ' ')
    .trim()} `;

const squash = (s) => clean(s).replace(/ /g, '');
const has = (q, term) => q.includes(clean(term));
const any = (q, terms) => terms.some((t) => has(q, t));

// One typo is forgiven in words of five letters or more, two from nine.
const near = (a, b) => {
  const max = b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0;
  if (a === b) return true;
  if (!max || a[0] !== b[0] || Math.abs(a.length - b.length) > max) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length] <= max;
};

const list = (items) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/* -------------------------------------------------------------- building blocks */
const SRC = {
  about: { label: 'About', href: '#about' },
  projects: { label: 'Projects', href: '#projects' },
  skills: { label: 'Skills', href: '#skills' },
  achievements: { label: 'Achievements', href: '#achievements' },
  certs: { label: 'Certifications', href: '#certifications' },
  education: { label: 'Education', href: '#education' },
  contact: { label: 'Contact', href: '#contact' },
};
const ACT = {
  resume: { label: 'Résumé (PDF)', href: RESUME, download: 'Shravankumar-Patel-Resume.pdf' },
  email: { label: 'Email', href: `mailto:${profile.email}` },
  whatsapp: { label: 'WhatsApp', href: profile.whatsapp },
  linkedin: { label: 'LinkedIn', href: profile.linkedin },
  github: { label: 'GitHub', href: profile.github },
  unstop: { label: 'Unstop', href: profile.unstop },
};

export const STARTERS = [
  'What is Shravan working on now?',
  'Show me the strongest projects',
  'Which projects use AWS?',
  'How do I get in touch?',
];

const ranked = [...projects].sort((a, b) => (a.featured || 99) - (b.featured || 99));
const row = (p) => ({ id: p.id, title: p.title, note: p.tagline, href: `/projects/${p.id}/` });
const projectLinks = (p) => [
  p.links.live && { label: 'Open live site', href: p.links.live },
  p.links.repo && { label: 'Source code', href: p.links.repo },
  p.links.apk && { label: 'Android APK', href: p.links.apk },
].filter(Boolean);

/* -------------------------------------------------------------- projects */
const ALIASES = {
  dupsense: ['duplicate detection', 'dup sense'],
  cloudats: ['cloud ats', 'resume screener', 'applicant tracking'],
  sentinelai: ['sentinel', 'sentinel ai', 'fraud detection', 'phishing'],
  cargoloop: ['cargo loop', 'logistics', 'trucks'],
  mindguard: ['mind guard', 'mental health'],
  realtorbazar: ['realtor bazar', 'realtor bazaar', 'realtor', 'real estate', 'property'],
  studybuddy: ['study buddy'],
  veloop: ['giveaway'],
  'mu-inventory': ['inventory', 'mumbai university', 'university of mumbai'],
  prepa: ['interview practice', 'interview prep'],
  typesprint: ['type sprint', 'speed typing'],
  tablebooking: ['table booking', 'resro', 'restaurant'],
  nexus: ['helpdesk', 'ticketing'],
  crwa: ['creative recycle', 'recycling'],
  lakshwear: ['laksh wear', 'clothing'],
};

const findProjects = (q) => {
  const words = q.trim().split(' ');
  return ranked.filter((p) => {
    const first = squash(p.title.split(' ')[0]);
    if (any(q, [p.title, ...(ALIASES[p.id] || [])]) || words.includes(squash(p.id))) return true;
    // short names must match exactly; longer ones forgive a typo
    return first.length >= 6 ? words.some((w) => near(w, squash(p.title)) || near(w, first)) : words.includes(first) && first !== 'mu';
  });
};

const projectAnswer = (p, q) => {
  const base = { source: SRC.projects, projects: [row(p)], topic: p.id, actions: projectLinks(p) };
  const name = p.title;
  if (any(q, ['stack', 'tech', 'technology', 'technologies', 'tools', 'built with', 'language', 'languages'])) {
    return { ...base, text: [`${name} is built with ${list(p.stack)}.`], follow: [`How does ${name} work?`, 'Show me all projects'] };
  }
  if (any(q, ['link', 'links', 'demo', 'live', 'github', 'code', 'repo', 'source', 'url', 'apk', 'download', 'try', 'open'])) {
    const have = projectLinks(p).length > 0;
    return {
      ...base,
      text: [have ? `Here is where to find ${name}.` : `${name} has no public link.`, p.note, p.links.live && /onrender/.test(p.links.live) ? 'It runs on free hosting, so the first load can take up to a minute.' : ''],
      follow: [`What is ${name} built with?`, `How does ${name} work?`],
    };
  }
  if (any(q, ['how', 'work', 'works', 'pipeline', 'architecture', 'why', 'problem', 'solve', 'solves'])) {
    return { ...base, text: [p.problem, `How ${name} handles it, in order:`], steps: p.pipeline, follow: [`What is ${name} built with?`, 'Show me all projects'] };
  }
  if (any(q, ['role', 'did', 'contribution', 'responsible', 'when'])) {
    return { ...base, text: [`Shravan’s role on ${name}: ${p.myRole}. Period: ${p.period}.`], points: p.highlights, follow: [`How does ${name} work?`] };
  }
  return {
    ...base,
    text: [p.summary, `Role: ${p.myRole} · ${p.period}`],
    points: p.highlights,
    follow: [`How does ${name} work?`, `What is ${name} built with?`],
  };
};

/* ---------------------------------------------------------------- skills */
const SYNONYMS = {
  'AWS EC2': ['aws', 'amazon web services', 'ec2'],
  'Node.js': ['node', 'nodejs', 'node js', 'backend'],
  React: ['react', 'reactjs', 'react js', 'frontend', 'front end'],
  'React Native': ['react native', 'mobile', 'android'],
  MongoDB: ['mongo', 'mongodb', 'nosql'],
  PostgreSQL: ['postgres', 'postgresql'],
  MySQL: ['mysql', 'sql'],
  'Socket.IO': ['socket io', 'socketio', 'websocket', 'websockets', 'real time', 'realtime'],
  'CI/CD': ['ci cd', 'cicd', 'github actions', 'pipelines'],
  'Local LLMs': ['llm', 'llms', 'local llm', 'ollama', 'large language model', 'large language models'],
  'Gemini API': ['gemini'],
  'AI Agents': ['agent', 'agents', 'agentic'],
  RAG: ['rag', 'retrieval augmented generation', 'vector search', 'semantic search', 'embeddings'],
  'ML models': ['isolation forest', 'bayesian'],
  Express: ['express', 'expressjs'],
  'Spring Boot': ['spring', 'spring boot', 'springboot'],
  JavaScript: ['javascript', 'js'],
  'JWT auth': ['jwt'],
  OCR: ['ocr', 'document ai', 'text extraction'],
};
const skills = skillGroups.flatMap((g) => g.items.map((i) => ({ ...i, group: g })));
const NOT_LISTED = ['kubernetes', 'k8s', 'terraform', 'ansible', 'jenkins', 'angular', 'vue', 'svelte', 'django', 'flask', 'laravel', 'php', 'ruby', 'rust', 'golang', 'kotlin', 'swift', 'flutter', 'dart', 'c++', 'c#', 'tensorflow', 'azure', 'gcp', 'google cloud', 'graphql', 'redis', 'kafka', 'langchain', 'pinecone', 'nextjs', 'next js', 'typescript', 'tableau', 'power bi', 'hadoop', 'spark', 'salesforce', 'wordpress'];

const findSkill = (q) => {
  const hits = skills.filter((s) => any(q, [s.n, ...(SYNONYMS[s.n] || [])]));
  // the longest name wins, so "React Native" beats "React"
  hits.sort((a, b) => b.n.length - a.n.length);
  if (hits.length) return any(q, ['mobile', 'android', 'native']) ? hits.find((h) => h.n === 'React Native') || hits[0] : hits[0];
  const words = q.trim().split(' ');
  return skills.find((s) => !s.n.includes(' ') && s.n.length >= 5 && words.some((w) => near(w, squash(s.n))));
};

const skillAnswer = (s, q) => {
  const terms = [s.n, ...(s.m || []), ...(SYNONYMS[s.n] || [])].map(clean);
  const used = ranked.filter((p) => {
    const hay = p.stack.map(clean);
    const facts = clean([p.summary, ...p.pipeline, ...p.highlights].join(' '));
    return hay.some((h) => terms.includes(h)) || terms.some((t) => t.length > 5 && facts.includes(t));
  });
  const certs = certificates.filter((c) => terms.some((t) => t.length > 5 && clean(c.title).includes(t)));
  const name = s.n === 'AWS EC2' && has(q, 'aws') ? 'AWS' : s.n;
  return {
    source: used.length ? SRC.projects : SRC.skills,
    text: [
      used.length
        ? `Yes, ${name} is part of Shravan’s ${s.group.title} toolkit. ${used.length === 1 ? 'One project on this site uses it.' : `${used.length} projects on this site use it.`}`
        : `${name} is listed in Shravan’s ${s.group.title} toolkit. None of the project pages name it, so ask Shravan for specifics.`,
      certs.length ? `Related certificate: ${list(certs.map((c) => `${c.title} (${c.issuer})`))}.` : '',
    ],
    projects: used.slice(0, 5).map(row),
    follow: [`What else is in the ${s.group.title} toolkit?`, 'How do I get in touch?'],
  };
};

/* --------------------------------------------------------------- answers */
const roleIn = (q) => {
  if (any(q, ['ai', 'ml', 'machine learning', 'artificial intelligence', 'data science', 'deep learning', 'genai', 'generative ai'])) return 'ai';
  if (any(q, ['devops', 'devsecops', 'cloud', 'deployment', 'deploy', 'infrastructure'])) return 'devops';
  if (any(q, ['full stack', 'fullstack', 'web', 'mern', 'web development'])) return 'fullstack';
  return null;
};
const current = experience.find((x) => x.current) || experience[0];

const A = {
  hello: () => ({
    text: ['Hello. Ask about Shravan’s projects, skills, experience or how to get in touch.'],
    follow: STARTERS.slice(0, 3),
  }),
  thanks: () => ({ text: ['You’re welcome. If you’d like to talk to Shravan directly, email is the best place to start.'], actions: [ACT.email, ACT.resume] }),
  meta: () => ({
    text: [
      'This is a small search assistant, not Shravan and not a language model. It matches your question to the facts on this site and tells you which section each answer came from.',
      'It runs entirely in your browser, and your questions aren’t sent anywhere.',
    ],
    follow: STARTERS.slice(0, 3),
  }),
  who: () => ({
    text: [`Shravankumar (Shravan) Patel is an AI/ML engineer who also does DevOps and full-stack work, based in ${profile.location}.`, `Right now: ${current.title} at ${current.org}, alongside an MCA at BVIMIT.`],
    source: SRC.about,
    actions: [ACT.resume, ACT.linkedin],
    follow: ['Show me the strongest projects', 'What has Shravan won?'],
  }),
  now: () => ({
    text: [`Shravan is an ${current.title} at ${current.org}, ${current.place} (${current.period}).`],
    points: current.points,
    source: SRC.about,
    follow: ['What came before that?', 'Which projects use OCR?'],
  }),
  experience: () => ({
    text: [`${experience.length} roles are listed, newest first.`],
    facts: experience.map((x) => ({ k: x.period, v: x.title, s: `${x.org}, ${x.place}` })),
    source: SRC.about,
    actions: [ACT.resume],
    follow: ['Tell me about RealtorBazar', 'Tell me about the University of Mumbai system'],
  }),
  education: () => ({
    text: ['Shravan is studying for an MCA and holds a B.Sc. in Computer Science.'],
    facts: education.map((e) => ({ k: e.period, v: e.degree, s: e.school })),
    source: SRC.education,
    follow: ['Which certificates does Shravan have?'],
  }),
  certs: (q) => {
    const role = roleIn(q);
    const pick = certificates.filter((c) => !role || c.role === role);
    const g = role && skillGroups.find((x) => x.role === role);
    return {
      text: [`${pick.length} ${g ? `${g.title} ` : ''}certificates are on the site. Open the section to see the scans and verify links.`],
      facts: pick.map((c) => ({ k: c.date || '', v: c.title, s: [c.issuer, c.detail].filter(Boolean).join(' · ') })),
      source: SRC.certs,
      follow: ['What has Shravan won?'],
    };
  },
  wins: () => ({
    text: ['Hackathon results and rankings on the site:'],
    facts: achievements.map((a) => ({ k: a.stat, v: a.title, s: a.body })),
    source: SRC.achievements,
    actions: [ACT.unstop],
    follow: ['Tell me about DupSense', 'Tell me about CargoLoop'],
  }),
  unstop: () => {
    const a = achievements.find((x) => x.id === 'unstop');
    return { text: [`${a.title}. ${a.body}`], source: SRC.achievements, actions: [ACT.unstop], follow: ['What has Shravan won?'] };
  },
  projects: (q) => {
    const role = roleIn(q);
    const all = any(q, ['all', 'every', 'list', 'how many']);
    const live = any(q, ['live', 'production', 'deployed']);
    let pick = ranked.filter((p) => (!role || p.roles.includes(role)) && (!live || p.links.live));
    const total = pick.length;
    if (!all) pick = pick.slice(0, 6);
    const g = role && skillGroups.find((x) => x.role === role);
    const kind = [live && 'live', g && g.title].filter(Boolean).join(' ');
    return {
      text: [pick.length < total ? `${total} ${kind ? `${kind} ` : ''}projects are on the site. The ones to look at first:` : `All ${total} ${kind ? `${kind} ` : ''}projects:`],
      projects: pick.map(row),
      source: SRC.projects,
      actions: [{ label: 'All project pages', href: '/projects/' }],
      follow: [`How does ${pick[0].title} work?`, pick.length < total ? 'Show me all projects' : 'How do I get in touch?'],
    };
  },
  skills: (q) => {
    const role = roleIn(q);
    const groups = skillGroups.filter((g) => !role || g.role === role);
    return {
      text: [role ? groups[0].blurb : 'Shravan’s tools fall into three groups.'],
      facts: groups.map((g) => ({ k: g.title, v: g.items.map((i) => i.n).join(', ') })),
      source: SRC.skills,
      follow: role ? [`Show me ${groups[0].title} projects`] : ['Show me AI / ML projects', 'Which projects use Docker?'],
    };
  },
  contact: () => ({
    text: ['Email is the best place to start. Shravan is also on LinkedIn and WhatsApp.'],
    facts: [
      { k: 'Email', v: profile.email },
      { k: 'Phone', v: profile.phone },
      { k: 'Based in', v: profile.location },
    ],
    source: SRC.contact,
    actions: [ACT.email, ACT.linkedin, ACT.whatsapp],
  }),
  hire: () => ({
    text: [`${profile.status}. Shravan is currently ${current.title} at ${current.org} and studying for an MCA, so check start dates and notice period directly.`],
    source: SRC.contact,
    actions: [ACT.email, ACT.resume, ACT.linkedin],
    follow: ['Why should we hire Shravan?', 'Show me the strongest projects'],
  }),
  why: () => ({
    text: ['What the portfolio can back up:'],
    points: [
      `${achievements[0].title}: ${achievements[0].stat.replace(' / ', ' of ')} teams, with DupSense.`,
      `${projects.filter((p) => p.links.live).length} of ${projects.length} projects are live, including RealtorBazar for a property-broker client.`,
      'Work that covers the model, the app around it and the deployment.',
      `Currently doing document AI as an intern at ${current.org}.`,
    ],
    source: SRC.achievements,
    actions: [ACT.resume, ACT.email],
    follow: ['Show me the strongest projects', 'What has Shravan won?'],
  }),
  resume: () => ({ text: ['Here is the résumé as a PDF.'], source: SRC.contact, actions: [ACT.resume, ACT.linkedin], follow: ['Show me Shravan’s experience'] }),
  place: () => ({
    text: [`Shravan is based in ${profile.location}. The site doesn’t say anything about relocation or remote preferences, so that’s one to ask directly.`],
    source: SRC.about,
    actions: [ACT.email],
  }),
  links: () => ({ text: ['Shravan’s profiles:'], source: SRC.contact, actions: [ACT.github, ACT.linkedin, ACT.unstop] }),
  private: () => ({ text: ['That isn’t on the portfolio, so it’s one to ask Shravan directly.'], actions: [ACT.email, ACT.linkedin], follow: ['What is Shravan working on now?'] }),
  unknown: () => ({
    text: ['I couldn’t find that on this site. I can answer questions about projects, skills, experience, education, certificates and contact details.'],
    actions: [ACT.email],
    follow: STARTERS.slice(0, 3),
  }),
};

// First match wins, so specific topics sit above general ones.
const INTENTS = [
  ['private', ['salary', 'ctc', 'package', 'rate', 'rates', 'charge', 'notice period', 'age', 'married', 'girlfriend', 'religion', 'caste', 'address', 'birthday', 'date of birth']],
  ['meta', ['are you ai', 'are you an ai', 'are you a bot', 'are you human', 'are you real', 'are you shravan', 'who are you', 'what are you', 'chatgpt', 'how do you work', 'what can you do', 'help']],
  ['resume', ['resume', 'cv', 'curriculum vitae']],
  ['certs', ['certificate', 'certificates', 'certification', 'certifications', 'certified', 'nptel', 'course', 'courses', 'simplilearn', 'nasscom', 'internshala', 'devtown']],
  ['unstop', ['unstop', 'leaderboard', 'top 4', 'rank', 'ranking']],
  ['wins', ['hackathon', 'hackathons', 'award', 'awards', 'prize', 'won', 'win', 'wins', 'achievement', 'achievements', 'innov8', 'prasunex', 'competition', 'competitions']],
  ['why', ['why should', 'why hire', 'strength', 'strengths', 'good at', 'best at', 'stand out', 'what makes']],
  ['contact', ['contact', 'get in touch', 'reach', 'email', 'mail', 'phone', 'number', 'whatsapp', 'call', 'message', 'connect', 'talk to']],
  ['hire', ['hire', 'hiring', 'available', 'availability', 'open to', 'job', 'jobs', 'opportunity', 'freelance', 'looking for', 'join', 'vacancy', 'recruit', 'recruiter']],
  ['projects', ['project', 'projects', 'portfolio', 'built', 'build', 'builds', 'apps', 'case study', 'case studies', 'work samples']],
  ['now', ['working on', 'current', 'currently', 'right now', 'now', 'internship', 'intern', '9a', 'business connect', 'these days']],
  ['experience', ['experience', 'career', 'worked', 'work history', 'roles', 'before that', 'previous', 'companies', 'company', 'employment', 'years']],
  ['education', ['education', 'study', 'studying', 'studies', 'degree', 'college', 'university', 'school', 'mca', 'bsc', 'bvimit', 'ratnam', 'qualification', 'qualifications', 'graduate', 'graduated']],
  ['skills', ['skill', 'skills', 'stack', 'tech', 'technology', 'technologies', 'tools', 'toolkit', 'languages', 'frameworks', 'programming', 'know']],
  ['place', ['where', 'location', 'based', 'live in', 'city', 'relocate', 'remote', 'from']],
  ['links', ['github', 'linkedin', 'social', 'socials', 'profiles', 'links']],
  ['who', ['who is', 'who', 'about', 'introduce', 'introduction', 'bio', 'background', 'summary', 'tell me about shravan', 'yourself']],
  ['thanks', ['thanks', 'thank you', 'thank', 'great', 'cool', 'nice', 'awesome', 'bye', 'ok', 'okay']],
  ['hello', ['hi', 'hello', 'hey', 'hii', 'namaste', 'good morning', 'good evening', 'good afternoon', 'yo']],
];

const FOLLOW_ON = ['it', 'its', 'that', 'this', 'this one', 'that one', 'the code', 'the link', 'the demo', 'the stack'];

// `topic` is the project the conversation is on, so "what's its stack?" works.
export function ask(question, topic) {
  const q = clean(question);
  if (!q.trim()) return A.unknown();

  const found = findProjects(q);
  if (found.length === 1) return projectAnswer(found[0], q);
  if (found.length > 1) {
    return { text: [`${list(found.map((p) => p.title))}, side by side:`], facts: found.map((p) => ({ k: p.period, v: p.title, s: `${p.summary} Built with ${list(p.stack)}.` })), projects: found.map(row), source: SRC.projects };
  }

  const pronoun = q.trim().split(' ').length <= 9 && any(q, FOLLOW_ON) && !any(q, ['before that', 'shravan']);
  if (topic && pronoun) return projectAnswer(projects.find((p) => p.id === topic), q);

  const intents = (words) =>
    INTENTS.find(([, terms]) => any(q, terms) || (words && terms.some((t) => t.length >= 6 && !t.includes(' ') && words.some((w) => near(w, t)))));
  const exact = intents();
  const strong = exact && ['private', 'meta', 'resume', 'certs', 'unstop', 'wins', 'contact'].includes(exact[0]);
  if (strong) return A[exact[0]](q);

  const missing = NOT_LISTED.find((t) => has(q, t));
  const skill = findSkill(q);
  if (skill && !(exact && exact[0] === 'links')) return skillAnswer(skill, q);
  if (missing) {
    const raw = question.match(new RegExp(missing.replace(/[+]/g, '\\+').replace(' ', '[ .]?'), 'i'));
    return { text: [`${raw ? raw[0] : missing} isn’t listed on this portfolio. It’s worth asking Shravan directly.`], source: SRC.skills, actions: [ACT.email], follow: ['What is in the toolkit?', 'Show me the strongest projects'] };
  }

  const hit = exact || intents(q.trim().split(' '));
  const role = roleIn(q);
  if (role && (!hit || ['who', 'thanks', 'hello', 'experience'].includes(hit[0]))) return A.projects(q);
  return hit ? A[hit[0]](q) : A.unknown();
}

