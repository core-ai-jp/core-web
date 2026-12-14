// ============================================================
// CORE IMMERSIVE — ページの動き（React を使わない軽い素の TypeScript）
// 金額は content.mjs からだけ読む。ここで金額を組み立てない。
// ============================================================
import './immersive.css';
import { GALLERY, SIM, SITE, COMPARE, recommend, yen, priceText } from './content.mjs';
import type { ImmOffer, ImmPlan, ImmGallery } from './content.mjs';

type Svc = ImmOffer;
type Plan = ImmPlan;
type Gal = ImmGallery;

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll(s)) as T[];
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
document.body.classList.add('js');

// ---------- 計測（個人情報は送らない。既存の解析基盤があれば dataLayer に積む） ----------
function track(event: string, params: Record<string, string> = {}) {
  const w = window as unknown as { dataLayer?: unknown[] };
  try {
    if (Array.isArray(w.dataLayer)) w.dataLayer.push({ event, ...params });
    window.dispatchEvent(new CustomEvent('core:track', { detail: { event, ...params } }));
  } catch { /* 計測の失敗で画面を止めない */ }
}
track('immersive_page_view');

// ---------- ヘッダー・メニュー ----------
const header = $('.im-header')!;
const onScroll = () => header.classList.toggle('is-solid', window.scrollY > 40);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const menuBtn = $<HTMLButtonElement>('.im-menu-btn')!;
const drawer = $<HTMLElement>('#im-drawer')!;
function setMenu(open: boolean) {
  menuBtn.setAttribute('aria-expanded', String(open));
  drawer.hidden = !open;
  $('.im-visually-hidden', menuBtn)!.textContent = open ? 'メニューを閉じる' : 'メニューを開く';
  header.classList.toggle('is-solid', open || window.scrollY > 40);
}
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
drawer.addEventListener('click', e => { if ((e.target as HTMLElement).closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) { setMenu(false); menuBtn.focus(); } });

// ---------- ふわっと出す（見えたら一度だけ） ----------
if ('IntersectionObserver' in window && !reduce) {
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('.im-reveal').forEach(el => io.observe(el));
} else {
  $$('.im-reveal').forEach(el => el.classList.add('is-in'));
}

// サービスを見た（1回ずつ）
{
  const seen = new Set<string>();
  const io = new IntersectionObserver(es => es.forEach(en => {
    const id = (en.target as HTMLElement).dataset.trackService!;
    if (en.isIntersecting && !seen.has(id)) { seen.add(id); track('immersive_service_view', { service: id }); }
  }), { threshold: 0.4 });
  $$('[data-track-service]').forEach(el => io.observe(el));
}

// ---------- ヒーローの光の粒子（画面外・タブ非表示・動きを減らす設定では止める） ----------
(function particles() {
  const cv = $<HTMLCanvasElement>('.im-hero-particles');
  if (!cv || reduce) return;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const COLORS = ['201,173,120', '84,122,255', '245,245,245', '201,173,120'];
  let w = 0, h = 0, dpr = 1, raf = 0, visible = true;
  type P = { x: number; y: number; r: number; vx: number; vy: number; c: string; a: number; t: number };
  let ps: P[] = [];
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    w = cv!.clientWidth; h = cv!.clientHeight;
    cv!.width = Math.round(w * dpr); cv!.height = Math.round(h * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(190, (w * h) / 7000));
    ps = Array.from({ length: n }, () => spawn(true));
  }
  function spawn(any: boolean): P {
    return {
      x: Math.random() * w, y: any ? Math.random() * h : h + 10,
      r: Math.random() * 2 + 0.3, vx: (Math.random() - 0.5) * 0.22, vy: -(Math.random() * 0.45 + 0.1),
      c: COLORS[(Math.random() * COLORS.length) | 0], a: Math.random() * 0.6 + 0.2, t: Math.random() * 6.28,
    };
  }
  function frame() {
    ctx!.clearRect(0, 0, w, h);
    for (const p of ps) {
      p.t += 0.012; p.x += p.vx + Math.sin(p.t) * 0.15; p.y += p.vy;
      if (p.y < -10) Object.assign(p, spawn(false));
      const tw = 0.55 + Math.sin(p.t * 2.3) * 0.45;
      ctx!.beginPath();
      ctx!.fillStyle = `rgba(${p.c},${(p.a * tw).toFixed(3)})`;
      ctx!.shadowColor = `rgba(${p.c},0.9)`; ctx!.shadowBlur = p.r * 6;
      ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx!.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  resize();
  window.addEventListener('resize', () => { resize(); }, { passive: true });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); }).observe(cv);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  // 最初の描画（LCP）を邪魔しないよう、落ち着いてから始める
  (window.requestIdleCallback || ((f: () => void) => setTimeout(f, 600)))(() => start());
})();

