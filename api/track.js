const SUPABASE_URL = 'https://mkigaykrqvlbnfmvtzed.supabase.co';
const SUPABASE_KEY = 'sb_publishable_7utm6WAXYjHTBBwSDGsnYQ_U3OpnOK4';
const ROUTES = new Set(['home', 'hino', 'liturgia', 'liturgia_item', 'temas', 'tema', 'partilhar', 'favoritos', 'procura']);

function parseUA(ua) {
  ua = ua || '';
  const device = /ipad|tablet|playbook|silk/i.test(ua)
    ? 'tablet'
    : /mobi|iphone|ipod|android/i.test(ua)
      ? 'mobile'
      : 'desktop';
  const browser = /edg\//i.test(ua)
    ? 'Edge'
    : /opr\/|opera/i.test(ua)
      ? 'Opera'
      : /samsungbrowser/i.test(ua)
        ? 'Samsung Internet'
        : /firefox|fxios/i.test(ua)
          ? 'Firefox'
          : /chrome|crios/i.test(ua)
            ? 'Chrome'
            : /safari/i.test(ua)
              ? 'Safari'
              : 'Outro';
  const os = /android/i.test(ua)
    ? 'Android'
    : /iphone|ipad|ipod/i.test(ua)
      ? 'iOS'
      : /windows/i.test(ua)
        ? 'Windows'
        : /mac os x|macintosh/i.test(ua)
          ? 'macOS'
          : /linux/i.test(ua)
            ? 'Linux'
            : 'Outro';
  return { device, browser, os };
}

const str = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);
function decodeHeader(v) {
  if (!v) return null;
  try {
    return decodeURIComponent(v);
  } catch (e) {
    return v;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method' });
  }
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (e) {
      body = null;
    }
  }
  if (!body || !Array.isArray(body.events)) return res.status(400).json({ error: 'bad payload' });
  const vid = str(body.vid, 64);
  if (!vid || vid.length < 8) return res.status(400).json({ error: 'bad vid' });

  const h = req.headers || {};
  const geo = {
    country: str(h['x-vercel-ip-country'], 8),
    region: decodeHeader(str(h['x-vercel-ip-country-region'], 80)),
    city: decodeHeader(str(h['x-vercel-ip-city'], 80)),
  };
  const ua = parseUA(h['user-agent']);

  const events = body.events
    .slice(0, 25)
    .map((e) => {
      if (!e || typeof e !== 'object') return null;
      return {
        eid: str(e.eid, 64),
        event: e.event === 'install' ? 'install' : 'view',
        route: ROUTES.has(e.route) ? e.route : null,
        ref: str(e.ref, 80),
        lang: str(e.lang, 40),
        label: str(e.label, 160),
        ts: typeof e.ts === 'number' && isFinite(e.ts) ? e.ts : Date.now(),
        referrer: str(e.referrer, 100),
        tz: str(e.tz, 60),
        ...geo,
        ...ua,
      };
    })
    .filter(Boolean);
  if (!events.length) return res.status(204).end();

  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/registar_eventos', {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_vid: vid, p_eventos: events }),
    });
    if (!r.ok) return res.status(502).json({ error: 'store failed' });
    return res.status(204).end();
  } catch (e) {
    return res.status(502).json({ error: 'store failed' });
  }
};
