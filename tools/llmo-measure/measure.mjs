#!/usr/bin/env node
// AIの回答に会社が出る割合を測る。実行するとAIの利用料がかかる。
//   node measure.mjs questions-core.json --out <フォルダ> --cap 3000 --runs 1          （予定だけ表示・費用なし）
//   node --env-file=<鍵のファイル> measure.mjs ... --go                                （実行）
// 同じ --out で再実行すると、終わった質問は飛ばし、使った額も引き継ぐ。
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { Budget, YEN, costUsd, host, judge, summarize } from './core.mjs';
import { ASK, KEYS, MODELS } from './providers.mjs';

export async function run({ config, out, cap, runs, providers, ask = ASK, env = process.env, log = console.log }) {
  mkdirSync(out, { recursive: true });
  const file = join(out, 'answers.jsonl');
  const rows = existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
  const budget = new Budget(cap, rows.reduce((a, r) => a + r.yen, 0));
  rows.forEach(r => { budget.max = Math.max(budget.max, r.yen); });
  const id = (p, q, n) => `${p}|${q.id}|${n}`;
  const done = new Set(rows.filter(r => !r.error).map(r => `${r.provider}|${r.id}|${r.run}`));
  const dead = new Set(); let stopped = '';
  loop: for (let n = 1; n <= runs; n++) for (const q of config.questions) for (const p of providers) {
    if (dead.has(p) || done.has(id(p, q, n))) continue;
    if (!budget.canAsk()) { stopped = `上限の手前で停止（使用 ${budget.spent.toFixed(0)}円＋次の見込み ${budget.reserve.toFixed(0)}円 > ${cap}円）`; break loop; }
    const t0 = Date.now(), row = { provider: p, id: q.id, kind: q.kind, q: q.q, run: n, at: new Date().toISOString() };
    try {
      const a = await ask[p](q.q, env[KEYS[p]]);
      Object.assign(row, { yen: costUsd(MODELS[p], a.usage) * YEN, ...a });
      if (!a.text.trim()) row.error = `回答が空（${a.stop}）`; else Object.assign(row, judge(a, config.target));
    } catch (e) {
      // 4xxは処理前の拒否なので0円。それ以外は費用が不明なため、取り置き額を使ったとみなす
      const rejected = e.status >= 400 && e.status < 500 && !e.partialUsage?.in;
      row.yen = rejected ? 0 : budget.reserve; row.error = `${e.name}: ${String(e.message).slice(0, 300)}`;
      if ([400, 401, 402, 403, 404].includes(e.status) || rows.filter(r => r.provider === p).slice(-2).filter(r => r.error).length === 2) dead.add(p);
    }
    row.seconds = (Date.now() - t0) / 1000;
    budget.add(row.yen); rows.push(row); appendFileSync(file, JSON.stringify(row) + '\n');
    log(`${p} ${q.id} ${row.error ? '失敗 ' + row.error.slice(0, 120) : row.verdict} ${row.yen.toFixed(1)}円 累計${budget.spent.toFixed(0)}円`);
  }
  const domains = {};
  for (const r of rows) if (!r.error && r.kind !== 'named') for (const d of new Set((r.sources || []).map(s => host(/vertexaisearch/.test(s.url) ? `https://${s.title}` : s.url)))) if (d) domains[d] = (domains[d] || 0) + 1;
  const result = { date: new Date().toISOString(), models: MODELS, cap, spentYen: Math.round(budget.spent), yenRate: YEN, stopped, disabled: [...dead], summary: summarize(rows), domains: Object.entries(domains).sort((a, b) => b[1] - a[1]).slice(0, 30) };
  writeFileSync(join(out, 'summary.json'), JSON.stringify(result, null, 1));
  return result;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values: v, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: 'string' }, cap: { type: 'string' }, runs: { type: 'string', default: '1' }, providers: { type: 'string', default: 'claude,chatgpt,gemini' }, go: { type: 'boolean', default: false } } });
  const config = JSON.parse(readFileSync(positionals[0], 'utf8')), providers = v.providers.split(','), cap = Number(v.cap), runs = Number(v.runs);
  if (!v.out || !(cap > 0) || !(runs >= 1) || providers.some(p => !ASK[p])) { console.error('--out と --cap（円）は必須です'); process.exit(2); }
  const missing = providers.filter(p => !process.env[KEYS[p]]);
  console.log(`質問${config.questions.length} × ${providers.map(p => MODELS[p]).join(' / ')} × ${runs}回 ＝ ${config.questions.length * providers.length * runs}回答、上限${cap}円`);
  if (missing.length) console.log('鍵がない: ' + missing.map(p => KEYS[p]).join(', '));
  if (!v.go) console.log('予定の表示だけです。実行するには --go を付けてください（費用がかかります）');
  else if (missing.length) process.exit(2);
  else console.log(JSON.stringify(await run({ config, out: v.out, cap, runs, providers }), null, 1));
}
