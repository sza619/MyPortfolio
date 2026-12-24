'use client';
import { useState, type FormEvent } from 'react';
import { contact, links } from '@/lib/content';

type Routes = { mailed?: boolean; saved?: boolean; alerted?: boolean };

/** Resolves with which routes delivered. Any one of them is enough for the visitor. */
async function store(f: Record<string, string>): Promise<Routes> {
  const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
  return r.json().catch(() => ({}));
}

export default function Contact() {
  const [state, set] = useState<'idle' | 'busy' | 'sent' | 'failed'>('idle');
  const [report, setReport] = useState(''); // only with ?check in the address
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (state === 'busy') return;
    if (f.website) { set('sent'); return; } // only bots fill the hidden field
    set('busy');
    const d: Routes = await store(f).catch(() => ({})), say = (ok?: boolean) => (ok ? 'delivered' : 'failed');
    if (location.search.includes('check')) setReport(`Email ${say(d.mailed)}. Firebase ${say(d.saved)}. Telegram ${say(d.alerted)}.`);
    if (d.mailed || d.saved || d.alerted) { form.reset(); set('sent'); } else set('failed');
  }
  return <section className="contact" id="contact" data-r="contact" aria-labelledby="contact-title"><div>
    <div><h2 className="d" id="contact-title">{contact.title}</h2><p className="lead">{contact.line}</p></div>
    <form onSubmit={send}>
      <label>Name<input name="name" autoComplete="name" required maxLength={100} placeholder="Your name" /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={200} placeholder="you@company.com" /></label>
      <label>Message<textarea name="message" required maxLength={4000} placeholder="The role, the team, anything" /></label>
      <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="btn" disabled={state === 'busy'}><span>{state === 'busy' ? 'Sending' : 'Send message'}</span></button>
      <p className={`note ${state === 'failed' ? 'bad' : ''}`} role="status">{state === 'sent' ? contact.sent : state === 'failed' ? <>That didn’t go through. Please email <a href={links.email}>{links.email.slice(7)}</a>.</> : null} {report}</p>
    </form>
    <footer><a className="tl" href={links.resume} target="_blank" rel="noreferrer">Resume</a><a className="tl" href={links.email}>Email</a><a className="tl" href={links.github} target="_blank" rel="noreferrer">GitHub</a><a className="tl" href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></footer>
  </div></section>;
}
