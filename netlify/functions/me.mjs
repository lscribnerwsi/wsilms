// Tells the page who is signed in and what they can do.
import { getUser, deny } from '../lib/auth.mjs';
export default async (req) => {
  const u = await getUser(req);
  if (!u) return deny(401);
  return Response.json(u);
};
export const config = { path: '/api/me' };
