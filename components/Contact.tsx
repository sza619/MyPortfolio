'use client';
import { useState, type FormEvent } from 'react';
import { contact, links } from '@/lib/content';

type Routes = { ok?: boolean; mailed?: boolean; saved?: boolean; alerted?: boolean };

/** The server answers once one route has the message. With `check` it waits and reports on all three. */
async function store(f: Record<string, string | boolean>): Promise<Routes> {
  const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
  return r.json().catch(() => ({}));
}

export default function Contact() {
  const [state, set] = useState<'idle' | 'busy' | 'sent' | 'rest' | 'failed'>('idle');
  const [report, setReport] = useState(''); // only with ?check in the address
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (state === 'busy') return;
    if (f.website) { set('sent'); return; } // only bots fill the hidden field
    set('busy');
    const check = location.search.includes('check'), say = (ok?: boolean) => (ok ? 'delivered' : 'failed');
    // hold the sending state for a beat, so a fast reply still reads as "sent" and not as a flicker
    const [d] = await Promise.all([store({ ...f, check }).catch((): Routes => ({})), new Promise((r) => setTimeout(r, 700))]);
    if (check) setReport(`Email ${say(d.mailed)}. Firebase ${say(d.saved)}. Telegram ${say(d.alerted)}.`);
    if (d.ok) { form.reset(); set('sent'); setTimeout(() => set((v) => (v === 'sent' ? 'rest' : v)), 3500); } else set('failed');
  }
  return <section className="contact" id="contact" data-r="contact" aria-labelledby="contact-title"><div>
    <div><h2 className="d" id="contact-title">{contact.title}</h2><p className="lead">{contact.line}</p></div>
    <form onSubmit={send} className={state} aria-busy={state === 'busy'} onInput={() => state !== 'busy' && set('idle')}>
      <label>Name<input name="name" autoComplete="name" required maxLength={100} placeholder="Your name" /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={200} placeholder="you@company.com" /></label>
      <label>Message<textarea name="message" required maxLength={4000} placeholder="The role, the team, anything" /></label>
      <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className={`btn send ${state}`} aria-disabled={state === 'busy'}><span>
        <i className="beam" />
        <b key={state}>{state === 'busy' ? 'Sending' : state === 'sent' ? <><svg width="24" height="20" viewBox="0 0 24 20" aria-hidden="true"><path d="M2 10.500L9 17.500L22 2.500" pathLength="1" /></svg>Sent</> : 'Send message'}</b>
      </span></button>
      <p className={`note ${state === 'failed' ? 'bad' : ''}`} role="status">{state === 'sent' || state === 'rest' ? contact.sent : state === 'failed' ? <>That didn’t go through. Please email <a href={links.email}>{links.email.slice(7)}</a>.</> : null} {report}</p>
    </form>
    <footer><a className="tl" href={links.resume} target="_blank" rel="noreferrer">Resume</a><a className="tl" href={links.email}>Email</a><a className="tl" href={links.github} target="_blank" rel="noreferrer">GitHub</a><a className="tl" href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></footer>
  </div></section>;
}
