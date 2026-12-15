// 費用の上限管理と、回答の判定。通信はしない。
export const PRICES = { // ドル。2026-12-15に各社の公式料金ページで確認。変えるときは日付も直す
  'claude-opus-5-5': { in: 4, cacheRead: 0.2, cacheWrite: 5, out: 20, search: 0.01 },
  'gpt-6.2-sol': { in: 2, cacheRead: 0.1, cacheWrite: 2.5, out: 10, search: 0.01, long: 200000 },
  'gemini-4-hydrogen': { in: 1.5, cacheRead: 1.5, cacheWrite: 1.5, out: 7.5, search: 0.014 },
};
export const YEN = 165; // 実際の為替より高めに置き、上限を超えにくくする

export function costUsd(model, u) {
  const p = PRICES[model];
  if (!p) throw new Error(`料金が未登録のモデル: ${model}`);
  for (const k of ['in', 'out', 'search']) if (!Number.isFinite(u[k])) throw new Error(`使用量が読めない: ${k}`);
  // 長文の割増（入力2倍・出力1.5倍）は境界を低めに見て2倍で数える
  const m = p.long && u.in + (u.cacheRead || 0) > p.long ? 2 : 1;
  return m * (u.in * p.in + (u.cacheRead || 0) * p.cacheRead + (u.cacheWrite || 0) * p.cacheWrite + u.out * p.out) / 1e6 + u.search * p.search;
}

export class Budget {
  constructor(capYen, spentYen = 0, reserveYen = 80) {
    if (!(capYen > 0)) throw new Error('上限額を正の数で指定してください');
    this.cap = capYen; this.spent = spentYen; this.base = reserveYen; this.max = 0;
  }
  // 1回分の取り置き。これまでの最大の1.5倍か、最低額の大きい方
  get reserve() { return Math.max(this.base, this.max * 1.5); }
  canAsk() { return this.spent + this.reserve <= this.cap; }
  add(yen) { if (!(yen >= 0)) throw new Error('費用が不正'); this.spent += yen; this.max = Math.max(this.max, yen); }
}

const norm = s => String(s || '').normalize('NFKC').toLowerCase();
export const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const under = (h, d) => h === d || h.endsWith('.' + d);

// confirmed: 自社ドメインが引用または本文にある／name_only: 同名の別会社かもしれず人が確認／none: 出ていない
export function judge(answer, target) {
  const text = norm(answer.text);
  const sources = answer.sources || [];
  const cited = sources.some(s => target.domains.some(d => under(host(s.url), d) || under(norm(s.title), d)));
  const inText = target.domains.some(d => new RegExp(`(^|[^a-z0-9-])${d.replace(/[.]/g, '\\.')}(?![a-z0-9-])`).test(text));
  const name = target.names.some(n => text.includes(norm(n)));
  return { verdict: cited || inText ? 'confirmed' : name ? 'name_only' : 'none', cited, inText, name };
}

export function summarize(rows) {
  const out = {};
  for (const r of rows) {
    const k = `${r.provider}|${r.kind}`;
    const o = out[k] ||= { provider: r.provider, kind: r.kind, asked: 0, ok: 0, confirmed: 0, name_only: 0, none: 0, failed: 0, yen: 0, searches: 0, seconds: 0 };
    o.asked++; o.yen += r.yen; o.seconds += r.seconds || 0;
    if (r.error) { o.failed++; continue; }
    o.ok++; o[r.verdict]++; o.searches += r.usage.search;
  }
  return Object.values(out);
}
