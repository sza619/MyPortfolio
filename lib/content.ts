// Every word, link and image on the site lives here.

export const site = {
  name: 'Syed Zain',
  fullName: 'Syed Zainul Abidin',
  url: 'https://syed-zain.vercel.app',
  title: 'Syed Zain | Full Stack Developer, React, Next.js and Node.js',
  description: 'Full stack developer and lead engineer of Zzeeh OS. I build with React, Next.js, TypeScript, Node.js and PostgreSQL. Seeking SDE-2 roles.',
  role: 'Full stack developer',
  job: 'Software Engineer, Full Stack',
  company: 'Zzeeh Productions',
  seeking: 'Actively seeking SDE-2 roles',
};

export const links = {
  resume: '/Syed-Zainul-Abidin-Resume.pdf',
  email: 'mailto:syed.zain4401@gmail.com',
  github: 'https://github.com/sza619',
  linkedin: 'https://www.linkedin.com/in/sza619',
};

export const layers = [
  { name: 'Interface', skills: ['React', 'Next.js', 'Tailwind CSS'] },
  { name: 'Logic', skills: ['TypeScript', 'Node.js', 'Express'] },
  { name: 'API', skills: ['REST', 'RBAC', 'Real-time'] },
  { name: 'Data', skills: ['PostgreSQL', 'AWS EC2', 'S3', 'Firebase'] },
];

export const projects = {
  queue: { by: 'DocTrue', title: ['Real-time', 'patient queue'], line: 'Reorders itself around delays and no-shows. Patient throughput up about 35%.', link: 'https://doctrue.in' },
  os: { by: 'Zzeeh Productions', title: ['Zzeeh OS'], line: 'One system for the whole company. 15+ modules, about 50% less manual work.' },
  moments: { by: 'Zzeeh Productions', title: ['Moments AI'], line: 'Snap Seek finds every photo you are in, across 2,000+ uploads per event.', link: 'https://momentsai.in' },
  build: { by: 'Zzeeh OS', title: ['How it’s', 'built'], line: 'Types, schemas and permissions are written once and shared by server and client.' },
};

/** One request through Zzeeh OS, in order. */
export const steps = [
  ['Next.js', 'The app people use'],
  ['Shared types', 'One TypeScript package'],
  ['Express', 'The API'],
  ['Permissions', 'Checked on every route'],
  ['PostgreSQL', 'Backed up before every schema change'],
  ['Audit log', 'Every write recorded'],
];

/** What it adds up to. `now` is the time left compared with before. */
export const proof = [
  { n: '~40%', what: 'faster dashboard loads', now: 0.6 },
  { n: '30%', what: 'faster UI development', now: 0.7 },
  { n: '500+', what: 'customers every month' },
];

/** Smaller, underneath. */
export const checks = [
  { n: '1,200+', what: 'automated tests' },
  { n: 'E2E', what: 'every role, in a real browser' },
];

export const path = {
  percoyo: { role: 'Web Developer Intern', dates: 'Mar to May 2023', line: 'Built a complete responsive website from scratch.' },
  doctrue: { role: 'Founding Engineer', dates: 'May 2023 to Aug 2024', line: 'One of the first engineers. Shipped 5 production SaaS products for clinics and hospitals.' },
  zzeeh: { role: 'Software Engineer, Full Stack', dates: 'Aug 2024 to present', line: 'Lead engineer for Zzeeh OS and 4 connected products.' },
};

export const quotes = [
  { text: 'Zain took Zzeeh OS from an idea to the system our whole company runs on. He owns the problem until it is solved.', name: 'Zubair Abdul Waheed', role: 'CEO, Zzeeh Productions' },
  { text: 'A doer who is hardworking, makes tech look prettier from the outside, a learner, rider, and trustworthy individual.', name: 'Akshay Ramesh', role: 'CEO, DocTrue Technologies' },
  { text: 'An amazing and energetic person to work with who is very well versed in Frontend development.', name: 'Shashanka Rao', role: 'Fullstack Dev, Wind Pioneers' },
];

export const award = {
  text: 'Best Final Year Project among 30+ teams.',
  lines: [
    ['National Conference, KSIT', '2023'],
    ['Best Game Sound, Global Gameathon', '2022'],
    ['BE Computer Science, KS Institute of Technology', '2019 to 2023'],
  ],
};

export const contact = {
  title: 'Got a role or project in mind?',
  line: 'I’m actively seeking SDE-2 roles in product companies. Leave a message and it reaches me straight away.',
  sent: 'Message sent. I’ll get back to you soon.',
};
