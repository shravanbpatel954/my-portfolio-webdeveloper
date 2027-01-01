// Answers for the chat assistant, worked out in the browser from content.js.
// There is no server, API key or language model: a question is matched to the facts
// on this site, and every answer names the section it came from. If a fact isn't in
// content.js the assistant says so, so keep new facts there rather than here.
import { achievements, certificates, education, experience, now, profile, projects, skillGroups } from './content';

const RESUME = `${process.env.PUBLIC_URL}/resume.pdf`;

/* ------------------------------------------------------------------ text */
const clean = (s) =>
  ` ${s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’']/g, '')
    .replace(/[^a-z0-9+#]+/g, ' ')
    .trim()} `;

// Chat shorthand, and the Hindi words people mix into English, in plain words.
const SHORT = {
  u: 'you', ur: 'your', r: 'are', abt: 'about', wat: 'what', wht: 'what', whats: 'what is', wats: 'what is', whos: 'who is', wheres: 'where is',
  hows: 'how is', hes: 'he is', im: 'i am', pls: 'please', plz: 'please', nd: 'and', n: 'and', thx: 'thanks', thnx: 'thanks', thanx: 'thanks', ty: 'thanks',
  tysm: 'thanks', tq: 'thanks', gm: 'good morning', proj: 'project', projs: 'projects', exp: 'experience', yoe: 'years of experience', db: 'database',
  dbs: 'database', cert: 'certificate', certs: 'certificates', num: 'number', nmbr: 'number', edu: 'education', tech: 'technology', techs: 'technologies',
  dev: 'developer', devs: 'developers', uni: 'university', clg: 'college', qual: 'qualification', lang: 'languages', langs: 'languages', insta: 'instagram',
  kaun: 'who is', kon: 'who is', kahan: 'where', kaha: 'where', kidhar: 'where', kaise: 'how', batao: 'tell me', bata: 'tell me', bataye: 'tell me',
  kaam: 'work', naam: 'name', padhai: 'study', kitna: 'how much', kitne: 'how many', dikhao: 'show me', chahiye: 'need', hai: '', hain: '', ka: '', ki: '', ke: '',
  kya: 'what', aap: 'you', ho: 'are', paisa: 'price', paise: 'price', rehta: 'live', rehte: 'live', banaya: 'built', banaye: 'built', lerning: 'learning',
  ecommerce: 'commerce', healthcare: 'health', kare: '', karein: '', karu: '', bhai: '', bro: '', sir: '', mam: '', yaar: '',
};
const normalise = (text) => {
  const words = clean(text)
    .replace(/ kya (karta|karte|karti) /, ' what does he do ')
    .replace(/ (aap|tum) kaun ho /, ' who are you ')
    .replace(/ e commerce /, ' commerce ')
    .replace(/ (phone|mobile|contact|whatsapp|cell) no /, ' $1 number ')
    .trim()
    .split(' ')
    // "heyyy" and "okkk" read as "heyy" and "okk"
    .map((w) => w.replace(/([a-z])\1{2,}/g, '$1$1'))
    .map((w) => (Object.prototype.hasOwnProperty.call(SHORT, w) ? SHORT[w] : w));
  return ` ${words.filter(Boolean).join(' ')} `;
};

const squash = (s) => clean(s).replace(/ /g, '');
const has = (q, term) => q.includes(clean(term));
const any = (q, terms) => terms.some((t) => has(q, t));

// One typo is forgiven in words of five letters or more, two from nine.
const near = (a, b) => {
  const max = b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0;
  if (a === b) return true;
  if (!max || a[0] !== b[0] || Math.abs(a.length - b.length) > max) return false;
  const d = [Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i += 1) {
    d[i] = [i];
    for (let j = 1; j <= b.length; j += 1) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // two swapped letters ("porject") count as one typo
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length] <= max;
};

