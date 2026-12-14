import { describe, it, expect, vi } from 'vitest';
import { handleInquiry, validateInquiry } from './immersive-inquiry.mjs';

const ok = { company: 'テスト社', name: '担当', email: 'a@example.co.jp', service: 'PoC', message: '相談の内容です', agree: true };
const req = (body) => new Request('https://studio.core-ai.jp/api/immersive-inquiry', {
  method: 'POST', headers: { Origin: 'https://studio.core-ai.jp', 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1' }, body: JSON.stringify(body),
});
const env = (over = {}) => ({
  IMMERSIVE_INQUIRIES: { get: vi.fn(async () => null), put: vi.fn(async () => {}) },
  IMMERSIVE_MAIL: { send: vi.fn(async () => ({ messageId: 'm' })) },
  ...over,
});

describe('immersive inquiry', () => {
  it('stores the inquiry and mail result under separate keys', async () => {
    const e = env();
    expect((await handleInquiry(req(ok), e)).status).toBe(200);
    const keys = e.IMMERSIVE_INQUIRIES.put.mock.calls.map((c) => c[0].split(':')[0]);
    expect(keys).toEqual(['rl', 'inq', 'mail']);
  });
  it('still sends when KV writes are rejected', async () => {
    const e = env({ IMMERSIVE_INQUIRIES: { get: async () => null, put: async () => { throw new Error('429'); } } });
    expect((await handleInquiry(req(ok), e)).status).toBe(200);
    expect(e.IMMERSIVE_MAIL.send).toHaveBeenCalledOnce();
  });
  it('does not claim success when mail fails', async () => {
    const e = env({ IMMERSIVE_MAIL: { send: async () => { throw new Error('x'); } } });
    expect((await handleInquiry(req(ok), e)).status).toBe(502);
  });
  it('rejects non-string fields and unusable reply addresses', () => {
    expect(validateInquiry({ ...ok, company: { a: 1 } })).toEqual({ error: 'missing', field: 'company' });
    expect(validateInquiry({ ...ok, email: 'a@b,c.jp' })).toEqual({ error: 'invalid', field: 'email' });
    expect(validateInquiry({ ...ok, email: 'taro.yamada+x@sub.example.co.jp' }).value).toBeTruthy();
  });
  it('limits the body by bytes', async () => {
    expect((await handleInquiry(req({ ...ok, message: 'あ'.repeat(6000) }), env())).status).toBe(413);
  });
});
