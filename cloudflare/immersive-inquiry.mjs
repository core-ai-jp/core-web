// CORE IMMERSIVE 相談フォームの受け口（/api/immersive-inquiry）。
// 既存の Worker を包み、この1つのパス以外はそのまま前の Worker に渡す。
// 受けた相談は KV に保存してから info@ へ通知メールを送る。メールが失敗したら 502 を返し、
// 画面はメール作成／LINE の手段に切り替える（送れたふりをしない）。

export const INQUIRY_PATH = '/api/immersive-inquiry';
const ALLOWED_ORIGINS = new Set(['https://studio.core-ai.jp', 'https://www.core-ai.jp', 'https://core-ai.jp']);
const TO = 'info@core-ai.jp';
const FROM = { email: 'immersive@core-ai.jp', name: 'CORE IMMERSIVE 相談フォーム' };
const MAX_BODY = 16 * 1024;
const KEEP_SECONDS = 180 * 24 * 60 * 60; // 保存は180日
const IP_LIMIT = 5; // 1時間あたり
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

const FIELDS = [
  ['company', '会社名', 120, true],
  ['name', 'ご担当者名', 80, true],
  ['email', 'メール', 200, true],
  ['service', '用途', 120, true],
  ['phone', '電話', 40, false],
  ['purpose', '導入目的', 200, false],
  ['area', '設置・開催地域', 60, false],
  ['scale', '会場の規模', 80, false],
  ['date', '予定日', 40, false],
  ['budget', 'ご予算', 80, false],
  ['usage', '単発／常設', 40, false],
  ['message', 'ご相談の内容', 2000, true],
];

const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});
// 1行の値は改行と制御文字を落とす（件名・ヘッダーへの差し込み対策）。本文だけ改行を残す。
const str = (v) => (typeof v === 'string' ? v : ''); // 文字列以外は未記入扱い
const oneLine = (v, max) => str(v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const multiLine = (v, max) => str(v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max);

export function validateInquiry(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'bad_request' };
  const v = {};
  for (const [key, , max, required] of FIELDS) {
    v[key] = key === 'message' ? multiLine(raw[key], max) : oneLine(raw[key], max);
    if (required && !v[key]) return { error: 'missing', field: key };
  }
  if (!EMAIL_RE.test(v.email)) return { error: 'invalid', field: 'email' };
  if (v.message.length < 5) return { error: 'invalid', field: 'message' };
  if (raw.agree !== true) return { error: 'missing', field: 'agree' };
  return { value: v };
}

export function buildMail(v, id, origin) {
  const lines = ['【CORE IMMERSIVE 空間演出のご相談】', `受付番号: ${id}`, ''];
  for (const [key, label] of FIELDS) if (key !== 'message') lines.push(`${label}: ${v[key] || '(未記入)'}`);
  lines.push('', '── ご相談の内容 ──', v.message, '', `（${origin}/immersive の相談フォームから送信。このメールに返信するとお客さまに届きます）`);
  return {
    to: TO,
    from: FROM,
    replyTo: { email: v.email, name: v.name },
    subject: `【CORE IMMERSIVE】空間演出のご相談（${v.company}）`,
    text: lines.join('\n'),
  };
}

async function overLimit(env, ip) {
  if (!env.IMMERSIVE_INQUIRIES || !ip) return false;
  const key = `rl:${ip}:${Math.floor(Date.now() / 3600000)}`;
  // KV は厳密な回数制限ではない。同じキーへの連続書き込みは拒否されることがあるので、
  // 制限の失敗でお客さまの相談を落とさない。
  try {
    const n = Number(await env.IMMERSIVE_INQUIRIES.get(key)) || 0;
    if (n >= IP_LIMIT) return true;
    await env.IMMERSIVE_INQUIRIES.put(key, String(n + 1), { expirationTtl: 3700 });
  } catch (e) {
    console.error('immersive inquiry rate limit failed', e?.message);
  }
  return false;
}

export async function handleInquiry(request, env) {
  if (request.method !== 'POST') return json(405, { ok: false, error: 'method_not_allowed' });
  const origin = request.headers.get('Origin') || '';
  if (!ALLOWED_ORIGINS.has(origin)) return json(403, { ok: false, error: 'forbidden' });
  if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return json(415, { ok: false, error: 'unsupported' });
  if (Number(request.headers.get('Content-Length')) > MAX_BODY) return json(413, { ok: false, error: 'too_large' });
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY) return json(413, { ok: false, error: 'too_large' });
  let raw;
  try { raw = JSON.parse(text); } catch { return json(400, { ok: false, error: 'bad_request' }); }
  if (raw && typeof raw.website === 'string' && raw.website.trim()) return json(200, { ok: true, id: 'accepted' }); // 自動投稿は黙って捨てる
  const checked = validateInquiry(raw);
  if (checked.error) return json(400, { ok: false, error: checked.error, field: checked.field });
  if (!env.IMMERSIVE_MAIL) return json(503, { ok: false, error: 'not_configured' });

  const ip = request.headers.get('CF-Connecting-IP') || '';
  if (await overLimit(env, ip)) return json(429, { ok: false, error: 'rate_limited' });

  const now = new Date();
  const id = `IM-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const at = now.toISOString();
  // 相談本体と通知の結果は別キー。同じキーを続けて書くと KV に拒否されることがある。
  const put = async (key, data) => {
    if (!env.IMMERSIVE_INQUIRIES) return;
    try { await env.IMMERSIVE_INQUIRIES.put(key, JSON.stringify(data), { expirationTtl: KEEP_SECONDS }); } catch (e) { console.error('immersive inquiry store failed', key.split(':')[0], e?.message); }
  };
  await put(`inq:${at}:${id}`, { id, at, origin, value: checked.value });

  try {
    const sent = await env.IMMERSIVE_MAIL.send(buildMail(checked.value, id, origin));
    await put(`mail:${at}:${id}`, { id, mail: 'sent', messageId: sent?.messageId || '' });
    return json(200, { ok: true, id });
  } catch (e) {
    console.error('immersive inquiry mail failed', e?.code, e?.message);
    await put(`mail:${at}:${id}`, { id, mail: 'failed', error: String(e?.code || e?.message || '').slice(0, 120) });
    return json(502, { ok: false, error: 'mail_failed' });
  }
}

export function withImmersiveInquiry(previousWorker) {
  return {
    async fetch(request, env, context) {
      const url = new URL(request.url);
      if (url.pathname !== INQUIRY_PATH) return previousWorker.fetch(request, env, context);
      try { return await handleInquiry(request, env); } catch (e) {
        console.error('immersive inquiry error', e?.message);
        return json(500, { ok: false, error: 'server_error' });
      }
    },
  };
}
