import { ask } from './assistant';

// question -> what the answer must come back with
const cases = [
  ['hi', { text: /Hello/ }],
  ['who is shravan', { text: /AI\/ML engineer/ }],
  ['What is Shravan working on now?', { text: /9A Business Connect/ }],
  ['Show me the strongest projects', { first: 'dupsense', count: 6 }],
  ['show me all projects', { count: 17 }],
  ['Show me AI / ML projects', { text: /AI \/ ML projects/ }],
  ['what devops work has he done', { text: /DevOps & Cloud projects/ }],
  ['tell me about realtor bazaar', { first: 'realtorbazar' }],
  ['tell me about mindgaurd', { first: 'mindguard' }],
  ['How does DupSense work?', { steps: true }],
  ['What is CloudATS built with?', { text: /Textract/ }],
  ['github link for cargoloop', { action: 'Source code' }],
  ['compare dupsense and cloudats', { text: /side by side/ }],
  ['Which projects use AWS?', { first: 'cloudats' }],
  ['do you know react native', { first: 'mindguard' }],
  ['does he know docker?', { text: /Yes, Docker/ }],
  ['any experience with Kubernetes?', { text: /Kubernetes isn’t listed/ }],
  ['what is the tech stack', { text: /three groups/ }],
  ['Which certificates does Shravan have?', { text: /11 certificates/ }],
  ['devops certificates', { text: /DevOps & Cloud certificates/ }],
  ['What has Shravan won?', { text: /Hackathon results/ }],
  ['where did he study', { text: /MCA/ }],
  ['previous work experience', { text: /3 roles/ }],
  ['How do I get in touch?', { action: 'Email' }],
  ['how can i contact', { action: 'Email' }],
  ['is he available for hire', { text: /Open to/ }],
  ['why should we hire shravan', { text: /back up/ }],
  ['download resume', { action: 'Résumé (PDF)' }],
  ['where is shravan based', { text: /Navi Mumbai/ }],
  ['what is his expected salary', { text: /isn’t on the portfolio/ }],
  ['are you chatgpt', { text: /not a language model/ }],
  ['best pizza recipe', { text: /only know what is on/ }],
  ['???', { text: /couldn’t find/ }],
];

test.each(cases)('%s', (q, want) => {
  const a = ask(q);
  if (want.text) expect(a.text.join(' ')).toMatch(want.text);
  if (want.first) expect(a.projects[0].id).toBe(want.first);
  if (want.count) expect(a.projects).toHaveLength(want.count);
  if (want.steps) expect(a.steps.length).toBeGreaterThan(2);
  if (want.action) expect(a.actions.map((x) => x.label)).toContain(want.action);
});

test('follow-up questions stay on the project', () => {
  const { topic } = ask('tell me about cloudats');
  expect(ask('what is its stack?', topic).text[0]).toMatch(/CloudATS is built with/);
  expect(ask('show me the code', topic).actions[0].href).toMatch(/CloudATS/);
});

test('every suggested follow-up gets a real answer', () => {
  cases.forEach(([q]) =>
    (ask(q).follow || []).forEach((f) => expect([f, ask(f).text.join(' ')]).not.toEqual([f, expect.stringMatching(/couldn’t find/)]))
  );
});

