// おうちメモ：レシピ読み込み用の中継（Cloudflare Workers・無料プランで動きます）
// アプリから渡されたレシピページのURLを代わりに読みに行き、中身をアプリに返します。
// 下の ALLOWED_ORIGIN を自分のアプリのURL（https://ユーザー名.github.io）に書き換えてください。

const ALLOWED_ORIGIN = 'https://ユーザー名.github.io';

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET') return new Response('GET only', { status: 405, headers: cors });
    if (origin && origin !== ALLOWED_ORIGIN) return new Response('forbidden', { status: 403, headers: cors });

    const target = new URL(request.url).searchParams.get('url') || '';
    let u;
    try { u = new URL(target); } catch { return new Response('bad url', { status: 400, headers: cors }); }
    if (u.protocol !== 'https:') return new Response('https only', { status: 400, headers: cors });

    // インスタなどはSNSのリンクプレビュー用の名乗り方のほうが説明文を返してくれやすい
    const ua = /instagram\.com|facebook\.com|threads\.net/.test(u.hostname)
      ? 'facebookexternalhit/1.1'
      : 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

    const res = await fetch(u.toString(), { headers: { 'User-Agent': ua, 'Accept-Language': 'ja,en;q=0.8' }, redirect: 'follow' });
    const type = res.headers.get('content-type') || '';
    if (!type.includes('html')) return new Response('not html', { status: 415, headers: cors });
    const body = await res.text();
    return new Response(body.slice(0, 3_000_000), {
      status: res.status,
      headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'max-age=3600' },
    });
  },
};
