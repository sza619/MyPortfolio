'use client';
import { useState, type FormEvent } from 'react';
import { contact, links } from '@/lib/content';

// EmailJS ids are public by design: they only allow sending through this one template.
const MAIL = { service_id: 'service_q94h7z8', template_id: 'template_y97jscz', user_id: 'aiEsxDHJHs58QZ_iZ' };

async function mail(f: Record<string, string>) {
  const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...MAIL, template_params: { from_name: f.name, from_email: f.email, to_email: 'syed.zain4401@gmail.com', message: f.message } }) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 140)}`);
}
async function store(f: Record<string, string>): Promise<{ saved?: boolean; alerted?: boolean }> {
  const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw d;
  return d;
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
    // Email, and Firebase with the Telegram alert, go out side by side. One arriving is enough.
    const done = await Promise.allSettled([mail(f), store(f)]);
    if (location.search.includes('check')) {
      const [m, s] = done, d = (s.status === 'fulfilled' ? s.value : s.reason) as { saved?: boolean; alerted?: boolean } | undefined, say = (ok?: boolean) => (ok ? 'delivered' : 'failed');
      setReport(`Email ${m.status === 'fulfilled' ? 'delivered' : `failed (${m.reason instanceof Error ? m.reason.message : 'unknown'})`}. Firebase ${say(d?.saved)}. Telegram ${say(d?.alerted)}.`);
    }
    if (done.some((d) => d.status === 'fulfilled')) { form.reset(); set('sent'); } else set('failed');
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
