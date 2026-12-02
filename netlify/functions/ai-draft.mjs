// Drafts module lessons from an SOP (pasted text and/or a PDF) using Claude.
// Needs ANTHROPIC_API_KEY set in Netlify (see README).
const SPEC = 'You write short workplace training modules for WSI, a staffing company. Return ONLY a JSON object {"lessons": [...]} and nothing else. Lesson shapes: ' +
  '{"type":"text","title":"","mins":3,"paras":["paragraph"],"bullets":[["heading","detail"]]} | ' +
  '{"type":"steps","title":"","mins":3,"intro":"","steps":[{"title":"","text":""}]} | ' +
  '{"type":"flashcards","title":"","mins":2,"intro":"Tap each card to flip it.","cards":[["label","front","back"]]} | ' +
  '{"type":"scenario","title":"","mins":3,"outro":"","steps":[{"prompt":"","choices":[["choice", true, "feedback"],["choice", false, "feedback"]]}]} | ' +
  '{"type":"quiz","title":"Knowledge check","mins":3,"questions":[{"q":"","o":["","","",""],"a":0,"e":"explanation"}]}. ' +
  'Build 4 to 6 lessons: readings or step-by-step lessons from the source, one scenario, and end with a 4 to 6 question quiz ("a" is the index of the right option). Use only facts in the source. Where something important is missing, write [CONFIRM: what to check] instead of guessing. Plain, friendly language.';

// Video lessons: scenes for the in-app video player (Scout narration or animated graphics).
const VIDEO_SPEC = (style) => 'You write short narrated training videos for WSI, a staffing company. Return ONLY a JSON object {"scenes":[{"layout":"title|bullets|steps|callout","heading":"","points":[""],"narration":"","anim":"rise|slide|pop|fade|type"}]} and nothing else. ' +
  'Write 5 to 8 scenes, about 2 to 3 minutes of narration in total. Scene 1 is a "title" scene (points[0] is a one-line subtitle). The last scene recaps the key points. Use "steps" for ordered procedures, "bullets" for lists, "callout" for one key fact (points[0] is the fact in a few words, points[1] a short label). ' +
  'Headings under 7 words. At most 4 points per scene, each under 12 words. Narration is 1 to 3 short spoken sentences per scene that match what is on screen; spell out numbers and times as they would be spoken. ' +
  'Use only facts in the source. Never invent deadlines, numbers or system steps; where something important is missing write [CONFIRM: what to check] instead. ' +
  (style === 'scout' ? "The narrator is Scout, WSI's friendly puppy mascot: warm, upbeat, first person (\"Let's fetch...\"), at most one or two light dog puns, but procedures stay exact and plain." : 'The narrator is a clear, friendly, professional voice.');

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json({ error: 'AI is not set up yet. Add ANTHROPIC_API_KEY in Netlify.' }, { status: 501 });
  const { source = '', pdf, mode, style } = await req.json().catch(() => ({}));
  const video = mode === 'video';
  const content = [];
  if (pdf) content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdf } });
  content.push({ type: 'text', text: String(source).slice(0, 60000) });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5', max_tokens: video ? 4000 : 6000, system: video ? VIDEO_SPEC(style) : SPEC, messages: [{ role: 'user', content }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return Response.json({ error: (j.error && j.error.message) || 'AI request failed' }, { status: 502 });
  const txt = (j.content || []).map(c => c.text || '').join('');
  try {
    const out = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
    return Response.json(video ? { scenes: out.scenes || [] } : { lessons: out.lessons || [] });
  } catch {
    return Response.json({ error: 'the AI reply was not in the expected format. Try again.' }, { status: 502 });
  }
};

export const config = { path: '/api/ai-draft' };
