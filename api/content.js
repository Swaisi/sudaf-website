// What the public pages read: the published content, without hidden items.
// Cached at the CDN so visitors do not reach the store: about one read every 10 minutes per region at most.
// With ?draft=1 and a dashboard session it returns the unpublished draft instead (never cached).

import { session, loadDraft, loadLive } from './_lib/core.js';
import { SECTION_KEYS } from '../src/contentDefaults.js';

const shown = (data) => {
  const out = {};
  for (const k of SECTION_KEYS) {
    const v = data && data[k];
    if (!v || typeof v !== 'object') continue;
    out[k] = { ...v };
    for (const [n, a] of Object.entries(v)) if (Array.isArray(a) && a.length && typeof a[0] === 'object') out[k][n] = a.filter((x) => x && !x.hidden);
    if (Array.isArray(v.items)) out[k].items = v.items.filter((x) => x && !x.hidden);
  }
  return out;
};
// Browsers always ask again; only the CDN keeps a copy (10 minutes, then it refreshes in the background).
const json = (o, cdn) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cdn ? 'public, max-age=0, must-revalidate' : 'private, no-store', ...(cdn ? { 'vercel-cdn-cache-control': cdn } : {}), 'x-content-type-options': 'nosniff' } });

export async function GET(request) {
  const url = new URL(request.url);
  if (url.searchParams.get('draft') === '1') {
    const s = await session(request);
    if (s) {
      const rec = (await loadDraft()) || (await loadLive());
      return json({ t: rec ? rec.t : 0, preview: true, data: shown(rec && rec.data) }, '');
    }
    return json({ t: 0, preview: false, denied: true, data: {} }, '');
  }
  const live = await loadLive();
  return json({ t: live ? live.t : 0, data: shown(live && live.data) }, 'max-age=600, stale-while-revalidate=86400');
}
