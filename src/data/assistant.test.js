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
  ['best pizza recipe', { text: /couldn’t find/ }],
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
