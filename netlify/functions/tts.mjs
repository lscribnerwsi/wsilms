// Natural voices for video lessons, from Google Cloud Text-to-Speech (Chirp 3: HD voices).
// Needs GOOGLE_TTS_API_KEY set in Netlify (see README). Each line is generated once and saved,
// so replays and other learners hear the saved copy at no extra cost.
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import { getUser, deny } from '../lib/auth.mjs';

const VOICE_OK = /^en-US-Chirp3-HD-[A-Za-z]{2,20}$/;

export default async (req) => {
  const key = process.env.GOOGLE_TTS_API_KEY;
  if (req.method === 'GET') return Response.json({ ok: true, google: !!key });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const me = await getUser(req);
  if (!me) return deny(401);
  if (!key) return Response.json({ error: 'Google voices are not set up yet. Add GOOGLE_TTS_API_KEY in Netlify.' }, { status: 501 });
  const { text = '', voice = '', rate = 1 } = await req.json().catch(() => ({}));
  const t = String(text).replace(/\s+/g, ' ').trim().slice(0, 1200);
  const v = String(voice);
  const r = Math.min(2, Math.max(0.5, Number(rate) || 1));
  if (!t) return Response.json({ error: 'no text' }, { status: 400 });
  if (!VOICE_OK.test(v)) return Response.json({ error: 'unknown voice' }, { status: 400 });

  const store = getStore('wsi-tts');
  const id = createHash('sha256').update(v + '|' + r + '|' + t).digest('hex').slice(0, 40);
  const cached = await store.get(id, { type: 'arrayBuffer' });
  if (cached) return new Response(cached, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Cache': 'hit' } });

  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 9000);
  let g;
  try {
    g = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(key), {
      method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: { text: t }, voice: { languageCode: 'en-US', name: v }, audioConfig: { audioEncoding: 'MP3', speakingRate: r } }),
    });
  } catch (e) { clearTimeout(timer); return Response.json({ error: 'Google took too long to answer' }, { status: 504 }); }
  clearTimeout(timer);
  const j = await g.json().catch(() => ({}));
  if (!g.ok || !j.audioContent) return Response.json({ error: (j.error && j.error.message) || 'Google voice request failed (' + g.status + ')' }, { status: 502 });
  const buf = Buffer.from(j.audioContent, 'base64');
  await store.set(id, buf).catch(() => {});
  return new Response(buf, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Cache': 'miss' } });
};

export const config = { path: '/api/tts' };
