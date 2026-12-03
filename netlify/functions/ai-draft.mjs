// Drafts module lessons from an SOP (pasted text and/or a PDF) using Claude.
// Needs ANTHROPIC_API_KEY set in Netlify (see README).
const SPEC = 'You write short workplace training modules for WSI, a staffing company. Return ONLY a JSON object {"lessons": [...]} and nothing else. Lesson shapes: ' +
  '{"type":"text","title":"","mins":3,"paras":["paragraph"],"bullets":[["heading","detail"]]} | ' +
  '{"type":"steps","title":"","mins":3,"intro":"","steps":[{"title":"","text":""}]} | ' +
  '{"type":"flashcards","title":"","mins":2,"intro":"Tap each card to flip it.","cards":[["label","front","back"]]} | ' +
  '{"type":"scenario","title":"","mins":3,"outro":"","steps":[{"prompt":"","choices":[["choice", true, "feedback"],["choice", false, "feedback"]]}]} | ' +
  '{"type":"quiz","title":"Knowledge check","mins":3,"questions":[{"q":"","o":["","","",""],"a":0,"e":"explanation"}]}. ' +
  'Build 4 to 6 lessons: readings or step-by-step lessons from the source, one scenario, and end with a 4 to 6 question quiz ("a" is the index of the right option). Use only facts in the source. Where something important is missing, write [CONFIRM: what to check] instead of guessing. Plain, friendly language.';

const SHAPES = {
  text: '{"type":"text","title":"","mins":3,"paras":["paragraph"],"bullets":[["heading","detail"]]}',
  steps: '{"type":"steps","title":"","mins":3,"intro":"","steps":[{"title":"","text":""}]}',
  flashcards: '{"type":"flashcards","title":"","mins":2,"intro":"Tap each card to flip it.","cards":[["label","front","back"]]}',
  scenario: '{"type":"scenario","title":"","mins":3,"outro":"","steps":[{"prompt":"","choices":[["choice", true, "feedback"],["choice", false, "feedback"]]}]}',
  quiz: '{"type":"quiz","title":"Knowledge check","mins":3,"questions":[{"q":"","o":["","","",""],"a":0,"e":"explanation"}]}',
};
const RULES = 'Use only facts in the source. Where something important is missing, write [CONFIRM: what to check] instead of guessing. Plain, friendly language.';
// Netlify stops a function after about 10 seconds, so a module is drafted in steps: a short plan, then each lesson on its own.
const PLAN_SPEC = 'You plan short workplace training modules for WSI, a staffing company. Return ONLY JSON {"lessons":[{"type":"text|steps|flashcards|scenario|quiz","title":"","focus":"one sentence on what this lesson covers"}]}. Plan 4 to 6 lessons: readings ("text") or step-by-step lessons ("steps") from the source, optionally one "flashcards", exactly one "scenario", and end with one "quiz". ' + RULES;
const LESSON_SPEC = (type, short) => 'You write one lesson of a short workplace training module for WSI, a staffing company. Return ONLY one JSON object in this shape and nothing else: ' + (SHAPES[type] || SHAPES.text) + '. ' +
  (type === 'quiz' ? (short ? '3' : '4 to 5') + ' questions; "a" is the index of the right option. ' : short ? 'Keep it brief: at most 3 items. ' : 'Keep it focused: at most 5 items. ') + RULES;

// Video lessons: scenes for the in-app video player (Scout narration or animated graphics).
const VIDEO_SPEC = (style) => 'You write short narrated training videos for WSI, a staffing company. Return ONLY a JSON object {"scenes":[{"layout":"title|bullets|steps|callout","heading":"","points":[""],"narration":"","anim":"rise|slide|pop|fade|type"}]} and nothing else. ' +
  'Write 5 to 8 scenes, about 2 to 3 minutes of narration in total. Scene 1 is a "title" scene (points[0] is a one-line subtitle). The last scene recaps the key points. Use "steps" for ordered procedures, "bullets" for lists, "callout" for one key fact (points[0] is the fact in a few words, points[1] a short label). ' +
  'Headings under 7 words. At most 4 points per scene, each under 12 words. Narration is 1 to 3 short spoken sentences per scene that match what is on screen; spell out numbers and times as they would be spoken. ' +
  'Use only facts in the source. Never invent deadlines, numbers or system steps; where something important is missing write [CONFIRM: what to check] instead. ' +
  (style === 'scout' ? "The narrator is Scout, WSI's friendly puppy mascot: warm, upbeat, first person (\"Let's fetch...\"), at most one or two light dog puns, but procedures stay exact and plain." : 'The narrator is a clear, friendly, professional voice.');

import { getUser, deny } from '../lib/auth.mjs';

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const me = await getUser(req);
  if (!me) return deny(401);
  if (!me.isStaff) return deny(403);
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json({ error: 'AI is not set up yet. Add ANTHROPIC_API_KEY in Netlify.' }, { status: 501 });
  const { source = '', pdf, mode, style, lesson, short } = await req.json().catch(() => ({}));
  const video = mode === 'video', plan = mode === 'plan', one = mode === 'lesson';
  const system = video ? VIDEO_SPEC(style) : plan ? PLAN_SPEC : one ? LESSON_SPEC(lesson && lesson.type, short) : SPEC;
  const maxTokens = video ? 2200 : plan ? 600 : one ? (short ? 700 : 1300) : 6000;
  const ask = one ? 'Write this lesson: ' + JSON.stringify({ type: lesson && lesson.type, title: lesson && lesson.title, focus: lesson && lesson.focus }) + '\n\n' : '';
  const content = [];
  if (pdf) content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdf } });
  content.push({ type: 'text', text: ask + String(source).slice(0, 60000) });
  // Stop just before Netlify's 10-second limit so the page gets a clear answer and can retry.
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 9300);
  let r;
  try { r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal: ctl.signal,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5', max_tokens: maxTokens, system, messages: [{ role: 'user', content }] }),
  }); } catch (e) { clearTimeout(timer); return Response.json({ error: 'the AI took too long to answer' }, { status: 504 }); }
  clearTimeout(timer);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return Response.json({ error: (j.error && j.error.message) || 'AI request failed' }, { status: 502 });
  const txt = (j.content || []).map(c => c.text || '').join('');
  try {
    const out = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
    return Response.json(video ? { scenes: out.scenes || [] } : one ? { lesson: out } : { lessons: out.lessons || [] });
  } catch {
    return Response.json({ error: 'the AI reply was not in the expected format. Try again.' }, { status: 502 });
  }
};

export const config = { path: '/api/ai-draft' };