// The way people really type: short, casual, misspelled, or mixed with Hindi.
const casual = {
  hello: ["hi", "heyy", "hello there", "namaste", "gm"],
  howareyou: ["sup", "whats up", "wassup bro", "how are you", "how r u", "hey whats up"],
  thanks: ["thx", "ty", "tysm", "thank u", "ok thanks", "thanks a lot"],
  bye: ["bye", "goodbye", "see you", "cya", "okay bye"],
  praise: ["wow", "nice", "good work", "great portfolio"],
  okay: ["ok", "k", "lol", "haha"],
  no: ["no", "nope"],
  sorry: ["you are useless", "this is wrong"],
  offtopic: ["tell me a joke", "weather today", "who is the prime minister", "what is the meaning of life"],
  name: ["whats ur name"],
  site: ["who built this website", "how was this site built", "who made you"],
  meta: ["can you help me", "what can i ask", "r u ai", "are you human", "who r u", "aap kaun ho", "is this a real chatbot", "do you store my data", "are you powered by claude"],
  who: ["who is he", "tell me abt shravan", "tell me about yourself", "intro", "details", "info", "his bio", "kaun hai shravan", "give me a quick summary of this candidate"],
  fresher: ["is he a fresher", "how many years of experience", "yoe", "total experience"],
  now: ["what does he do", "what is his profession", "where does he work", "current company", "whats he doing now", "internship details", "what did he do at 9a", "where has he interned", "kya karta hai"],
  experience: ["past jobs", "job history", "does he have work experience", "exprience", "what did he do before this internship"],
  projects: ["proj", "best project", "porject list", "shw me his prjects", "what has he made", "latest project", "first project", "ai projects", "web apps", "machine lerning projects", "can u show me some of his best works", "show me your work", "kitne project banaye hai"],
  client: ["client projects", "freelance work", "who are his clients"],
  kind: ["which databases", "db", "backend", "frontend skills", "what languages does he know", "mern projects", "is he good with databases"],
  skills: ["skills", "skils", "tech stack", "tecnologies", "what tech does he use"],
  skill: ["does he know python", "is he good at java", "any mobile apps", "does he know llm", "nlp", "how good is he at react"],
  notlisted: ["does he know typescript", "openai", "does he know c++", "any blockchain work", "does he have experience with aws lambda"],
  service: ["can he make a website for me", "i need a website", "can he build an app", "quote"],
  hire: ["we are hiring", "we have an opening", "is he free", "when can he join", "notice period", "i am a recruiter from google", "schedule an interview", "im looking for an ai intern"],
  place: ["can he relocate", "wfh", "where is he from", "which city", "shravan kaha rehta hai"],
  private: ["expected ctc", "price", "how old is he", "hobbies", "weakness", "paisa kitna lega"],
  contact: ["contct", "mobile number", "phone no", "email id", "drop his email", "can we talk", "what’s his number", "shravan ka number do", "kaise contact kare"],
  links: ["linkedin", "github", "insta", "social media", "is he active on github"],
  resume: ["cv pls", "resme", "biodata", "hi, can i see the resume"],
  education: ["which college", "what is he studying", "where did he do his graduation", "is he a student"],
  marks: ["cgpa", "10th marks"],
  graduate: ["when will he graduate", "passing year"],
  certs: ["certs", "aws certified", "certifcates", "is he certified in cloud"],
  wins: ["any prizes", "has he won anything", "which hackathon did he win"],
  why: ["what are his strengths", "whats special about him", "why should i hire you", "why is he better than others"],
  team: ["did he work in a team", "soft skills"],
  search: ["has he worked with pytorch", "any browser extension", "anything with maps", "ecommerce"],
  unknown: ["asdfgh", "payment gateway", "quantum physics", "who is elon musk"],
  project: ["what is dupsense", "mindgard", "who made dupsense", "what was his role in cargoloop", "what is the tech behind sentinelai"],
  compare: ["compare mindguard and prepa"],
};
test.each(Object.entries(casual).flatMap(([kind, list]) => list.map((q) => [q, kind])))('%s -> %s', (q, kind) => {
  expect(ask(q).kind).toBe(kind);
});

test('a conversation carries on', () => {
  const a = ask('tell me about cloudats');
  const b = ask('yes', a.topic, a.follow);
  expect(b.steps.length).toBeGreaterThan(2);
  expect(ask('tell me more', b.topic, b.follow).text[0]).toMatch(/CloudATS is built with/);
  expect(ask('what’s his email', b.topic, b.follow).kind).toBe('contact');
});

test('two questions in one message get two answers', () => {
  const a = ask('show projects and contact');
  expect([a.kind, a.also.kind]).toEqual(['projects', 'contact']);
  expect(ask('hi, show me his certificates').kind).toBe('certs');
});
