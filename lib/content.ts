// Every word, link and image on the site lives here.

export type Shot = { phone: string; desktop: string; alt: string } | null;

export const site = {
  name: 'Syed Zain',
  title: 'Syed Zain, Full Stack Developer',
  description: 'Full stack developer. Lead engineer for Zzeeh OS. React, Next.js, TypeScript, Node.js and PostgreSQL.',
  role: 'Full stack developer',
  job: 'Software Engineer, Full Stack',
  company: 'Zzeeh Productions',
};

export const links = {
  resume: '/Syed-Zainul-Abidin-Resume.pdf',
  email: 'mailto:syed.zain4401@gmail.com',
  github: 'https://github.com/sza619',
  linkedin: 'https://www.linkedin.com/in/sza619',
};

/**
 * Real screenshots. While one is null the drawn interface plays on its own.
 * Add both images to public/shots and fill in the entry, and an extra beat
 * opens at the end of that scene where the light wipes the real screen in.
 *
 *   queue: { phone: '/shots/queue-phone.png', desktop: '/shots/queue-desktop.png', alt: 'DocTrue patient queue' },
 */
export const shots: Record<'queue' | 'os' | 'moments' | 'website', Shot> = {
  queue: null,
  os: null,
  moments: null,
  website: null,
};

export const layers = [
  { name: 'Interface', skills: ['React', 'Next.js', 'Tailwind CSS'] },
  { name: 'Logic', skills: ['TypeScript', 'Node.js', 'Express'] },
  { name: 'API', skills: ['REST', 'RBAC', 'Real-time'] },
  { name: 'Data', skills: ['PostgreSQL', 'Firestore', 'AWS S3'] },
];

export const projects = {
  queue: { by: 'DocTrue', title: ['Real-time', 'patient queue'], line: 'Reorders itself around delays and no-shows. Patient throughput up about 35%.' },
  os: { by: 'Zzeeh Productions', title: ['Zzeeh OS'], line: 'One system for the whole company. 15+ modules, about 50% less manual work.' },
  moments: { by: 'Zzeeh Productions', title: ['Moments AI'], line: 'Snap Seek finds every photo you are in, across 2,000+ uploads per event.' },
  website: { by: 'Percoyo', title: ['Company', 'website'], line: 'Responsive, and built from scratch.' },
};

export const path = {
  percoyo: { role: 'Web Developer Intern', dates: 'Mar to May 2023', line: 'Built a complete responsive website from scratch.' },
  doctrue: { role: 'Founding Engineer', dates: 'May 2023 to Aug 2024', line: 'One of the first engineers. Shipped 5 production SaaS products for clinics and hospitals.' },
  zzeeh: { role: 'Software Engineer, Full Stack', dates: 'Aug 2024 to present', line: 'Lead engineer for Zzeeh OS and 4 connected products.' },
};

export const quotes = [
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
