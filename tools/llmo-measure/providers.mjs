// 3社の呼び出し。返す形は { text, sources:[{url,title}], usage:{in,out,cacheRead,cacheWrite,search}, model, stop }
import Anthropic from '@anthropic-ai/sdk';

export const MODELS = { claude: 'claude-opus-5-5', chatgpt: 'gpt-6.2-sol', gemini: 'gemini-4-hydrogen' };
export const KEYS = { claude: 'LLMO_ANTHROPIC_API_KEY', chatgpt: 'LLMO_OPENAI_API_KEY', gemini: 'LLMO_GEMINI_API_KEY' };
const TIMEOUT = 240000, MAX_SEARCH = 3;

export class HttpError extends Error {
  constructor(status, body) { super(`HTTP ${status}: ${String(body).slice(0, 300)}`); this.status = status; }
}
async function post(url, headers, body, fetchFn) {
  const r = await fetchFn(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT) });
  const t = await r.text();
  if (!r.ok) throw new HttpError(r.status, t);
  return JSON.parse(t);
}

export async function claude(q, key, { client } = {}) {
  // baseURLは固定（環境変数で別の宛先へ向かないようにする）。再試行なし＝二重の課金を避ける。
  // 別モデルへの自動切替(fallbacks)は、測る相手が変わるため使わない。
  client ||= new Anthropic({ apiKey: key, authToken: null, baseURL: 'https://api.anthropic.com', maxRetries: 0, timeout: TIMEOUT });
  const messages = [{ role: 'user', content: q }];
  const usage = { in: 0, out: 0, cacheRead: 0, cacheWrite: 0, search: 0 };
  const blocks = []; let r, container;
  for (let i = 0; i < 3; i++) {
    r = await client.messages.create({
      model: MODELS.claude, max_tokens: 8000, output_config: { effort: 'medium' }, messages, ...(container && { container }),
      tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: MAX_SEARCH, user_location: { type: 'approximate', country: 'JP', timezone: 'Asia/Tokyo' } }],
    }).catch(e => { e.partialUsage = usage; throw e; });
    const u = r.usage;
    usage.in += u.input_tokens; usage.out += u.output_tokens;
    usage.cacheRead += u.cache_read_input_tokens || 0; usage.cacheWrite += u.cache_creation_input_tokens || 0;
    usage.search += u.server_tool_use?.web_search_requests || 0;
    blocks.push(...r.content); container = r.container?.id || container;
    if (r.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: r.content });
  }
  const texts = blocks.filter(b => b.type === 'text');
  const sources = texts.flatMap(b => b.citations || []).filter(c => c.url).map(c => ({ url: c.url, title: c.title || '' }));
  return { text: texts.map(b => b.text).join(''), sources, usage, model: r.model, stop: r.stop_reason };
}

export async function chatgpt(q, key, { fetchFn = fetch } = {}) {
  const r = await post('https://api.openai.com/v1/responses', { authorization: `Bearer ${key}` }, {
    model: MODELS.chatgpt, input: q, store: false, max_output_tokens: 8000, max_tool_calls: MAX_SEARCH,
    tools: [{ type: 'web_search', user_location: { type: 'approximate', country: 'JP', timezone: 'Asia/Tokyo' } }],
  }, fetchFn);
  const parts = r.output.filter(o => o.type === 'message').flatMap(o => o.content).filter(c => c.type === 'output_text');
  const cached = r.usage.input_tokens_details?.cached_tokens || 0;
  return {
    text: parts.map(p => p.text).join(''),
    sources: parts.flatMap(p => p.annotations || []).filter(a => a.type === 'url_citation').map(a => ({ url: a.url, title: a.title || '' })),
    usage: { in: r.usage.input_tokens - cached, cacheRead: cached, cacheWrite: 0, out: r.usage.output_tokens, search: r.output.filter(o => o.type === 'web_search_call').length },
    model: r.model, stop: r.status,
  };
}

export async function gemini(q, key, { fetchFn = fetch } = {}) {
  const r = await post(`https://generativelanguage.googleapis.com/v1beta/models/${MODELS.gemini}:generateContent`, { 'x-goog-api-key': key }, {
    contents: [{ role: 'user', parts: [{ text: q }] }], tools: [{ google_search: {} }], generationConfig: { maxOutputTokens: 8000 },
  }, fetchFn);
  const c = r.candidates?.[0] || {}, g = c.groundingMetadata || {}, u = r.usageMetadata;
  const listed = g.webSearchQueries?.length || 0;
  return {
    text: (c.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join(''),
    // urlはGoogleの転送用。titleに元のドメインが入る
    sources: (g.groundingChunks || []).filter(x => x.web).map(x => ({ url: x.web.uri, title: x.web.title || '' })),
    // 応答に出ない検索も課金されるため、見えた回数の2倍（最低2回）で数える。月5,000回の無料枠は当てにしない
    usage: { in: u.promptTokenCount + (u.toolUsePromptTokenCount || 0), cacheRead: 0, cacheWrite: 0, out: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0), search: Math.max(2, listed * 2), listedSearch: listed },
    model: r.modelVersion || MODELS.gemini, stop: c.finishReason || r.promptFeedback?.blockReason || 'NO_CANDIDATE',
  };
}
export const ASK = { claude, chatgpt, gemini };