// Words that carry no topic of their own. What is left is what the question is about.
const FILLER = new Set(
  `a an the is are was were be been am do does did done doing have has had can could will would should may i me my we us our to of in on at for with and or but so if
  what which who whom when where why how tell show give list explain describe about please some any all more his him he she her they them their this that it its there
  get let know want need like just also really very much many info information detail details intro ok okay yes from by as not you your yourself shravan shravans
  shravankumar shravankumars shrawan shravana kumar patel guy person candidate developer engineer man sir see find look use used uses using ever good well skilled familiar
  experience experienced worked work working something anything everything thing things say says said think then than hey hi hello exactly actually lot bit site website page portfolio related regarding mention mentions`.split(/\s+/)
);
const topicWords = (q) => q.trim().split(' ').filter((w) => w.length > 1 && !FILLER.has(w));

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
  dupsense: ['duplicate detection', 'dup sense', 'dup', 'duplicates'],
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
  // a known technology is never a misspelled project (TypeScript, TypeSprint)
  const words = q.trim().split(' ').filter((w) => !NOT_LISTED.includes(w));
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
  if (any(q, ['stack', 'tech', 'technology', 'technologies', 'tools', 'built with', 'made with', 'built using', 'framework', 'language', 'languages', 'database'])) {
    return { ...base, text: [`${name} is built with ${list(p.stack)}.`], follow: [`How does ${name} work?`, 'Show me all projects'] };
  }
  if (any(q, ['link', 'links', 'demo', 'live', 'github', 'code', 'repo', 'source', 'url', 'apk', 'download', 'try', 'open', 'run', 'install', 'use it'])) {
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
  if (any(q, ['role', 'did', 'contribution', 'responsible', 'when', 'team', 'who made', 'who built', 'who created', 'who worked'])) {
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
  'AWS EC2': ['aws', 'amazon', 'amazon web services', 'ec2'],
  'Node.js': ['node', 'nodejs', 'node js'],
  React: ['react', 'reactjs', 'react js'],
  'React Native': ['react native', 'mobile app', 'mobile apps', 'mobile development', 'android', 'ios'],
  MongoDB: ['mongo', 'mongodb', 'nosql'],
  PostgreSQL: ['postgres', 'postgresql'],
  MySQL: ['mysql', 'sql', 'my sql'],
  'Socket.IO': ['socket io', 'socketio', 'websocket', 'websockets', 'real time', 'realtime'],
  'CI/CD': ['ci cd', 'cicd', 'github actions', 'pipelines'],
  'Local LLMs': ['llm', 'llms', 'local llm', 'ollama', 'large language model', 'large language models'],
  'Gemini API': ['gemini'],
  'AI Agents': ['agent', 'agents', 'agentic'],
  RAG: ['rag', 'nlp', 'natural language processing', 'retrieval augmented generation', 'vector search', 'semantic search', 'embeddings'],
  'ML models': ['isolation forest', 'bayesian'],
  Express: ['express', 'expressjs'],
  'Spring Boot': ['spring', 'spring boot', 'springboot'],
  JavaScript: ['javascript', 'js'],
  'JWT auth': ['jwt'],
  OCR: ['ocr', 'document ai', 'text extraction'],
};
const skills = skillGroups.flatMap((g) => g.items.map((i) => ({ ...i, group: g })));
const NOT_LISTED = ['openai', 'aws lambda', 'selenium', 'scala', 'perl', 'matlab', 'figma', 'photoshop', 'unity', 'blockchain', 'solidity', 'elasticsearch', 'oracle', 'sqlite', 'numpy', 'pandas', 'excel', 'html', 'css', 'tailwind', 'bootstrap', 'jquery', 'huggingface', 'hugging face', 'kubernetes', 'k8s', 'terraform', 'ansible', 'jenkins', 'angular', 'vue', 'svelte', 'django', 'flask', 'laravel', 'php', 'ruby', 'rust', 'golang', 'kotlin', 'swift', 'flutter', 'dart', 'c++', 'c#', 'tensorflow', 'azure', 'gcp', 'google cloud', 'graphql', 'redis', 'kafka', 'langchain', 'pinecone', 'nextjs', 'next js', 'typescript', 'tableau', 'power bi', 'hadoop', 'spark', 'salesforce', 'wordpress'];

const findSkill = (q) => {
  const hits = skills.filter((s) => any(q, [s.n, ...(SYNONYMS[s.n] || [])]));
  // the longest name wins, so "React Native" beats "React"
  hits.sort((a, b) => b.n.length - a.n.length);
  if (hits.length) return any(q, ['mobile', 'android', 'native', 'ios']) ? hits.find((h) => h.n === 'React Native') || hits[0] : hits[0];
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
  const atWork = terms.some((t) => t.trim().length > 2 && clean(current.points.join(' ')).includes(t));
  const name = s.n === 'AWS EC2' && has(q, 'aws') ? 'AWS' : s.n === 'Local LLMs' ? 'LLMs' : s.n;
  const be = /(LLMs|Agents|models)$/.test(name) ? 'are' : 'is';
  const them = be === 'are' ? 'them' : 'it';
  const many = used.length === 1 ? `One project on this site uses ${them}` : `${used.length} projects on this site use ${them}`;
  return {
    source: used.length ? SRC.projects : SRC.skills,
    text: [
      used.length || atWork
        ? `Yes, ${name} ${be} part of Shravan’s ${s.group.title} toolkit.${atWork ? ` Shravan works with ${them} at ${current.org}.` : ''}${used.length ? ` ${many}.` : ''}`
        : `${name} ${be} listed in Shravan’s ${s.group.title} toolkit. None of the project pages name ${them}, so ask Shravan for specifics.`,
      certs.length ? `Related certificate: ${list(certs.map((c) => `${c.title} (${c.issuer})`))}.` : '',
    ],
    projects: used.slice(0, 5).map(row),
    follow: [`What else is in the ${s.group.title} toolkit?`, 'How do I get in touch?'],
  };
};

// Questions about a kind of tool rather than one tool.
const KINDS = [
  { words: ['database', 'databases', 'data base', 'storage'], name: 'databases', items: ['MongoDB', 'MySQL', 'PostgreSQL', 'Firebase'] },
  { words: ['frontend', 'front end', 'ui development', 'ui developer'], name: 'front-end tools', items: ['React', 'React Native', 'JavaScript', 'Streamlit'] },
  { words: ['backend', 'back end', 'server side', 'api', 'apis', 'rest api'], name: 'back-end tools', items: ['Node.js', 'Express', 'FastAPI', 'Java', 'Spring Boot', 'Socket.IO'] },
  { words: ['programming language', 'programming languages', 'coding languages', 'coding language', 'languages', 'language', 'programming', 'coding', 'code in'], name: 'programming languages', items: ['Python', 'JavaScript', 'Java'] },
  { words: ['mern', 'mern stack'], name: 'MERN stack', items: ['MongoDB', 'Express', 'React', 'Node.js'], all: true },
];
const kindAnswer = (k) => {
  const uses = (p, n) => p.stack.some((t) => clean(t) === clean(n));
  const count = (p) => k.items.filter((n) => uses(p, n)).length;
  const used = ranked.filter((p) => count(p) >= (k.all ? k.items.length : 1)).sort((a, b) => count(b) - count(a));
  return {
    text: [`Shravan’s ${k.name}: ${list(k.items)}.`, used.length ? `${used.length} projects ${k.all ? 'use all of it' : 'use at least one of them'}. The first few:` : ''],
    projects: used.slice(0, 4).map(row),
    source: SRC.skills,
    follow: [`Which projects use ${k.items[0]}?`, 'What is in the full toolkit?'],
  };
};

/* --------------------------------------------------------- search fallback */
// Anything the rules below don't know is looked up in the text of every project and certificate.
const DOCS = ranked.map((p) => ({
  p,
  words: new Set(clean([p.title, p.tagline, p.summary, p.problem, p.badge, p.note || '', ...p.pipeline, ...p.highlights, ...p.stack].join(' ')).trim().split(' ')),
}));
const stem = (w) => (w.length > 3 ? w.replace(/(ies|es|s|ing|ed)$/, '') : w);
const searchText = (words) => {
  const terms = words.filter((w) => w.length >= 3);
  if (!terms.length) return null;
  const hit = (doc, t) => doc.words.has(t) || [...doc.words].some((w) => w.length >= 3 && stem(w) === stem(t));
  const scored = DOCS.map(({ p, ...doc }) => ({ p, n: terms.filter((t) => hit(doc, t)).length })).filter((x) => x.n);
  const best = Math.max(0, ...scored.map((x) => x.n));
  // most of the question has to be in there, or it is a coincidence
  if (!best || best / terms.length < 0.6) return null;
  const pick = scored.filter((x) => x.n === best).map((x) => x.p);
  const words2 = terms.filter((t) => DOCS.some((d) => hit(d, t))).join(' ');
  return {
    kind: 'search',
    text: [`${pick.length === 1 ? 'One project mentions' : `${pick.length} projects mention`} “${words2}”.`, pick.length === 1 ? pick[0].summary : ''],
    projects: pick.slice(0, 5).map(row),
    source: SRC.projects,
    topic: pick.length === 1 ? pick[0].id : undefined,
    follow: [`How does ${pick[0].title} work?`, 'Show me the strongest projects'],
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
  howareyou: () => ({ text: ['Doing well, thanks for asking. What would you like to know about Shravan?'], follow: STARTERS.slice(0, 3) }),
  thanks: () => ({ text: ['You’re welcome. If you’d like to talk to Shravan directly, email is the best place to start.'], actions: [ACT.email, ACT.resume] }),
  praise: () => ({ text: ['Thank you, glad you like it. You can also tell Shravan directly.'], actions: [ACT.email, ACT.linkedin], follow: ['Show me the strongest projects'] }),
  bye: () => ({ text: ['Thanks for stopping by. The résumé and contact details are here if you need them later.'], actions: [ACT.resume, ACT.email] }),
  okay: () => ({ text: ['Anything else you’d like to know?'], follow: STARTERS.slice(1, 4) }),
  no: () => ({ text: ['No problem. I’m here if something else comes up.'], actions: [ACT.resume, ACT.email] }),
  sorry: () => ({ text: ['Sorry about that. I match questions to what is on this site, so a shorter question with a keyword often works better. You can also ask Shravan directly.'], actions: [ACT.email], follow: STARTERS.slice(0, 3) }),
  offtopic: () => ({ text: ['I only know what is on Shravan’s portfolio, so I can’t help with that one. Here is what I can answer:'], follow: STARTERS.slice(0, 3) }),
  language: () => ({ text: ['I understand a few Hindi words, but I can only answer in English for now.'], follow: STARTERS.slice(0, 3) }),
  site: () => ({
    text: ['This is Shravan’s own portfolio, designed and built with React. This chat is part of it and reads from the same content.'],
    actions: [ACT.github],
    follow: ['Which projects use React?', 'Show me the strongest projects'],
  }),
  name: () => ({ text: ['I’m the assistant on this portfolio. The person it is about is Shravankumar B. Patel, Shravan for short.'], source: SRC.about, follow: ['Who is Shravan?', 'Show me the strongest projects'] }),
  photo: () => ({ text: ['There is a photo of Shravan at the top of the page, and hackathon photos under Achievements.'], source: SRC.achievements, actions: [ACT.linkedin] }),
  fresher: () => ({
    text: [
      `Shravan is early in their career: an MCA student with ${experience.length} roles listed, going back to ${experience[experience.length - 1].period.split(' – ')[0]}.`,
      'They are an internship, a client project and a system for a university department.',
    ],
    facts: experience.map((x) => ({ k: x.period, v: x.title, s: `${x.org}, ${x.place}` })),
    source: SRC.about,
    actions: [ACT.resume],
    follow: ['Why should we hire Shravan?', 'Show me the strongest projects'],
  }),
  marks: () => ({ text: ['CGPA and marks aren’t on the portfolio, so ask Shravan directly. These are the courses:'], facts: education.map((e) => ({ k: e.period, v: e.degree, s: e.school })), source: SRC.education, actions: [ACT.email] }),
  graduate: () => ({ text: [`The ${education[0].degree} runs ${education[0].period}. The site doesn’t give a finishing date, so check that with Shravan.`], source: SRC.education, actions: [ACT.email], follow: ['Which certificates does Shravan have?'] }),
  team: () => ({
    text: ['Yes, the hackathon projects were team work:'],
    points: achievements.filter((a) => /^Team/.test(a.body)).map((a) => a.body),
    source: SRC.achievements,
    follow: ['Tell me about DupSense', 'Tell me about Neev'],
  }),
  learning: () => ({
    text: ['What Shravan is into at the moment:'],
    facts: now.map((n) => ({ k: n.k, v: n.title, s: n.body })),
    source: SRC.about,
    follow: ['Show me AI / ML projects', 'What is Shravan working on now?'],
  }),
  service: () => ({
    text: ['Shravan builds websites, apps and AI tools, and has delivered work for a property-broker client and the University of Mumbai. Send a short note about what you need.'],
    projects: ['realtorbazar', 'mu-inventory'].map((id) => row(projects.find((p) => p.id === id))),
    source: SRC.contact,
    actions: [ACT.email, ACT.whatsapp],
    follow: ['Show me the strongest projects'],
  }),
  client: () => ({
    text: ['Two projects were built for an organisation rather than as personal work:'],
    projects: ['realtorbazar', 'mu-inventory'].map((id) => row(projects.find((p) => p.id === id))),
    source: SRC.projects,
    follow: ['Tell me about RealtorBazar', 'How do I get in touch?'],
  }),
  spoken: () => ({ text: ['Spoken languages aren’t listed on the portfolio, so that’s one to ask Shravan directly.'], actions: [ACT.email], follow: ['Which programming languages does Shravan use?'] }),
  tested: () => ({
    text: ['There is a certificate in Automated Software Testing from nasscom. None of the projects is about testing itself.'],
    source: SRC.certs,
    follow: ['Which certificates does Shravan have?'],
  }),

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
    const tool = findSkill(q);
    const named = tool && certificates.filter((c) => clean(c.title).includes(clean(tool.n)));
    if (tool && !named.length) {
      const label = has(q, 'aws') ? 'AWS' : tool.n;
      const close = certificates.filter((c) => c.role === tool.group.role);
      return {
        text: [`No certificate is specifically for ${label}. The closest ones:`],
        facts: close.map((c) => ({ k: c.date || '', v: c.title, s: [c.issuer, c.detail].filter(Boolean).join(' · ') })),
        source: SRC.certs,
        follow: [`Which projects use ${label}?`],
      };
    }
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
    const year = (p) => Math.max(...(p.period.match(/20\d\d/g) || [0]).map(Number));
    const order = any(q, ['latest', 'recent', 'newest', 'last', 'new']) ? 'new' : any(q, ['first', 'oldest', 'earliest', 'old']) ? 'old' : null;
    if (order) {
      const years = projects.map(year).filter(Boolean);
      const y = order === 'new' ? Math.max(...years) : Math.min(...years);
      const from = ranked.filter((p) => year(p) === y);
      return {
        text: [`The ${order === 'new' ? 'most recent' : 'earliest'} projects on the site are from ${y}.`, order === 'new' ? `${now[1].title} is the one being shipped now.` : ''],
        projects: from.slice(0, 6).map(row),
        source: SRC.projects,
        follow: [`Tell me about ${from[0].title}`, 'Show me all projects'],
      };
    }
    if (any(q, ['best', 'favourite', 'favorite', 'biggest', 'strongest', 'top', 'proudest', 'most impressive', 'main']) && !any(q, ['projects'])) {
      const [p, ...next] = ranked;
      return { text: [`${p.title} leads the site (${p.badge}). ${p.summary}`, 'Then these two:'], projects: [p, ...next.slice(0, 2)].map(row), source: SRC.projects, topic: p.id, follow: [`How does ${p.title} work?`, 'Show me all projects'] };
    }
    const all = any(q, ['all', 'every', 'list', 'how many', 'number of', 'total']);
    const live = any(q, ['live', 'production', 'deployed', 'demo', 'demos']);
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
  links: (q) => {
    const one = ['github', 'linkedin'].filter((n) => has(q, n));
    if (one.length === 1) return { text: [`Here is Shravan’s ${ACT[one[0]].label}.`], source: SRC.contact, actions: [ACT[one[0]]], follow: ['How do I get in touch?'] };
    const other = ['instagram', 'twitter', 'facebook', 'youtube', 'telegram', 'leetcode', 'kaggle', 'medium', 'blog', 'discord'].find((n) => has(q, n));
    return { text: [other ? `No ${other[0].toUpperCase()}${other.slice(1)} link is on the site. These profiles are:` : 'Shravan’s profiles:'], source: SRC.contact, actions: [ACT.github, ACT.linkedin, ACT.unstop] };
  },
  private: () => ({ text: ['That isn’t on the portfolio, so it’s one to ask Shravan directly.'], actions: [ACT.email, ACT.linkedin], follow: ['What is Shravan working on now?'] }),
  unknown: () => ({
    text: ['I couldn’t find that on this site. I can answer questions about projects, skills, experience, education, certificates and contact details.'],
    actions: [ACT.email],
    follow: STARTERS.slice(0, 3),
  }),
};

// Messages that are only small talk, matched against the whole message.
const SMALL_TALK = [
  ['howareyou', /^((hey|hi|hello) )?(how (are|is) (you|it going|things|everything|life)( doing)?( today)?|how do you do|(what is|wass?|was) up|sup|wass?up|you good)$/],
  ['hello', /^((hi+|he+y+|hello+|hlo|helo|hola|namaste|namaskar|yo|greetings|good (morning|afternoon|evening|day))( (there|you|team|shravan|all))?)+$/],
  ['bye', /^(ok |okay |thanks )?((good ?)?bye+( bye)?|see (you|ya)( later| soon)?|cya|take care|good ?night|gn|that is all|nothing else|i am done)$/],
  ['thanks', /^(ok |okay |great |cool )?(many |so much )?(thanks?|thank (you|u)|dhanyavad|shukriya)( .{0,20})?$/],
  ['praise', /^(this is |it is |that is |you are |looks? |very |so |really |oh )*(wow|nice|great|cool|awesome|amazing|good|superb|excellent|impressive|love (it|this)|beautiful|perfect|brilliant|fantastic|mast|well done|good job|helpful)( (work|job|one|portfolio|site|website|design|stuff|answer|bot|man))*$/],
  ['no', /^(no+|nope|nah|na|not (now|really)|no thanks|nothing|nahi)$/],
  ['okay', /^(k+|o+k+a*y*|oki+|alright|got it|fine|hmm+|hm|i see|understood|lol+|(ha)+h?|lmao|acha|accha|theek)$/],
  ['sorry', /(useless|stupid|dumb|idiot|bad (bot|answer|chatbot)|(is|are) (wrong|incorrect)|wrong answer|not (helpful|what i asked|working)|do not understand|dont understand|you suck|makes no sense)/],
  ['offtopic', /(joke|weather|prime minister|president|cricket|football|ipl|bitcoin|stock (price|market)|recipe|movie|song|capital of|news|what time|todays date|who won the|meaning of life|love you|marry me|^write (me )?(a|an|some)|solve this|homework)/],
  ['language', /(speak hindi|in hindi|hindi me|hindi mein|in marathi|in gujarati)/],
];
// Short replies that carry on from the last answer.
const CONTINUE = /^(yes+|yeah|yep|yup|ya|sure|haan?|ok sure|go on|go ahead|continue|next|more|tell me more|(tell me )?more (details?|info|about (it|this|that))|(and )?what else|anything else|show (me )?more|elaborate|explain( more)?|details)( please)?$/;

// First match wins, so specific topics sit above general ones.
// The first list is checked before tools are looked up, the second after.
const STRONG = [
  ['site', ['this site', 'this website', 'this portfolio built', 'this portfolio made', 'the site built', 'this page', 'made this', 'built this', 'created this', 'who made you', 'who built you', 'who created you', 'portfolio made', 'portfolio built', 'site made']],
  ['name', ['your name', 'his name', 'full name', 'her name', 'their name', 'what name']],
  ['contact', ['email address', 'contact address', 'mail address']],
  ['projects', ['number of projects', 'how many projects', 'number of apps']],
  ['marks', ['cgpa', 'gpa', 'sgpa', 'marks', 'percentage', 'percent', 'grade', 'grades', '10th', '12th', 'score', 'topper', 'backlog', 'backlogs']],
  ['graduate', ['passing year', 'pass out', 'passout', 'graduation date', 'when will he graduate', 'graduating', 'graduation year', 'complete mca', 'finish mca', 'final year', 'what year', 'which year', 'which semester', 'semester']],
  ['private', ['salary', 'ctc', 'package', 'lpa', 'stipend', 'hourly rate', 'his rate', 'your rate', 'rates', 'charge', 'charges', 'price', 'pricing', 'cost', 'costs', 'fee', 'fees', 'budget', 'age', 'how old', 'married', 'single', 'girlfriend', 'boyfriend', 'wife', 'religion', 'caste', 'address', 'birthday', 'date of birth', 'dob', 'hobby', 'hobbies', 'weakness', 'weaknesses', 'family', 'height', 'references', 'manager', 'boss', 'visa', 'gender', 'pronouns']],
  ['now', ['9a', 'business connect']],
  ['meta', ['are you ai', 'are you an ai', 'are you bot', 'are you a bot', 'are you chatbot', 'are you human', 'are you real', 'are you shravan', 'are you gpt', 'are you a robot', 'who are you', 'what are you', 'chatgpt', 'gpt', 'chatbot', 'a bot', 'powered by', 'claude', 'ai model are you', 'model are you', 'which ai are you', 'my data', 'my questions', 'privacy', 'track me', 'recording this', 'how do you work', 'how does this work', 'how does this chat', 'what can you do', 'what can i ask', 'what do you know', 'what should i ask', 'help me', 'help']],
  ['resume', ['resume', 'resumes', 'cv', 'curriculum vitae', 'biodata', 'bio data']],
  ['certs', ['certificate', 'certificates', 'certification', 'certifications', 'certified', 'credential', 'credentials', 'nptel', 'course', 'courses', 'simplilearn', 'nasscom', 'internshala', 'devtown', 'training']],
  ['unstop', ['unstop', 'leaderboard', 'top 4', 'rank', 'ranking']],
  ['team', ['in a team', 'team work', 'teamwork', 'team player', 'team member', 'teammates', 'collaborate with others', 'work with others', 'soft skills', 'leadership']],
  ['wins', ['hackathon', 'hackathons', 'award', 'awards', 'prize', 'prizes', 'won', 'win', 'wins', 'winner', 'achievement', 'achievements', 'accomplishments', 'innov8', 'prasunex', 'far away', 'competition', 'competitions', 'medal', 'trophy']],
  ['photo', ['photo', 'photos', 'picture', 'pictures', 'pic', 'pics', 'image', 'look like']],
  ['links', ['linkedin', 'instagram', 'twitter', 'facebook', 'youtube', 'telegram', 'leetcode', 'kaggle', 'blog', 'discord', 'social media', 'github profile', 'github link', 'github account', 'github id', 'git profile', 'his github', 'your github', 'shravans github', 'on github', 'his code', 'your code', 'see the code', 'open source']],
  ['contact', ['contact', 'contacts', 'get in touch', 'reach', 'email', 'mail', 'gmail', 'phone', 'mobile number', 'number', 'whatsapp', 'call', 'message', 'text him', 'connect', 'talk to', 'can we talk', 'we talk', 'talk', 'speak to', 'speak with', 'talk with', 'meet']],
  ['spoken', ['languages spoken', 'speak', 'spoken', 'mother tongue', 'english']],
  ['client', ['client', 'clients', 'freelance work', 'freelance projects', 'freelance project', 'freelancing', 'real world', 'paid projects', 'paid work']],
  ['tested', ['testing', 'test automation', 'qa', 'software tester']],
  ['learning', ['is he learning', 'he is learning', 'you learning', 'shravan learning', 'currently learning', 'learning now', 'learning these days', 'exploring', 'interests', 'interested in', 'passion', 'passionate', 'into these days', 'hobby projects', 'interest']],
];
const WEAK = [
  ['why', ['why should', 'why hire', 'why him', 'why shravan', 'why you', 'strength', 'strengths', 'good at', 'best at', 'stand out', 'what makes', 'special', 'unique', 'different from', 'better', 'interesting', 'usp', 'impressive', 'worth hiring']],
  ['fresher', ['fresher', 'fresh graduate', 'years', 'how much experience', 'how experienced', 'total experience', 'seniority', 'senior', 'junior', 'beginner', 'is he experienced', 'experience level']],
  ['service', ['i need a', 'i need an', 'need website', 'need app', 'need a', 'we need', 'make a website', 'make website', 'make an app', 'make a app', 'build an app', 'build a app', 'build a website', 'build me', 'for me', 'for my', 'develop a', 'develop an', 'create a', 'can he build', 'can he make', 'can he develop', 'can you build', 'can you make', 'can shravan build', 'quote', 'quotation', 'have a project', 'work with him', 'work with you', 'work with shravan', 'collaborate', 'services', 'service', 'outsource']],
  ['hire', ['hire', 'hiring', 'available', 'availability', 'open to', 'open for', 'opening', 'openings', 'opportunity', 'opportunities', 'freelance', 'freelancer', 'looking for', 'join', 'joiner', 'joining', 'notice period', 'start date', 'vacancy', 'position', 'recruit', 'recruiter', 'recruiting', 'interview', 'is he free', 'full time', 'part time', 'contract', 'offer', 'job change', 'switch']],
  ['experience', ['past jobs', 'past job', 'job history', 'work history', 'work experience', 'previous', 'past', 'before that', 'before this', 'former', 'earlier', 'career', 'employment', 'companies', 'internships', 'jobs', 'timeline', 'journey']],
  ['now', ['working on', 'current', 'currently', 'right now', 'now', 'nowadays', 'internship', 'intern', 'interned', 'interning', 'working there', 'how long has', 'these days', 'upto', 'up to', 'where does he work', 'where he works', 'where is he working', 'where do you work', 'where does shravan work', 'which company', 'company', 'employer', 'employed', 'what does he do', 'what does shravan do', 'what do you do', 'what he does', 'do for a living', 'profession', 'occupation', 'designation', 'job', 'job title', 'job role', 'present']],
  ['projects', ['project', 'projects', 'portfolio', 'built', 'build', 'builds', 'made', 'make', 'created', 'developed', 'shipped', 'app', 'apps', 'application', 'applications', 'websites', 'products', 'works', 'proud', 'solved', 'case study', 'case studies', 'work samples', 'samples', 'demo', 'demos', 'his work', 'your work', 'shravans work', 'of work', 'creations', 'software']],
  ['education', ['education', 'educational', 'study', 'studying', 'studies', 'studied', 'student', 'degree', 'degrees', 'college', 'university', 'school', 'mca', 'bsc', 'btech', 'bvimit', 'ratnam', 'qualification', 'qualifications', 'qualified', 'academic', 'academics', 'graduate', 'graduated', 'graduation', 'masters', 'bachelors']],
  ['place', ['where', 'location', 'located', 'based', 'live in', 'city', 'country', 'state', 'relocate', 'relocation', 'remote', 'wfh', 'work from home', 'hybrid', 'onsite', 'on site', 'office', 'from', 'mumbai', 'india', 'timezone', 'time zone', 'hometown', 'native place', 'travel']],
  ['experience', ['experience', 'experiences', 'worked', 'roles', 'role', 'work']],
  ['skills', ['skill', 'skills', 'skillset', 'stack', 'technology', 'technologies', 'tools', 'toolkit', 'frameworks', 'framework', 'expertise', 'expert', 'specialise', 'specialize', 'speciality', 'technical', 'abilities', 'code', 'capabilities']],
  ['links', ['github', 'social', 'socials', 'profile', 'profiles', 'links', 'link']],
  ['who', ['introduce', 'introduction', 'bio', 'background', 'summary', 'overview', 'tell me about shravan', 'yourself', 'who is he', 'who is shravan']],
  ['thanks', ['thanks', 'thank you', 'thank']],
  ['hello', ['hi', 'hello', 'hey', 'namaste', 'good morning', 'good evening', 'good afternoon']],
];

const FOLLOW_ON = ['it', 'its', 'that', 'this', 'this one', 'that one', 'the code', 'the link', 'the demo', 'the stack', 'live link', 'source code', 'the repo'];

// Words that only say "projects"; anything else names the kind of project wanted.
const ANY_PROJECT = new Set(
  `works proud solved problem problems project projects portfolio built build builds building made make making created create developed develop shipped app apps application applications websites products product
  case study studies samples sample demo demos creations software work list best top main latest recent newest new last first oldest earliest old biggest favourite favorite strongest
  live production deployed mini side personal own college school year 3rd final good cool interesting kind kinds type types far number total every cloud web full stack fullstack ai ml
  machine learning artificial intelligence data science deep generative genai devops deployment deploy infrastructure mern proudest impressive most other another different until now till`.split(/\s+/)
);
const quoted = (words) => `“${words.join(' ')}”`;

const tag = (kind, q) => ({ kind, ...A[kind](q) });
const exactIn = (rules, q) => rules.find(([, terms]) => any(q, terms));
const closeIn = (rules, words) =>
  rules.find(([, terms]) => terms.some((t) => t.length >= 5 && !t.includes(' ') && words.some((w) => w.length >= 5 && near(w, t))));

const notListed = (name) => ({
  kind: 'notlisted',
  text: [`${name} isn’t listed on this portfolio. It’s worth asking Shravan directly.`],
  source: SRC.skills,
  actions: [ACT.email],
  follow: ['What is in the toolkit?', 'Show me the strongest projects'],
});
const PROPER = { 'aws lambda': 'AWS Lambda', openai: 'OpenAI', typescript: 'TypeScript', kubernetes: 'Kubernetes', k8s: 'Kubernetes', terraform: 'Terraform', jenkins: 'Jenkins', angular: 'Angular', vue: 'Vue', django: 'Django', flask: 'Flask', flutter: 'Flutter', kotlin: 'Kotlin', swift: 'Swift', tensorflow: 'TensorFlow', azure: 'Azure', gcp: 'Google Cloud', 'google cloud': 'Google Cloud', graphql: 'GraphQL', redis: 'Redis', kafka: 'Kafka', langchain: 'LangChain', nextjs: 'Next.js', 'next js': 'Next.js', php: 'PHP', html: 'HTML', css: 'CSS', golang: 'Go', wordpress: 'WordPress', figma: 'Figma', 'power bi': 'Power BI' };
// a term the way the visitor wrote it, unless it has a proper spelling
const asTyped = (question, term) => {
  const m = question.match(new RegExp(term.replace(/[+]/g, '\\+').replace(/ /g, '[ .-]?'), 'i'));
  const name = PROPER[term] || (m ? m[0] : term);
  return name[0].toUpperCase() + name.slice(1);
};

const answerOne = (question, topic, follow) => {
  const q = normalise(question);
  const bare = q.trim();
  if (!bare) return tag('unknown');

  // "yes", "more": carry on with the project, or take up the last suggestion
  if (CONTINUE.test(bare)) {
    if (follow && follow.length) return answerOne(follow[0], topic);
    if (topic) return { kind: 'project', ...projectAnswer(projects.find((p) => p.id === topic), ' how ') };
    return tag(/detail|info|explain|elaborate/.test(bare) ? 'who' : 'okay');
  }
  const chat = SMALL_TALK.find(([, re]) => re.test(bare));
  if (chat) return tag(chat[0]);

  const found = findProjects(q);
  if (found.length === 1) return { kind: 'project', ...projectAnswer(found[0], q) };
  if (found.length > 1) {
    return { kind: 'compare', text: [`${list(found.map((p) => p.title))}, side by side:`], facts: found.map((p) => ({ k: p.period, v: p.title, s: `${p.summary} Built with ${list(p.stack)}.` })), projects: found.map(row), source: SRC.projects };
  }

  const strong = exactIn(STRONG, q);
  if (strong && strong[0] === 'site') return tag('site');
  if (bare === 'github' || bare === 'learning') return tag(bare === 'github' ? 'links' : 'learning', q);
  const pronoun = bare.split(' ').length <= 9 && any(q, FOLLOW_ON) && !any(q, ['before that', 'shravan', 'he', 'his']);
  if (topic && pronoun) return { kind: 'project', ...projectAnswer(projects.find((p) => p.id === topic), q) };
  if (strong) return tag(strong[0], q);

  const words = topicWords(q);
  const missing = NOT_LISTED.find((t) => has(q, t));
  const exactSkill = skills.some((s) => any(q, [s.n, ...(SYNONYMS[s.n] || [])]));
  const weak = exactIn(WEAK, q);
  const kind = KINDS.find((k) => any(q, k.words));
  // "AWS Lambda" is its own thing, even though AWS is listed
  if (missing && (!exactSkill || missing.startsWith('aws '))) return searchText([missing]) || notListed(asTyped(question, missing));
  if (exactSkill) return { kind: 'skill', ...skillAnswer(findSkill(q), q) };
  if (kind && !(weak && weak[0] === 'service')) return { kind: 'kind', ...kindAnswer(kind) };

  const role = roleIn(q);
  if (role && (!weak || ['who', 'thanks', 'hello', 'experience', 'fresher'].includes(weak[0]))) return tag('projects', q);

  // "does Shravan know X": X is the question, so look for it before describing the toolkit
  const asks = /\b(know|knows|familiar|worked with|experience (in|with|of)|good (at|in|with)|use|uses|used)\b/.test(q);
  if (weak && weak[0] === 'projects') {
    const wanted = words.filter((w) => !ANY_PROJECT.has(w) && ![...ANY_PROJECT].some((x) => near(w, x)));
    const match = wanted.length && searchText(wanted);
    if (match) return match;
    const all = tag('projects', q);
    return wanted.length && wanted.length <= 2 ? { ...all, text: [`Nothing on the site mentions ${quoted(wanted)}.`, ...all.text] } : all;
  }
  if (weak && !(asks && words.length && ['why', 'experience'].includes(weak[0]))) return tag(weak[0], q);

  const close = closeIn(STRONG, words) || closeIn(WEAK, words);
  const tool = findSkill(q);
  if (tool) return { kind: 'skill', ...skillAnswer(tool, q) };
  if (close) return tag(close[0], q);

  const hit = searchText(words);
  if (hit) return hit;
  if (asks && words.length && words.length <= 3) return notListed(asTyped(question, words.join(' ')));
  // nothing left but "who is he", "tell me about Shravan", "details"
  if (!words.length && /\b(who|about|details?|info|information|intro|he|him|shravan|shravankumar|patel|tell)\b/.test(q)) return tag('who');
  // a real topic the site doesn't cover: name it, so it is clear the question was understood
  if (words.length && words.length <= 3 && /\b(any|anything|something|related|does|do|can|has|have|show|is|with|about)\b/.test(q)) {
    return { ...tag('unknown'), text: [`Nothing on the site mentions ${quoted(words)}. I can answer questions about projects, skills, experience, education, certificates and contact details.`] };
  }
  return tag('unknown');
};

const CHATTER = ['unknown', 'hello', 'howareyou', 'thanks', 'praise', 'okay', 'no', 'bye', 'offtopic', 'sorry', 'search', 'notlisted'];

// `topic` is the project the conversation is on, so "what's its stack?" works.
// `follow` is what the last answer suggested, so "yes" and "tell me more" work.
export function ask(question, topic, follow) {
  const whole = answerOne(question, topic, follow);
  if (whole.kind === 'compare') return whole;
  // two questions in one message: answer both
  const parts = question.split(/[?!.;,\n]+\s+|\s+(?:and|also|plus)\s+/i).map((p) => p.trim()).filter(Boolean);
  if (parts.length !== 2) return whole;
  const [a, b] = parts.map((p) => answerOne(p, topic));
  if (CHATTER.includes(b.kind)) return whole;
  if (CHATTER.includes(a.kind)) return ['hello', 'howareyou', 'thanks', 'praise', 'okay'].includes(a.kind) ? b : whole;
  if (a.kind === b.kind) return whole;
  return { ...a, follow: undefined, also: b, topic: b.topic || a.topic };
}
