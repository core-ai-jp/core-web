import { describe, expect, it, vi } from 'vitest';
import { withSecurityPage } from '../../cloudflare/security-router.mjs';

function setup(status = 200) {
  const previous = { fetch: vi.fn(async () => new Response('existing route')) };
  const assets = { fetch: vi.fn(async () => new Response('security page', { status })) };
  return { worker: withSecurityPage(previous), previous, assets, env: { ASSETS: assets } };
}

describe('Security routes on the existing Cloudflare Worker', () => {
  it.each(['/corp/security', '/corp/security/', '/corp-security.html'])('serves the Security entry for %s', async path => {
    const { worker, assets, previous, env } = setup();
    const response = await worker.fetch(new Request(`https://www.core-ai.jp${path}?from=home`, { headers: { 'If-None-Match': 'old-entry' } }), env, {});
    expect(await response.text()).toBe('security page');
    expect(new URL(assets.fetch.mock.calls[0][0].url).pathname).toBe('/corp-security.html');
    expect(assets.fetch.mock.calls[0][0].headers.has('If-None-Match')).toBe(false);
    expect(response.headers.get('X-CORE-Security-Release')).toBe('security-20261207');
    expect(previous.fetch).not.toHaveBeenCalled();
  });

  it('retains existing application and API behavior', async () => {
    const { worker, assets, previous, env } = setup();
    const request = new Request('https://www.core-ai.jp/api/feedback', { method: 'POST', body: '{}' });
    expect(await (await worker.fetch(request, env, {})).text()).toBe('existing route');
    expect(previous.fetch).toHaveBeenCalledWith(request, env, {});
    expect(assets.fetch).not.toHaveBeenCalled();
  });

  it('does not turn a page POST into an asset read', async () => {
    const { worker, assets, env } = setup();
    expect((await worker.fetch(new Request('https://www.core-ai.jp/corp/security', { method: 'POST' }), env, {})).status).toBe(405);
    expect(assets.fetch).not.toHaveBeenCalled();
  });

  it('requests the complete page when a client supplies a byte range', async () => {
    const { worker, assets, env } = setup();
    const response = await worker.fetch(new Request('https://www.core-ai.jp/corp/security', { headers: { Range: 'bytes=0-4', 'If-Range': 'old-entry' } }), env, {});
    expect(response.status).toBe(200);
    expect(assets.fetch.mock.calls[0][0].headers.has('Range')).toBe(false);
    expect(assets.fetch.mock.calls[0][0].headers.has('If-Range')).toBe(false);
  });

  it('returns an empty HEAD body and exposes asset failure', async () => {
    const { worker, env } = setup();
    expect(await (await worker.fetch(new Request('https://www.core-ai.jp/corp/security', { method: 'HEAD' }), env, {})).text()).toBe('');
    const failed = setup(404);
    expect((await failed.worker.fetch(new Request('https://www.core-ai.jp/corp/security'), failed.env, {})).status).toBe(503);
  });

  it('serves the corporate sitemap rather than the application shell', async () => {
    const { worker, assets, env } = setup();
    const response = await worker.fetch(new Request('https://www.core-ai.jp/sitemap.xml'), env, {});
    expect(new URL(assets.fetch.mock.calls[0][0].url).pathname).toBe('/sitemap-corp.xml');
    expect(response.headers.get('Content-Type')).toContain('application/xml');
  });
});
