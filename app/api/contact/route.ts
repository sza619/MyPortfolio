import { after } from 'next/server';

/*
 * Emails a message through Resend, saves it in Firestore and sends a Telegram alert.
 * The Firebase web key is public by design. The rest are secrets and live only in Vercel:
 * RESEND_API_KEY, TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID.
 */
const INBOX = 'syed.zain4401@gmail.com';
const PROJECT = 'project-leads-786';
const KEY = 'AIzaSyARttl6EjON8-pAh_hbolO2GEM5ouTZkTA';
const DOCS = `projects/${PROJECT}/databases/(default)/documents`;

type Lead = { name: string; email: string; message: string };

async function save(lead: Lead) {
  const id = crypto.randomUUID().replaceAll('-', '').slice(0, 20), text = (v: string) => ({ stringValue: v });
  const r = await fetch(`https://firestore.googleapis.com/v1/${DOCS}:commit?key=${KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Referer: 'https://syed-zain.vercel.app/' }, signal: AbortSignal.timeout(8000),
    body: JSON.stringify({ writes: [{ update: { name: `${DOCS}/contactMessages/${id}`, fields: { name: text(lead.name), email: text(lead.email), message: text(lead.message), source: text('portfolio') } }, updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] }),
  });
  if (!r.ok) throw new Error(`Firestore ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

async function mail(lead: Lead) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('Resend is not set up');
  // resend.dev may only write to the Resend account's own address, which is all this needs
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(8000),
    body: JSON.stringify({ from: 'Portfolio <onboarding@resend.dev>', to: [INBOX], reply_to: lead.email, subject: `Portfolio message from ${lead.name.replace(/\s+/g, ' ')}`, text: `${lead.message}\n\n${lead.name}\n${lead.email}` }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

async function alert(lead: Lead) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) throw new Error('Telegram is not set up');
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
    body: JSON.stringify({ chat_id: chat, text: `New message from your portfolio\n\nName: ${lead.name}\nEmail: ${lead.email}\n\n${lead.message}`.slice(0, 4000) }),
  });
  if (!r.ok) throw new Error(`Telegram ${r.status}`);
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null, take = (k: string, max: number) => (typeof b?.[k] === 'string' ? (b[k] as string).trim().slice(0, max) : '');
  const lead = { name: take('name', 100), email: take('email', 200), message: take('message', 4000) };
  if (take('website', 10)) return Response.json({ ok: true });
  if (!lead.name || !lead.message || !/^\S+@\S+\.\S+$/.test(lead.email)) return Response.json({ ok: false }, { status: 400 });
  const routes = [mail(lead), save(lead), alert(lead)], all = Promise.allSettled(routes);
  const log = (r: PromiseSettledResult<void>) => { if (r.status === 'rejected') console.error(String(r.reason)); };
  if (b?.check !== true) {
    // Answer as soon as one route has the message. The others finish after the reply.
    after(async () => { (await all).forEach(log); });
    const ok = await Promise.any(routes).then(() => true, () => false);
    return Response.json({ ok }, { status: ok ? 200 : 502 });
  }
  const done = await all; done.forEach(log);
  const [mailed, saved, alerted] = done.map((r) => r.status === 'fulfilled');
  return Response.json({ ok: mailed || saved || alerted, mailed, saved, alerted });
}