// ---------- ヒーロー背景の奥行き（ポインターとスクロールで少しだけ動く） ----------
(function heroDepth() {
  const hero = $<HTMLElement>('.im-hero');
  const media = $<HTMLElement>('.im-hero-media');
  if (!hero || !media || reduce) return;
  let raf = 0, mx = 0, my = 0, sy = 0;
  const apply = () => {
    raf = 0;
    media.style.setProperty('--mx', mx.toFixed(3));
    media.style.setProperty('--my', my.toFixed(3));
    media.style.setProperty('--sy', `${sy.toFixed(1)}px`);
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(apply); };
  if (window.matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width * 2 - 1;
      my = (e.clientY - r.top) / r.height * 2 - 1;
      queue();
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { mx = 0; my = 0; queue(); });
  }
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y > window.innerHeight * 1.2) return;
    sy = y * 0.18; queue();
  }, { passive: true });
})();

// ---------- 季節の切り替え ----------
(function seasons() {
  const tabs = $$<HTMLButtonElement>('.im-season-tab');
  const imgs = $$<HTMLElement>('.im-season-img');
  if (!tabs.length) return;
  let i = 0, timer = 0, userTouched = false;
  function show(n: number, focus = false) {
    i = (n + tabs.length) % tabs.length;
    const id = tabs[i].dataset.season;
    tabs.forEach((t, k) => { t.setAttribute('aria-checked', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    imgs.forEach(f => f.classList.toggle('is-on', f.dataset.season === id));
    if (focus) tabs[i].focus();
  }
  const stopAuto = () => { userTouched = true; clearInterval(timer); };
  tabs.forEach((t, k) => t.addEventListener('click', () => { stopAuto(); show(k); }));
  $('.im-season-tabs')!.addEventListener('keydown', e => {
    const ke = e as KeyboardEvent;
    const d = ke.key === 'ArrowRight' || ke.key === 'ArrowDown' ? 1 : ke.key === 'ArrowLeft' || ke.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault(); stopAuto(); show(i + d, true);
  });
  // 見えている間だけ、ゆっくり自動で巡る（触ったら止める）
  if (!reduce) {
    new IntersectionObserver(([en]) => {
      clearInterval(timer);
      if (en.isIntersecting && !userTouched) timer = window.setInterval(() => show(i + 1), 4200);
    }, { threshold: 0.5 }).observe($('.im-season-stage')!);
  }
})();

// ---------- 導入シミュレーター ----------
const simForm = $<HTMLFormElement>('#im-sim')!;
const simOut = $<HTMLElement>('#im-sim-result')!;
let simStarted = false;
let lastSim: { svc: Svc | null; plan: Plan | null; values: Record<string, string> } | null = null;
const labelOf = (group: keyof typeof SIM, v: string) => SIM[group].find(o => o.v === v)?.label || '';

function renderSim() {
  const fd = new FormData(simForm);
  const values = Object.fromEntries(['purpose', 'scale', 'usage', 'update', 'when', 'area'].map(k => [k, String(fd.get(k) || '').trim()]));
  if (!simStarted && (values.purpose || values.scale || values.usage || values.update)) { simStarted = true; track('immersive_simulator_start'); }
  if (!values.purpose || !values.scale || !values.usage || !values.update) return;
  const r = recommend(values);
  if (!r.svc) return;
  lastSim = { svc: r.svc, plan: r.plan, values };
  track('immersive_simulator_complete', { service: r.svc.id, scale: values.scale, usage: values.usage, update: values.update });
  const notes = [
    ...r.custom,
    values.usage === 'permanent' && r.svc.id !== 'permanent' ? '常設の場合は、機材の購入またはリース、設置工事、保守の方法を含めてご提案します（常設導入は980,000円〜・税別）。' : '',
    '表示は参考開始価格（税別）です。機材・施工・当日運営・交通費などは条件に応じて別途お見積もりします。',
  ].filter(Boolean);
  simOut.innerHTML = `
    <div class="im-sim-out">
      <p class="im-sim-out-label">RECOMMENDED</p>
      <p class="im-sim-out-name">${r.svc.en}：${r.svc.ja}</p>
      <p class="im-sim-out-price">${r.individual ? '個別見積もり' : priceText(r.svc.price)}<span class="im-tax">${r.individual ? `（参考開始価格 ${yen(r.svc.price)}〜・税別）` : '税別'}</span></p>
      ${r.plan ? `<p class="im-sim-out-plan">あわせて月額の映像更新：<strong>${r.plan.name}</strong> 月額${priceText(r.plan.price)}（税別）${r.planHint ? `<br><span class="im-tax">${r.planHint}</span>` : ''}</p>` : ''}
      ${r.trial ? `<p class="im-sim-out-plan">まず確かめたい場合は、<a href="#trial">空間演出トライアル</a>（${yen(r.trial.price)}〜・税別）から始められます。</p>` : ''}
      <ul>${notes.map(n => `<li>${n}</li>`).join('')}</ul>
      <button type="button" class="im-btn" id="im-sim-go">この内容で無料相談する</button>
    </div>`;
  $('#im-sim-go', simOut)!.addEventListener('click', () => {
    prefillFromSim();
    track('immersive_cta_click', { where: 'simulator' });
    goContact();
  });
}
simForm.addEventListener('change', renderSim);
simForm.addEventListener('submit', e => e.preventDefault());

// ---------- 問い合わせフォーム ----------
const form = $<HTMLFormElement>('#im-form')!;
const errBox = $<HTMLElement>('#im-form-error')!;
const sendbox = $<HTMLElement>('#im-sendbox')!;
const mailBtn = $<HTMLAnchorElement>('#im-send-mail')!;
const preview = $<HTMLElement>('#im-preview')!;
const copyStatus = $<HTMLElement>('#im-copy-status')!;
const doneBox = $<HTMLElement>('#im-done')!;
const submitBtn = $<HTMLButtonElement>('#im-submit')!;
const field = <T extends HTMLElement = HTMLInputElement>(n: string) => form.elements.namedItem(n) as unknown as T;
const openMore = () => { const d = $<HTMLDetailsElement>('.im-more', form); if (d) d.open = true; };

function goContact() {
  const c = $('#contact')!;
  c.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  setTimeout(() => field('company').focus({ preventScroll: true }), reduce ? 0 : 700);
}

function selectService(id: string) {
  const sel = field<HTMLSelectElement>('service');
  if (sel && Array.from(sel.options).some(o => o.value === id)) sel.value = id;
}
function prefillFromSim() {
  if (!lastSim) return;
  const { svc, plan, values } = lastSim;
  if (svc) selectService(svc.id);
  const scaleSel = field<HTMLSelectElement>('scale');
  const scaleLabel = labelOf('scale', values.scale);
  openMore();
  if (scaleSel) scaleSel.value = Array.from(scaleSel.options).find(o => o.text === scaleLabel)?.text || '';
  const usageLabel = labelOf('usage', values.usage);
  const usageRadio = $$<HTMLInputElement>('input[name="usage"]', form).find(r => r.value === usageLabel);
  if (usageRadio) usageRadio.checked = true;
  if (values.area && !field('area').value) field('area').value = values.area;
  if (values.when && !field('date').value) {
    const [y, m] = values.when.split('-');
    field('date').value = `${y}年${Number(m)}月ごろ`;
  }
  const msg = field<HTMLTextAreaElement>('message');
  const line = `【シミュレーション結果】${svc ? `${svc.en}：${svc.ja}` : ''}／${scaleLabel}／${usageLabel}／更新：${labelOf('update', values.update)}${plan ? `（${plan.name}）` : ''}`;
  if (!msg.value.includes('【シミュレーション結果】')) msg.value = msg.value ? `${line}\n${msg.value}` : `${line}\n`;
}

// 各サービスの「相談する」→ そのサービスを選んだ状態でフォームへ
$$<HTMLAnchorElement>('a[href="#contact"]').forEach(a => a.addEventListener('click', () => {
  if (a.dataset.service) selectService(a.dataset.service);
  track('immersive_cta_click', { where: a.dataset.cta || 'unknown' });
}));
$$<HTMLAnchorElement>('[data-booking]').forEach(a => a.addEventListener('click', () => track('immersive_booking_click', { where: a.dataset.cta || '' })));
$$<HTMLAnchorElement>('a[data-cta="line"]').forEach(a => a.addEventListener('click', () => track('immersive_cta_click', { where: 'line' })));

let formStarted = false;
form.addEventListener('input', () => { if (!formStarted) { formStarted = true; track('immersive_form_start'); } }, { once: false });

const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const clean = (v: string, max: number) => v.replace(/\u0000/g, '').trim().slice(0, max);

function buildBody(): { subject: string; body: string } {
  const g = (n: string) => clean(String(new FormData(form).get(n) || ''), n === 'message' ? 2000 : 200);
  const svcSel = field<HTMLSelectElement>('service');
  const svcText = svcSel.value ? svcSel.options[svcSel.selectedIndex].text : '(未選択)';
  const body = [
    '【CORE IMMERSIVE 空間演出のご相談】',
    `会社名: ${g('company')}`,
    `ご担当者名: ${g('name')}`,
    `メール: ${g('email')}`,
    `電話: ${g('phone') || '(未記入)'}`,
    `用途: ${svcText}`,
    `導入目的: ${g('purpose') || '(未記入)'}`,
    `設置・開催地域: ${g('area') || '(未記入)'}`,
    `会場の規模: ${g('scale') || '(未選択)'}`,
    `予定日: ${g('date') || '(未記入)'}`,
    `ご予算: ${g('budget') || '(未選択)'}`,
    `単発／常設: ${g('usage') || '(未選択)'}`,
    '',
    '── ご相談の内容 ──',
    g('message'),
    '',
    `（${SITE.origin}${SITE.path} の相談フォームから作成）`,
  ].join('\n');
  return { subject: `【CORE IMMERSIVE】空間演出のご相談（${g('company')}）`, body };
}

function showError(msg: string, el?: HTMLElement) {
  errBox.textContent = msg; errBox.hidden = false;
  if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
  track('immersive_form_submit_error', { reason: msg.slice(0, 20) });
}

form.addEventListener('submit', e => {
  e.preventDefault();
  errBox.hidden = true;
  $$('[aria-invalid]', form).forEach(el => el.removeAttribute('aria-invalid'));
  // 人には見えない欄に値がある＝自動投稿か、ブラウザの自動入力。黙って止めず、別の手段を出す。
  if (field('website').value) return showFallback('このフォームから送信できませんでした。お手数ですが、下のどちらかでお送りください。');
  const need: Array<[string, string]> = [['company', '会社名'], ['name', 'ご担当者名'], ['email', 'メールアドレス'], ['service', '用途'], ['message', 'ご相談の内容']];
  for (const [n, label] of need) {
    const el = field(n);
    if (!el.value.trim()) return showError(`${label}を${n === 'service' ? '選んで' : '入力して'}ください。`, el);
  }
  if (!EMAIL_RE.test(field('email').value.trim())) return showError('メールアドレスの形を確かめてください（例：name@example.co.jp）。', field('email'));
  if (field('message').value.trim().length < 5) return showError('ご相談の内容を、もう少しだけ詳しくお書きください。', field('message'));
  const agree = field<HTMLInputElement>('agree');
  if (!agree.checked) return showError('プライバシーポリシーへの同意にチェックを入れてください。', agree);

  void submitInquiry();
});

function showBox(box: HTMLElement) {
  form.hidden = true;
  box.hidden = false;
  box.focus();
  box.scrollIntoView({ behavior: 'auto', block: 'center' });
}

// サーバーが受け付けた時だけ「受け付けました」。それ以外は送れていないと伝え、メール／LINEで送る手段に切り替える。
function showFallback(why: string, heading = 'まだ送信されていません') {
  $('#im-sendbox-h')!.textContent = heading;
  const { subject, body } = buildBody();
  mailBtn.href = `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  preview.textContent = body;
  copyStatus.textContent = '';
  $('#im-sendbox-why')!.textContent = why;
  showBox(sendbox);
}

let sending = false;
async function submitInquiry() {
  if (sending) return;
  sending = true;
  submitBtn.disabled = true;
  submitBtn.textContent = '送信しています…';
  const fd = new FormData(form);
  const payload: Record<string, unknown> = { agree: field<HTMLInputElement>('agree').checked };
  for (const n of ['company', 'name', 'email', 'phone', 'purpose', 'area', 'scale', 'date', 'budget', 'usage', 'message', 'website']) payload[n] = clean(String(fd.get(n) || ''), n === 'message' ? 2000 : 200);
  const svcSel = field<HTMLSelectElement>('service');
  payload.service = svcSel.value ? svcSel.options[svcSel.selectedIndex].text : '';
  let res: Response | null = null;
  let data: { ok?: boolean; id?: string; error?: string; field?: string } = {};
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    res = await fetch('/api/immersive-inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal });
    data = await res.json().catch(() => ({}));
    clearTimeout(timer);
  } catch { res = null; }
  sending = false;
  submitBtn.disabled = false;
  submitBtn.textContent = '相談を送信する';
  if (res && res.ok && data.ok && data.id) {
    $('#im-done-id')!.textContent = data.id;
    track('immersive_form_submit_success', { via: 'server' });
    showBox(doneBox);
    return;
  }
  if (res && res.status === 400 && data.field) {
    const map: Record<string, string> = { email: 'メールアドレスの形を確かめてください（例：name@example.co.jp）。', message: 'ご相談の内容を、もう少しだけ詳しくお書きください。', agree: 'プライバシーポリシーへの同意にチェックを入れてください。' };
    return showError(map[data.field] || '入力内容を確かめてください。', field(data.field));
  }
  track('immersive_form_submit_error', { reason: `server_${res ? res.status : 'network'}` });
  // 応答が受け取れなかった場合は、届いている可能性があるので「未送信」と言い切らない。
  if (!res) return showFallback('通信が途切れ、送信できたかを確認できませんでした。お急ぎの場合は、下のどちらかでお送りください。', '送信を確認できませんでした');
  showFallback(res.status === 429
    ? '短い時間に何度も送信されたため、受け付けを止めています。お手数ですが、下のどちらかでお送りください。'
    : '送信できませんでした（サーバーの不具合）。お手数ですが、下のどちらかでお送りください。');
}
// ここまで読み込めて初めて送信ボタンを押せるようにする（それまでは素の送信をさせない）
submitBtn.disabled = false;

mailBtn.addEventListener('click', () => track('immersive_form_submit_success', { via: 'mail_app_opened' }));
$('#im-send-line')!.addEventListener('click', async () => {
  const { body } = buildBody();
  let copied = false;
  try { await navigator.clipboard.writeText(body); copied = true; } catch { /* 古いブラウザ */ }
  if (!copied) {
    const ta = document.createElement('textarea');
    ta.value = body; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    ta.remove();
  }
  copyStatus.textContent = copied
    ? '相談文をコピーしました。開いたLINEのトークに貼り付けて送ってください。'
    : 'コピーできませんでした。「作成した相談文を見る」から文字を選んでコピーしてください。';
  track('immersive_form_submit_success', { via: 'line_opened' });
  window.open(SITE.lineUrl, '_blank', 'noopener');
});
$('#im-edit')!.addEventListener('click', () => { sendbox.hidden = true; form.hidden = false; field('company').focus(); });

// ---------- ギャラリー（全画面表示） ----------
(function gallery() {
  const dlg = $<HTMLDialogElement>('#im-lightbox');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const img = $<HTMLImageElement>('img', dlg)!;
  const cap = $<HTMLElement>('figcaption', dlg)!;
  const items = GALLERY as Gal[];
  let cur = 0; let opener: HTMLElement | null = null;
  function show(n: number) {
    cur = (n + items.length) % items.length;
    const g = items[cur];
    img.src = `/immersive/${g.img}-1600.webp`;
    img.alt = g.alt;
    cap.textContent = `${g.title} — ${g.kind === 'case' ? '施工事例' : 'CONCEPT VISUAL ／ AI生成による演出イメージ'}`;
  }
  $$<HTMLButtonElement>('.im-gal-btn').forEach(b => b.addEventListener('click', () => {
    opener = b; show(Number(b.dataset.gal)); dlg.showModal();
    track('immersive_gallery_view', { item: items[cur].img });
  }));
  $('.im-lb-close', dlg)!.addEventListener('click', () => dlg.close());
  $('.im-lb-prev', dlg)!.addEventListener('click', () => show(cur - 1));
  $('.im-lb-next', dlg)!.addEventListener('click', () => show(cur + 1));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
  dlg.addEventListener('close', () => opener?.focus());
})();

// ---------- スマホ下部の相談ボタン（ヒーローを過ぎたら出し、フォームの上では隠す） ----------
(function dock() {
  const dockEl = $<HTMLElement>('#im-dock');
  if (!dockEl) return;
  let pastHero = false, atContact = false, atFinal = false;
  const sync = () => {
    const on = pastHero && !atContact && !atFinal && window.innerWidth < 900;
    dockEl.classList.toggle('is-on', on);
    // 出ている間だけ、ページ下にボタンの高さぶんの余白を足す（最後の行が隠れないように）
    document.body.style.setProperty('--dock-h', on ? `${dockEl.offsetHeight}px` : '0px');
    dockEl.toggleAttribute('inert', !on);
  };
  new IntersectionObserver(([en]) => { pastHero = !en.isIntersecting; sync(); }).observe($('.im-hero')!);
  new IntersectionObserver(([en]) => { atContact = en.isIntersecting; sync(); }).observe($('#contact')!);
  new IntersectionObserver(([en]) => { atFinal = en.isIntersecting; sync(); }).observe($('.im-final')!);
  window.addEventListener('resize', sync, { passive: true });
  sync();
})();


// ---------- BEFORE / AFTER（つまみで境目を動かす。input range なのでキーボード・読み上げにも効く） ----------
(function beforeAfter() {
  const boxEl = $<HTMLElement>('#im-ba');
  if (!boxEl) return;
  const box: HTMLElement = boxEl;
  const range = $<HTMLInputElement>('.im-ba-range', box)!;
  const tabs = $$<HTMLButtonElement>('.im-ba-tab');
  let viewed = false;
  const set = (v: number) => {
    const n = Math.max(0, Math.min(100, v));
    box.style.setProperty('--pos', `${n}%`);
    range.value = String(n);
    range.setAttribute('aria-valuetext', `投影前 ${Math.round(n)}%・投影後 ${Math.round(100 - n)}%`);
    if (!viewed) { viewed = true; track('immersive_gallery_view', { item: 'before_after' }); }
  };
  range.addEventListener('input', () => set(Number(range.value)));
  // 画像のどこを押しても・なぞっても動く（指でも）
  let drag = false;
  const fromEvent = (e: PointerEvent) => { const r = box.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
  box.addEventListener('pointerdown', e => { if ((e.target as HTMLElement).closest('.im-ba-badge')) return; drag = true; box.setPointerCapture(e.pointerId); fromEvent(e); });
  box.addEventListener('pointermove', e => { if (drag) fromEvent(e); });
  const end = () => { drag = false; };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  function select(i: number, focus = false) {
    const id = tabs[i].dataset.ba!;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    $$<HTMLElement>('.im-ba-set', box).forEach(el => el.classList.toggle('is-on', el.dataset.ba === id));
    box.setAttribute('aria-labelledby', tabs[i].id);
    const c = COMPARE.find(x => x.id === id);
    if (c) range.setAttribute('aria-label', `${c.ja}の投影前と投影後の境目を動かす（左が投影前、右が投影後）`);
    set(50);
    if (focus) tabs[i].focus();
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => select(i)));
  $('.im-ba-tabs')!.addEventListener('keydown', e => {
    const k = (e as KeyboardEvent).key;
    const cur = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    const d = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault(); select((cur + d + tabs.length) % tabs.length, true);
  });
})();

// ---------- ROAI の仮定試算（入力値どおりに掛け算するだけ。実績や予測は出さない） ----------
(function roi() {
  const f = $<HTMLFormElement>('#im-roi');
  const out = $<HTMLElement>('#im-roi-out');
  if (!f || !out) return;
  const num = (n: string) => { const v = (f.elements.namedItem(n) as HTMLInputElement).value.trim(); return v === '' ? NaN : Number(v); };
  f.addEventListener('submit', e => e.preventDefault());
  f.addEventListener('input', () => {
    const [vis, spend, dv, ds, init, monthly] = ['visitors', 'spend', 'dv', 'ds', 'init', 'monthly'].map(num);
    if ([vis, spend, dv, ds, init, monthly].some(x => !Number.isFinite(x)) || vis < 0 || spend < 0 || init < 0 || monthly < 0) {
      out.innerHTML = '<p>6つを入力すると、仮定どおりになった場合の計算結果が出ます。</p>';
      return;
    }
    const before = vis * spend;
    const after = vis * (1 + dv / 100) * spend * (1 + ds / 100);
    const diff = Math.round(after - before);
    const net = diff - monthly;
    const payback = net > 0 ? Math.ceil(init / net) : null;
    const fmt = (n: number) => `${n < 0 ? '−' : ''}${yen(Math.abs(n))}`;
    out.innerHTML = `
      <dl class="im-roi-dl">
        <div><dt>仮定どおりの場合の月の売上の差</dt><dd>${fmt(diff)}</dd></div>
        <div><dt>月額費用を引いた差</dt><dd>${fmt(net)}</dd></div>
        <div><dt>初期費用を取り戻すまで（仮定）</dt><dd>${payback == null ? '月額費用を上回らないため計算できません' : `約${payback}か月`}</dd></div>
      </dl>`;
  });
})();
