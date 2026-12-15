import test from 'node:test';
import assert from 'node:assert/strict';
import { withLlmoRoutes } from './router.mjs';

const prev = { fetch: async () => new Response('prev') };
const env = { ASSETS: { fetch: async (r) => new Response(new URL(r.url).pathname) } };
const get = (u, o) => withLlmoRoutes(prev).fetch(new Request(u, o), env, {});

test('ホストごとに別のファイルを200で返す', async () => {
  for (const [host, site] of [['www', 'corp'], ['studio', 'studio']])
    for (const [p, want] of [['robots.txt', `/robots-${site}.txt`], ['llms.txt', `/llms-${site}.txt`], ['pricing.md', `/pricing-${site}.md`], ['sitemap.xml', `/sitemap-${site}.xml`]]) {
      const r = await get(`https://${host}.core-ai.jp/${p}`);
      assert.equal(r.status, 200); assert.equal(await r.text(), want);
    }
});
test('対象外とPOSTは元のWorkerへ渡す', async () => {
  assert.equal(await (await get('https://www.core-ai.jp/corp/security')).text(), 'prev');
  assert.equal(await (await get('https://www.core-ai.jp/api/immersive-inquiry', { method: 'POST' })).text(), 'prev');
  assert.equal(await (await get('https://www.core-ai.jp/constructor')).text(), 'prev');
});
test('画面側の道順は index.html を返す', async () => {
  assert.equal(await (await get('https://www.core-ai.jp/master/ai-cost')).text(), '/index.html');
  assert.equal(await (await get('https://www.core-ai.jp/master/')).text(), 'prev');
});
test('元のファイルが無いときに正常と偽らない', async () => {
  const r = await withLlmoRoutes(prev).fetch(new Request('https://www.core-ai.jp/llms.txt'), { ASSETS: { fetch: async () => new Response('', { status: 404 }) } }, {});
  assert.equal(r.status, 503);
});
