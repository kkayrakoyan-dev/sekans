// Sekans aktarıcısı: TMDB'ye senin yerine bağlanır (TMDB'nin engellendiği ağlar için).
// İsteğe bağlı gizli değişken: TMDB_TOKEN (TMDB "API Okuma Erişim Jetonu").
const ALLOWED = ['https://kkayrakoyan-dev.github.io', 'http://localhost:5173', 'http://localhost:4173'];

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
      'Access-Control-Allow-Headers': 'Authorization',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      Vary: 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'GET') return new Response('Yalnızca GET', { status: 405, headers: cors });

    const url = new URL(req.url);
    let target, ttl;
    if (url.pathname.startsWith('/3/')) {
      // API isteklerini yalnızca uygulamanın kendisi yapabilsin
      if (!ALLOWED.includes(origin)) return new Response('İzin yok', { status: 403, headers: cors });
      target = new URL('https://api.themoviedb.org' + url.pathname + url.search);
      ttl = 3600;
    } else if (url.pathname.startsWith('/t/p/')) {
      target = new URL('https://image.tmdb.org' + url.pathname);
      ttl = 60 * 60 * 24 * 30;
    } else {
      return new Response('Sekans aktarıcısı çalışıyor.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }

    const headers = {};
    const auth = req.headers.get('Authorization');
    if (auth) headers.Authorization = auth;
    else if (env.TMDB_TOKEN && !target.searchParams.has('api_key')) headers.Authorization = 'Bearer ' + env.TMDB_TOKEN;

    const r = await fetch(target, { headers, cf: { cacheEverything: true, cacheTtl: ttl } });
    const out = new Response(r.body, r);
    for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
    return out;
  },
};

