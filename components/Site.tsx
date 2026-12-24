import type { ReactNode } from 'react';
import { award, layers, links, path, projects, quotes, site } from '@/lib/content';
import { during, when } from '@/lib/timeline';
import { Hills, Photo } from './Art';
import Contact from './Contact';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Type that is opened and closed by a slanted blade of light. */
function Beam({ at, words, className = '', as: As = 'div', children, label }: { at: string; words?: string; className?: string; as?: 'div' | 'figure' | 'nav'; children: ReactNode; label?: string }) {
  return <As className={`w ${className}`} data-w={at} data-q={words} aria-label={label}><div className="wi">{children}</div><i className="wl r" /><i className="wl l" /></As>;
}

function Title({ k, at, small }: { k: keyof typeof projects; at: string; small?: string }) {
  const p = projects[k];
  return <Beam at={at} className={`title ${k} ${small ?? ''}`}><p className="by">{p.by}</p><h2 className="d">{p.title.map((t, i) => <span key={t}>{i ? ' ' : ''}{t}</span>)}</h2></Beam>;
}

const queue: [string, string, string, string[]][] = [
  ['07', 'Consultation', '10:20', ['In room', 'Done']], ['08', 'Follow-up', '10:35', ['Waiting', 'Delayed']], ['09', 'Consultation', '10:50', ['Waiting', 'No-show']],
  ['10', 'Review', '11:05', ['Waiting', 'In room']], ['11', 'Consultation', '11:20', ['Waiting']], ['12', 'Follow-up', '11:35', ['Waiting']],
];

const K = ({ c = '', children }: { c?: string; children?: ReactNode }) => <div className={`k ${c}`}>{children}</div>;
const Hot = () => <i className="hot" />;

/** Six pieces that are the queue, then the dashboard, the photo wall, a wireframe and the website. */
function Pieces() {
  const grid = range(8).map((x) => `M${x * 100 + (x ? -0.5 : 0.5)} 0V150`).join('');
  return <div data-r="bricks" className="bricks" aria-hidden="true">
      {queue.map(([n, what, at, st]) => <K c="row" key={n}><Hot /><b className="d tk">{n}</b><span className="who">{what}<br /><i>{at}</i></span><span className="st">{st.map((s) => <em key={s} className={s === 'Delayed' ? 'late' : ''}>{s}</em>)}</span></K>)}

      <K c="pane first"><Hot /><div className="bar"><span>Today</span><i>3 events</i></div></K>
      <K c="pane"><Hot /><div className="in">Bookings<div className="cal"><svg viewBox="0 0 700 150" preserveAspectRatio="none"><path d={grid} stroke="#f1ece2" strokeOpacity=".22" vectorEffect="non-scaling-stroke" /></svg><s style={{ left: '1%', top: '4%', width: '40%', background: '#d9d2c5' }} /><s style={{ left: '58%', top: '4%', width: '26%' }} /><s style={{ left: '29%', top: '37%', width: '27%' }} /><s className="nb" data-r="nb">New booking</s></div></div></K>
      <K c="pane"><Hot /><div className="in">Inventory<svg className="inv" viewBox="0 0 182 86" preserveAspectRatio="xMinYMid meet">{range(18).map((i) => <rect key={i} x={(i % 6) * 32} y={Math.floor(i / 6) * 32} width="22" height="22" rx="4" fill="#615d56" />)}{range(8).map((i) => <rect key={`h${i}`} className="iu" x={(i % 6) * 32} y={Math.floor(i / 6) * 32} width="22" height="22" rx="4" fill="#ff5a2c" />)}</svg></div></K>
      <K c="pane"><Hot /><div className="in">Finance<div className="pay"><svg viewBox="0 0 142 90" preserveAspectRatio="none"><path d="M0 89H142" stroke="#f1ece2" strokeOpacity=".25" vectorEffect="non-scaling-stroke" /><path d="M0 78L28 70L56 72L84 52L112 34L142 8" fill="none" stroke="#f1ece2" strokeWidth="4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg><i data-r="pay" /></div></div></K>
      <K c="pane"><Hot /><div className="in feed">Updates<div><ol data-r="feed"><li>Booking confirmed, stock reserved</li><li>Invoice sent</li><li>Leave approved</li><li>Item returned</li></ol></div></div></K>
      <K c="pane last"><Hot /><div className="bar tabs"><b>CRM</b><i>HRMS</i><i>Finance</i><i>Stock</i></div></K>

      {range(6).map((i) => <K c="photo" key={i}><Photo i={i} /></K>)}

      <K c="wf" /><K c="wf"><svg viewBox="0 0 600 400" width="100%" height="100%"><path d="M50 95H520M50 175H430M50 255H480" stroke="#161617" strokeWidth="44" /></svg></K><K c="wf"><svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%"><path d="M0 0L100 100M100 0L0 100" stroke="#161617" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg></K><K c="wf" /><K c="wf" /><K c="wf" />

      <K c="sf nav"><span className="d">Percoyo</span><span className="only-wide">About</span><span className="only-wide">Work</span><span className="only-wide cta">Contact</span><svg className="only-tall" width="30" height="16" viewBox="0 0 30 16"><path d="M0 2H30M0 14H30" stroke="#161617" strokeWidth="3.500" /></svg></K>
      <K c="sf head d">Built from<br />scratch.</K>
      <K c="sf"><Hills /></K>
      <K c="sf col"><strong className="only-wide">About</strong>One website, every screen.<br className="only-tall" /> Phone first, then wider.</K>
      <K c="sf col"><strong className="only-wide">Work</strong><span className="only-wide">Straight to the point.</span><span className="only-tall acc">About<i>+</i></span><span className="only-tall acc">Work<i>+</i></span></K>
      <K c="sf col foot"><strong>Contact</strong><span className="only-wide">Easy to reach.</span><svg className="only-tall" width="34" height="18" viewBox="0 0 34 18"><path d="M0 9H31M23 1L31 9L23 17" fill="none" stroke="#ff5a2c" strokeWidth="3.500" /></svg></K>
      <div className="phone only-wide" data-r="phone"><div className="nav"><span className="d">Percoyo</span><svg width="32" height="18" viewBox="0 0 32 18"><path d="M0 2H32M0 16H32" stroke="#161617" strokeWidth="4" /></svg></div><div className="d head">Built from<br />scratch.</div><div style={{ height: 200 }}><Hills /></div><div className="acc">About</div><div className="acc">Work</div></div>
    </div>;
}

