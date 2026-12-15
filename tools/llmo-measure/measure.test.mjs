import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Budget, costUsd, judge } from './core.mjs';
import { chatgpt, claude, gemini } from './providers.mjs';
import { run } from './measure.mjs';

const target = { names: ['株式会社CORE', 'CORE Studio'], domains: ['core-ai.jp'] };
const J = (text, sources = []) => judge({ text, sources }, target).verdict;
const ok = (text = 'なし', inTok = 1000) => async () => ({ text, sources: [], usage: { in: inTok, out: 100, search: 1 }, model: 'x', stop: 'end' });
const cfg = n => ({ target, questions: Array.from({ length: n }, (_, i) => ({ id: 'q' + i, kind: 'general', q: '?' })) });
const dir = () => mkdtempSync(join(tmpdir(), 'llmo-'));
const base = { runs: 1, providers: ['claude'], env: {}, log() {} };

test('判定：自社ドメイン・同名だけ・別会社を分ける', () => {
  assert.equal(J('詳しくは https://www.core-ai.jp/corp を'), 'confirmed');
  assert.equal(J('神戸の会社', [{ url: 'https://studio.core-ai.jp/x', title: '' }]), 'confirmed');
  assert.equal(J('神戸の会社', [{ url: 'https://vertexaisearch.cloud.google.com/a', title: 'core-ai.jp' }]), 'confirmed');
  assert.equal(J('株式会社ＣＯＲＥが候補です'), 'name_only');
  assert.equal(J('hardcore-ai.jp や core-ai.jp-x.com、インテルのcore'), 'none');
  assert.equal(J('候補', [{ url: 'https://notcore-ai.jp/', title: '' }]), 'none');
});
test('費用：単価どおりに計算し、使用量が欠けたら止める', () => {
  assert.equal(costUsd('claude-opus-5-5', { in: 1e6, out: 1e6, search: 1000 }), 34);
  assert.throws(() => costUsd('claude-opus-5-5', { in: undefined, out: 1, search: 0 }));
  assert.throws(() => costUsd('unknown', { in: 1, out: 1, search: 0 }));
});
test('上限：超える前に止まり、再実行しても使った額を引き継ぐ', async () => {
  const out = dir(); let calls = 0;
  const ask = { claude: async () => { calls++; return ok('なし', 75000)(); } }; // 約51円
  const a = { ...base, config: cfg(50), out, cap: 500, ask };
  const r = await run(a);
  assert.ok(r.stopped && r.spentYen <= 500 && calls > 3 && calls < 12);
  const before = calls; const r2 = await run(a);
  assert.equal(calls, before); assert.equal(r2.spentYen, r.spentYen);
  assert.throws(() => new Budget(NaN));
});
test('失敗：通信断は費用ありと数え、鍵の誤りは0円でその会社だけ止める', async () => {
  const bad = Object.assign(new Error('no'), { status: 401 });
  const ask = { claude: async () => { throw new Error('timeout'); }, gemini: async () => { throw bad; }, chatgpt: ok('core-ai.jp') };
  const out = dir(); const r = await run({ ...base, providers: ['claude', 'gemini', 'chatgpt'], config: cfg(5), out, cap: 3000, ask });
  const by = p => r.summary.find(s => s.provider === p);
  assert.equal(by('gemini').asked, 1); assert.equal(by('gemini').yen, 0);
  assert.equal(by('claude').asked, 3); assert.ok(by('claude').yen >= 240);
  assert.equal(by('chatgpt').confirmed, 5);
  assert.equal(readFileSync(join(out, 'answers.jsonl'), 'utf8').trim().split('\n').length, 9);
});
test('ChatGPT：本文・引用・検索回数・使用量を読む', async () => {
  let sent; const fetchFn = async (u, o) => { sent = JSON.parse(o.body); return new Response(JSON.stringify({ model: 'm', status: 'completed', usage: { input_tokens: 100, output_tokens: 9, input_tokens_details: { cached_tokens: 40 } }, output: [{ type: 'web_search_call' }, { type: 'message', content: [{ type: 'output_text', text: 'A', annotations: [{ type: 'url_citation', url: 'https://core-ai.jp/', title: 'T' }] }] }] })); };
  const r = await chatgpt('q', 'k', { fetchFn });
  assert.deepEqual(r.usage, { in: 60, cacheRead: 40, cacheWrite: 0, out: 9, search: 1 }); assert.equal(r.sources[0].url, 'https://core-ai.jp/'); assert.equal(sent.input, 'q'); assert.equal(sent.store, false);
});
test('Gemini：思考を除いて読み、検索は多めに数える', async () => {
  const fetchFn = async () => new Response(JSON.stringify({ usageMetadata: { promptTokenCount: 10, toolUsePromptTokenCount: 5, candidatesTokenCount: 3, thoughtsTokenCount: 4 }, candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '考え中', thought: true }, { text: 'B' }] }, groundingMetadata: { webSearchQueries: ['a', 'b'], groundingChunks: [{ web: { uri: 'https://v/', title: 'core-ai.jp' } }] } }] }));
  const r = await gemini('q', 'k', { fetchFn });
  assert.equal(r.text, 'B'); assert.equal(r.usage.in, 15); assert.equal(r.usage.out, 7); assert.equal(r.usage.search, 4);
});
test('Claude：中断した回答を続け、使用量を合計する', async () => {
  const u = { input_tokens: 10, output_tokens: 2, server_tool_use: { web_search_requests: 1 } }; const seen = [];
  const rs = [{ stop_reason: 'pause_turn', content: [{ type: 'text', text: 'A' }], usage: u, model: 'm', container: { id: 'c' } }, { stop_reason: 'end_turn', content: [{ type: 'text', text: 'B', citations: [{ url: 'https://core-ai.jp', title: 't' }] }], usage: u, model: 'm' }];
  const r = await claude('q', 'k', { client: { messages: { create: async a => { seen.push(structuredClone(a)); return rs.shift(); } } } });
  assert.equal(r.text, 'AB'); assert.equal(r.usage.in, 20); assert.equal(r.usage.search, 2); assert.equal(seen[1].container, 'c'); assert.equal(seen[1].messages.length, 2);
});
