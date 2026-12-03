// Sends emails from the training Gmail account. Each email's template sets the From name, Cc and Bcc.
// Needs GMAIL_USER and GMAIL_APP_PASSWORD set in Netlify (see README).
import nodemailer from 'nodemailer';
import { getUser, deny } from '../lib/auth.mjs';
import { fromHeader, ccFor, bccFor, replyTo, fromAddress } from '../lib/mail.mjs';

const OK_DOMAIN = /@(wsitalent\.com|cjsearchgroup\.com)$/i;

export default async (req) => {
  // GET: tells admins which address emails will come from (for the preview).
  if (req.method === 'GET') { const me0 = await getUser(req); if (!me0 || !me0.isStaff) return deny(me0 ? 403 : 401); const u0 = process.env.GMAIL_USER || ''; return Response.json({ from: u0 ? fromAddress(u0) : '', configured: !!(u0 && process.env.GMAIL_APP_PASSWORD) }); }
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const me = await getUser(req);
  if (!me) return deny(401);
  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return Response.json({ error: 'email is not set up yet. Add GMAIL_USER and GMAIL_APP_PASSWORD in Netlify.' }, { status: 501 });
  const { messages = [] } = await req.json().catch(() => ({}));
  if (!messages.length || messages.length > 300) return Response.json({ error: 'no messages to send' }, { status: 400 });
  const t = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
  let sent = 0, skipped = 0;
  for (const m of messages) {
    const to = String(m.to || '').split(/[,;]\s*/).map(x => x.trim()).filter(x => OK_DOMAIN.test(x)) // internal addresses only
      .filter(x => me.isStaff || x.toLowerCase() === user.toLowerCase() || x.toLowerCase() === fromAddress(user).toLowerCase()); // learners can only email the training inbox
    if (!to.length) { skipped++; continue; }
    // Learners can't change the sender or add copies; staff use the template's settings.
    const cfg = me.isStaff ? m : {};
    const cc = me.isStaff ? ccFor(m, to, user) : (to.some(x => x.toLowerCase() === user.toLowerCase()) ? undefined : user);
    await t.sendMail({ from: fromHeader(cfg.fromName, user), replyTo: replyTo(user), to: to.join(', '), cc, bcc: me.isStaff ? bccFor(m) : undefined, subject: String(m.subject || '').slice(0, 200), text: String(m.text || '').slice(0, 20000) });
    sent++;
  }
  return Response.json({ ok: true, sent, skipped });
};

export const config = { path: '/api/email' };