export default function Site() {
  return <main>
    <div className="track" data-r="track">
    <div className="stage" data-r="stage">
      <canvas data-r="canvas" aria-hidden="true" />
      <div className="fit" data-r="fit">
        <div className="world" data-r="world"><div className="g" data-r="g"><Pieces /></div></div>

        {/* The slab's own lettering is drawn on the canvas. This is the same text for screen readers and search. */}
        <div className="faces">
          <h1>{site.name}</h1><p>{site.role}. {site.job}, {site.company}. {site.seeking}.</p>
          <h2>Experience</h2>
          {([['Percoyo', path.percoyo], ['DocTrue', path.doctrue], ['Zzeeh Productions', path.zzeeh]] as const).map(([n, p]) => <p key={n}><strong>{p.role}, {n}</strong>, {p.dates}. {p.line}</p>)}
        </div>

        {layers.map((l, i) => { const t = 2.02 + i * 0.8; return <Beam key={l.name} at={when(t, t + 0.36, t + 0.63, t + 0.92)} className={`layer l-${l.name.toLowerCase()}`}><h2 className="d">{l.name}</h2><p className="sk">{l.skills.map((s) => <span key={s}>{s}</span>)}</p></Beam>; })}

        <Title k="queue" at={when(6.02, 6.42, 8.63, 8.95)} />
        <Title k="os" at={when(8.86, 9.25) + ',' + during('moments', 0.02, 0.3)} />
        <Title k="moments" at={during('moments', 0.24, 0.62) + ',' + when(10.62, 10.9)} />
        <Title k="website" at={when(10.86, 11.2, 12.96, 13.25)} />
        <Beam at={when(6.7, 7.05, 8.64, 8.9)} className="result">{projects.queue.line}</Beam>
        <Beam at={when(9.1, 9.5) + ',' + during('moments', 0, 0.3)} className="result">{projects.os.line}</Beam>
        <Beam at={during('moments', 0.6, 1) + ',' + when(10.61, 10.85)} className="result">{projects.moments.line}</Beam>
        <Beam at={when(11.5, 11.9, 12.96, 13.2)} className="result website">{projects.website.line}</Beam>
        <Beam at={when(6.3, 6.6, 12.96, 13.2)} className="label">Illustrative interface</Beam>

        {quotes.map((q, i) => <Beam as="figure" key={q.name} className="quote" at={[when(16.93, 17.22, 18.5, 18.85), when(18.7, 19.05, 20.1) + ',' + during(quotes.length > 2 ? 'third' : 'award', 0.3), during('third', 0.22, 0.55, 1.75) + ',' + during('award', 0.3)][i]} words={[when(17.12, 18.15), when(18.95, 19.85), during('third', 0.45, 1.4)][i]}>
          <blockquote className="d q">{q.text.split(' ').map((w, j) => <span key={j}><b>{w}</b>{' '}</span>)}</blockquote>
          <figcaption><strong>{q.name}</strong><br />{q.role}</figcaption>
        </Beam>)}
        <Beam className="quote award" at={during('award', 0.22, 0.55) + ',' + when(20.12, 20.42)} words={during('award', 0.45, 1.1)}>
          <h2 className="d q">{award.text.split(' ').map((w, j) => <span key={j}><b>{w}</b>{' '}</span>)}</h2>
          <ul>{award.lines.map(([a, b]) => <li key={a}><strong>{a}</strong> <span>{b}</span></li>)}</ul>
        </Beam>

        <Beam as="nav" label="Profiles" at={when(21.3, 21.65) + ',98,99'} className="links"><a className="tl" href={links.github} target="_blank" rel="noreferrer">GitHub</a><a className="tl" href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></Beam>
        <button type="button" className="btn c" data-r="bc"><span>Contact</span></button>
        <a className="btn c" data-r="be" href={links.email}><span>Email</span></a>
        <a className="btn" data-r="br" href={links.resume} target="_blank" rel="noreferrer"><span>Resume</span></a>
      </div>
    </div>
    </div>
    <Contact />
  </main>;
}
