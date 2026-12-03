// Runs when someone signs in with Google for the first time. Only WSI accounts are let in.
const OK_DOMAIN = /@(wsitalent\.com|cjsearchgroup\.com)$/i;
export const handler = async (event) => {
  let user = {};
  try { user = JSON.parse(event.body || '{}').user || {}; } catch {}
  if (!OK_DOMAIN.test(String(user.email || ''))) return { statusCode: 403, body: 'This site is for WSI Google accounts only.' };
  return { statusCode: 200, body: JSON.stringify({ app_metadata: { ...(user.app_metadata || {}) } }) };
};
