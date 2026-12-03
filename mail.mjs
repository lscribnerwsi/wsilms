// Shared email helpers: sender name, Cc/Bcc lists and Eastern-time schedule checks.
export const OK_DOMAIN = /@(wsitalent\.com|cjsearchgroup\.com)$/i;
export const list = (v) => String(v || '').split(/[,;\s]+/).map(x => x.trim()).filter(x => OK_DOMAIN.test(x));
// The address people see. EMAIL_FROM_ADDRESS (e.g. training@wsitalent.com) must be set up as a "Send mail as"
// address on the GMAIL_USER account; otherwise Gmail shows the GMAIL_USER address instead.
export const fromAddress = (user) => (process.env.EMAIL_FROM_ADDRESS || '').trim() || user;
export const fromHeader = (name, user) => `${String(name || process.env.EMAIL_FROM_NAME || 'WSI Training').replace(/[<>"\r\n]/g, '').slice(0, 80) || 'WSI Training'} <${fromAddress(user)}>`;
export const replyTo = (user) => fromAddress(user);
// Cc: the template's list if it has one (an empty list means no Cc); older data falls back to copying the training inbox.
export const ccFor = (cfg, to, user) => {
  const raw = cfg && cfg.cc != null ? list(cfg.cc) : [user];
  const toL = [].concat(to).map(x => String(x).toLowerCase());
  const out = raw.filter(x => !toL.includes(x.toLowerCase()));
  return out.length ? out.join(', ') : undefined;
};
export const bccFor = (cfg) => { const b = list(cfg && cfg.bcc); return b.length ? b.join(', ') : undefined; };
// Is it the chosen hour and weekday in Eastern time?
export const dueNow = (cfg, defHour = 9, defDays = [1, 2, 3, 4, 5]) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date()).map(p => [p.type, p.value]));
  const hour = Number(parts.hour), wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  const want = cfg && cfg.hour != null ? Number(cfg.hour) : defHour, days = cfg && Array.isArray(cfg.days) ? cfg.days : defDays;
  return hour === want && days.includes(wd);
};
export const easternToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
