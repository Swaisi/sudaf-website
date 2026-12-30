// Pictures uploaded from the content dashboard. Names are random and never reused, so a picture is cached for good.

import { bget } from './_lib/core.js';

const TYPE = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

export async function GET(request) {
  const f = new URL(request.url).searchParams.get('f') || '';
  const m = /^[a-f0-9]{24}\.(webp|jpg|png)$/.exec(f);
  const buf = m ? await bget('media/' + f) : null;
  if (!buf) return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=60' } });
  return new Response(buf, { status: 200, headers: { 'content-type': TYPE[m[1]], 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
}
