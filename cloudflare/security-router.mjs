const SECURITY_PATHS = new Set(['/corp/security', '/corp/security/', '/corp-security.html']);
const SITEMAP_PATHS = new Set(['/sitemap.xml', '/sitemap-corp.xml']);

/** Add public Security routes while retaining the deployed Worker's other behavior. */
export function withSecurityPage(previousWorker) {
  return {
    async fetch(request, env, context) {
      const url = new URL(request.url);
      const security = SECURITY_PATHS.has(url.pathname);
      const sitemap = SITEMAP_PATHS.has(url.pathname);
      if (!security && !sitemap) return previousWorker.fetch(request, env, context);
      if (!['GET', 'HEAD'].includes(request.method)) {
        return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
      }

      url.pathname = security ? '/corp-security.html' : '/sitemap-corp.xml';
      const assetRequest = new Request(url, request);
      assetRequest.headers.delete('If-None-Match');
      assetRequest.headers.delete('If-Modified-Since');
      assetRequest.headers.delete('Range');
      assetRequest.headers.delete('If-Range');
      const asset = await env.ASSETS.fetch(assetRequest);
      if (!asset.ok) return new Response('Page temporarily unavailable', { status: 503 });
      const headers = new Headers(asset.headers);
      headers.set('Content-Type', security ? 'text/html; charset=utf-8' : 'application/xml; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
      headers.set('X-CORE-Security-Release', 'security-20261208');
      return new Response(request.method === 'HEAD' ? null : asset.body, { status: 200, headers });
    },
  };
}
