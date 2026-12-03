// Runs every hour and sends at the time, on the days and with the lead time set on the "New week unlocked"
// email template (default 9 a.m. Eastern on weekdays, the morning the week opens). Emails each person that
// week's trainings with a link to log in. From name, Cc and Bcc come from the template.
import { getStore } from '@netlify/blobs';
import nodemailer from 'nodemailer';
import { fromHeader, ccFor, bccFor, dueNow, easternToday, replyTo } from '../lib/mail.mjs';

const OK_DOMAIN = /@(wsitalent\.com|cjsearchgroup\.com)$/i;
const day = (s) => new Date(s + 'T12:00:00');
const fmt = (s) => day(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default async () => {
  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return console.log('Email not configured; skipping.');
  const store = getStore({ name: 'wsi-data', consistency: 'strong' });
  const sched = await store.get('schedule', { type: 'json' });
  if (!sched || !sched.email || !sched.email.auto) return console.log('Automatic emails are off.');
  if (sched.newWeek && sched.newWeek.auto === false) return console.log('New-week emails are off.');
  if (!dueNow(sched.newWeek)) return console.log('Not the scheduled hour for new-week emails.');
  const lead = Math.max(0, Number((sched.newWeek && sched.newWeek.lead) || 0));
  const tpl = sched.newWeek || { subject: 'Week {week} of your training is open', body: 'Hi {first},\n\nWeek {week} of your training is now available:\n\n{list}\n\nLog in to start:\n{link}\n\nThanks,\nKatelyn' };
  const log = (await store.get('newweek-log', { type: 'json' })) || {};
  const now = new Date(), todayS = easternToday();
  const site = process.env.URL || '';
  const t = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
  const from = fromHeader(tpl.fromName, user);
  let sent = 0;
  for (const p of sched.people || []) {
    if (!OK_DOMAIN.test(p.email || '')) continue;
    // Weeks 2 and later that opened today, or over the weekend (up to 3 days ago), not yet emailed.
    const byOpen = {};
    (p.items || []).forEach(i => {
      if (!i.opens || !i.week || i.week < 2 || i.progress >= 100) return;
      const age = (day(todayS) - day(i.opens)) / 864e5;
      if (age < -lead || age > 3) return;
      (byOpen[i.opens] = byOpen[i.opens] || []).push(i);
    });
    for (const opens of Object.keys(byOpen)) {
      const key = p.email.toLowerCase() + '|' + opens;
      if (log[key]) continue;
      const items = byOpen[opens], week = Math.min(...items.map(i => i.week));
      const fill = (s) => String(s || '')
        .replace(/\{first\}/g, p.name.split(' ')[0])
        .replace(/\{week\}/g, String(week))
        .replace(/\{trainings\}/g, items.map(i => i.title).join(', '))
        .replace(/\{list\}/g, items.map(i => `• ${i.title} (due ${fmt(i.due)})`).join('\n'))
        .replace(/\{link\}/g, `${site}/WSI%20Training.dc.html`);
      await t.sendMail({ from, replyTo: replyTo(user), to: p.email, cc: ccFor(tpl, p.email, user), bcc: bccFor(tpl), subject: fill(tpl.subject).slice(0, 200), text: fill(tpl.body).slice(0, 20000) });
      log[key] = todayS; sent++;
    }
  }
  // Keep the log small: drop entries older than 60 days.
  Object.keys(log).forEach(k => { if ((day(todayS) - day(log[k])) / 864e5 > 60) delete log[k]; });
  await store.setJSON('newweek-log', log);
  console.log(`New-week emails sent: ${sent}`);
};

export const config = { schedule: '0 * * * *' };
