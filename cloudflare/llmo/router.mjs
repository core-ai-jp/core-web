// LLMO: ホスト別の機械向けファイルを配る。_redirects はホストで分岐できないため、
// studio.core-ai.jp が会社サイト用の sitemap / llms.txt を返していた（2026-12-15 実測）。
const FILES = {
  '/robots.txt': ['/robots-', '.txt', 'text/plain; charset=utf-8'],
  '/llms.txt': ['/llms-', '.txt', 'text/plain; charset=utf-8'],
  '/pricing.md': ['/pricing-', '.md', 'text/markdown; charset=utf-8'],
  '/sitemap.xml': ['/sitemap-', '.xml', 'application/xml; charset=utf-8'],
};

// 画面側で道順を決めるページ。_redirects の「/master/* → /index.html」は無視されるのでここで受ける
const SPA = /^\/(master|billing|pulse)\/./;

export function machineFile(url) {
  const entry = Object.hasOwn(FILES, url.pathname) ? FILES[url.pathname] : null;
  if (!entry) return null;
  const site = url.hostname.startsWith('studio.') ? 'studio' : 'corp';
  return { path: `${entry[0]}${site}${entry[1]}`, type: entry[2] };
}

export function withLlmoRoutes(previousWorker) {
  return {
    ...previousWorker,
    async fetch(request, env, context) {
      const url = new URL(request.url);
      if (!['GET', 'HEAD'].includes(request.method)) return previousWorker.fetch(request, env, context);
      if (SPA.test(url.pathname)) return env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
      const file = machineFile(url);
      if (!file) return previousWorker.fetch(request, env, context);
      const asset = await env.ASSETS.fetch(new Request(new URL(file.path, url), { method: 'GET' }));
      if (!asset.ok) return new Response('Temporarily unavailable', { status: 503 });
      return new Response(request.method === 'HEAD' ? null : asset.body, {
        status: 200,
        headers: { 'Content-Type': file.type, 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' },
      });
    },
  };
}
