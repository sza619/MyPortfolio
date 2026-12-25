'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { contact, links } from '@/lib/content';
import { Thanks, firstName } from '@/lib/thanks';

type Routes = { ok?: boolean; mailed?: boolean; saved?: boolean; alerted?: boolean };

/** The server answers once one route has the message. With `check` it waits and reports on all three. */
async function store(f: Record<string, string | boolean>): Promise<Routes> {
  const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
  return r.json().catch(() => ({}));
}

export default function Contact() {
  const [state, set] = useState<'idle' | 'busy' | 'sent' | 'failed'>('idle');
  const [scene, setScene] = useState<'off' | 'away' | 'landing' | 'thanks'>('off'), [who, setWho] = useState('');
  const [report, setReport] = useState(''); // only with ?check in the address
  const dialog = useRef<HTMLDialogElement>(null), canvas = useRef<HTMLCanvasElement>(null), done = useRef<HTMLButtonElement>(null), show = useRef<Thanks | null>(null);

  useEffect(() => () => show.current?.stop(), []);
  useEffect(() => { if (scene === 'thanks') done.current?.focus({ preventScroll: true }); }, [scene]);
  const warm = () => (show.current ??= new Thanks(canvas.current!)); // set up on first focus, ready long before Send

  function open() { document.documentElement.style.overflow = 'hidden'; dialog.current!.showModal(); }
  function close() {
    setScene('off');
    setTimeout(() => { dialog.current?.close(); document.documentElement.style.overflow = ''; show.current?.stop(); }, 380);
  }

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget, f = Object.fromEntries(new FormData(el)) as Record<string, string>;
    if (state === 'busy') return;
    if (f.website) { set('sent'); return; } // only bots fill the hidden field
    const s = warm(), lead = { name: f.name, email: f.email, message: f.message }, moving = s.works && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    set('busy'); setWho(firstName(f.name)); (document.activeElement as HTMLElement | null)?.blur();
    const check = location.search.includes('check'), say = (ok?: boolean) => (ok ? 'delivered' : 'failed');
    const reply = store({ ...f, check }).catch((): Routes => ({}));
    if (moving) { open(); s.start(el.getBoundingClientRect(), lead); requestAnimationFrame(() => setScene('away')); }
    const d = await reply;
    if (check) setReport(`Email ${say(d.mailed)}. Firebase ${say(d.saved)}. Telegram ${say(d.alerted)}.`);
    if (!d.ok) { if (moving) { await s.giveBack(); close(); } set('failed'); return; }
    if (moving) await s.land(() => setScene('landing')); else { open(); if (s.works) s.still(lead); }
    el.reset(); set('sent'); setScene('thanks');
  }
  return <section className="contact" id="contact" data-r="contact" aria-labelledby="contact-title"><div>
    <div><h2 className="d" id="contact-title">{contact.title}</h2><p className="lead">{contact.line}</p></div>
    <form onSubmit={send} className={state} aria-busy={state === 'busy'} onFocus={warm} onInput={() => state !== 'busy' && set('idle')}>
      <label>Name<input name="name" autoComplete="name" required maxLength={100} placeholder="Your name" /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={200} placeholder="you@company.com" /></label>
      <label>Message<textarea name="message" required maxLength={4000} placeholder="The role, the project, anything" /></label>
      <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className={`btn send ${state}`} aria-disabled={state === 'busy'}><span>
        <i className="beam" />
        <b key={state}>{state === 'busy' ? 'Sending' : 'Send message'}</b>
      </span></button>
      <p className={`note ${state === 'failed' ? 'bad' : ''}`} role="status">{state === 'sent' ? contact.sent : state === 'failed' ? <>That didn’t go through. Please email <a href={links.email}>{links.email.slice(7)}</a>.</> : null} {report}</p>
    </form>
    <footer><a className="tl" href={links.resume} target="_blank" rel="noreferrer">Resume</a><a className="tl" href={links.email}>Email</a><a className="tl" href={links.github} target="_blank" rel="noreferrer">GitHub</a><a className="tl" href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></footer>
  </div>
    <dialog ref={dialog} className={`away ${scene}`} aria-label={scene === 'thanks' ? 'Message sent' : 'Sending your message'} onCancel={(e) => { e.preventDefault(); if (scene === 'thanks') close(); }} onPointerMove={(e) => show.current?.point(e.clientX)}>
      <canvas ref={canvas} aria-hidden="true" />
      <p className="going" aria-hidden={scene !== 'away'}>Sending</p>
      <div className="arrived" role="status">{scene === 'thanks' ? <h2 className="d">Thank you{who ? `, ${who}` : ''}.</h2> : null}</div>
      <button ref={done} type="button" className="btn" onClick={close} tabIndex={scene === 'thanks' ? 0 : -1}><span>Done</span></button>
    </dialog>
  </section>;
}
