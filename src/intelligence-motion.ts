// ============================================================
// CORE Intelligence LP — 動きの層（2026-11-29）
// 井出直毅サイト（naokiide.core-ai.jp）の動きの文法を移植：
// 起動演出 / 1文字ずつ現れる見出し / 巨大な縁取り文字 / 流れる帯 / 走査線と四隅 /
// 横から滑り込む / 傾くカードと描かれる枠線 / 粒子 / 追いかけるカーソル / 吸い寄せるボタン
//
// 守ること
//  - 動きを減らす設定では何もしない（本文はそのまま読める）
//  - 必要な要素が欠けたら何もしない（途中で止まって本文が隠れたままにならない）
//  - 起動演出は1回の訪問につき1回・押すかキーで飛ばせる・4秒で必ず消える
// ============================================================
import { OS_LIST, onSelect, selectOs } from './intelligence-scene';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

// ---------- OSの一覧と詳細（動きの設定に関係なく動かす：これが主な操作の道） ----------
const chips = $('#os-chips'), detail = $('#os-detail');
if (chips && detail) {
  OS_LIST.forEach(os => {
    const b = el('button', 'os-chip', `<i style="--c:${os.color}"></i>${os.name}`);
    b.type = 'button'; b.dataset.os = os.id; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => selectOs(os.id));
    chips.append(b);
  });
  const show = (id: string) => {
    const os = OS_LIST.find(o => o.id === id); if (!os) return;
    $$('.os-chip', chips).forEach(c => { const on = c.dataset.os === id; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); });
    detail.style.setProperty('--c', os.color);
    detail.innerHTML = `<p class="os-detail-name"><b>${os.name}</b><span>${os.ja}</span></p><dl><div><dt>扱う知識</dt><dd>${os.knows}</dd></div><div><dt>支える仕事</dt><dd>${os.does}</dd></div></dl>`;
    detail.classList.remove('flash'); void detail.offsetWidth; detail.classList.add('flash');
  };
  onSelect(show);
  // 何も選ばれていない状態を作らない（最初の1枚＝統括を表示）
  selectOs('nexus', false);
}

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const required = ['#intel-stage', '.hero-copy h1', '#knowledge', '.closing h2'];
if (!reduce && required.every(s => $(s))) run();

function run() {
  const root = document.documentElement;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('nm');

  // 1文字ずつ（読み上げは元の文のまま）
  function split(node: HTMLElement | null) {
    if (!node || node.dataset.split) return; node.dataset.split = '1';
    node.setAttribute('aria-label', node.innerText.replace(/\n/g, ''));
    let i = 0;
    const walk = (n: Node) => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        for (const ch of c.textContent || '') {
          if (!ch.trim()) { f.append(ch); continue; }
          const s = el('span', 'nm-ch'); s.textContent = ch; s.setAttribute('aria-hidden', 'true');
          s.style.setProperty('--i', String(i++));
          s.style.setProperty('--dx', (Math.random() * 240 - 120) + 'px');
          s.style.setProperty('--dy', (Math.random() * 200 - 100) + 'px');
          s.style.setProperty('--dr', (Math.random() * 90 - 45) + 'deg');
          f.append(s);
        }
        c.replaceWith(f);
      } else if (c.nodeType === 1 && (c as Element).tagName !== 'BR') walk(c);
    });
    walk(node);
  }

  // ヒーロー
  const h1 = $<HTMLElement>('.hero-copy h1')!;
  split(h1);
  const giant = el('div', '', [...'INTELLIGENCE'].map((c, i) => `<b style="--i:${i}">${c}</b>`).join(''));
  giant.id = 'nm-giant'; giant.setAttribute('aria-hidden', 'true'); $('#intel-stage .stage-inner')!.prepend(giant);

  // 流れる帯
  const band = (cls: string, html: string) => { const b = el('div', 'nm-band ' + cls, `<div><span>${html}</span><span>${html}</span><span>${html}</span></div>`); b.setAttribute('aria-hidden', 'true'); return b; };
  const bands = [
    band('', '知識は、資産になる。 <em>KNOWLEDGE AS CAPITAL</em> — 9つのOS <em>NINE OPERATING SYSTEMS</em> — '),
    band('rev', '残す <em>RECORD</em> ・ 型にする <em>DISTILL</em> ・ 確かめる <em>VERIFY</em> ・ 届ける <em>DELIVER</em> ・ '),
  ];
  const bandBox = el('div', 'nm-bands'); bandBox.append(...bands); $('#intel-stage')!.after(bandBox);

  // スクロールで現れる
  const io = new IntersectionObserver(items => items.forEach(i => { if (i.isIntersecting) { i.target.classList.add('nm-in'); io.unobserve(i.target); } }), { threshold: .14 });
  $$<HTMLElement>('main h2').forEach(n => { split(n); io.observe(n); });
  $$('.section-lead, .voice-example, .comparison > div, .shot, .principle li, .km-client, .km-table, .license-grid > div, .trust-card, .price-grid article, .steps li, .honest, details').forEach(n => { n.classList.add('nm-slide'); io.observe(n); });
  $$('.os-grid article, .km-steps li, .flow article, .asset-card').forEach(n => {
    n.classList.add('nm-frame', 'nm-tilt');
    n.insertAdjacentHTML('beforeend', '<svg class="nm-draw" aria-hidden="true"><rect x="0" y="0" width="100%" height="100%" pathLength="1"/></svg>');
    io.observe(n);
  });
  $$('.shot').forEach(s => s.append(el('i', 'nm-scan'), ...['a', 'b', 'c', 'd'].map(k => el('i', 'nm-corner ' + k))));
  const km = $('#km-flow'); if (km) io.observe(km);

  // 進み具合で満ちる線（「話す→任せる」と知識の流れ）
  const fills = $$('.agent-path ol, #km-flow');

  // 粒子：知識の粒がポインターに引かれて回る
  const bg = el('canvas'); bg.id = 'nm-bg'; bg.setAttribute('aria-hidden', 'true'); document.body.append(bg);
  const g = bg.getContext('2d')!; let W = 0, H = 0;
  const mouse = { x: innerWidth * .65, y: innerHeight * .35, seen: false };
  const dots = Array.from({ length: innerWidth < 760 ? 34 : 80 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: Math.random() - .5, vy: Math.random() - .5 }));
  const resize = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; bg.width = W * d; bg.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  addEventListener('resize', resize); resize();
  function drawDots(t: number) {
    g.clearRect(0, 0, W, H);
    const cx = mouse.seen ? mouse.x : W * (.5 + .3 * Math.cos(t / 2600)), cy = mouse.seen ? mouse.y : H * (.45 + .25 * Math.sin(t / 1900));
    for (const p of dots) {
      const dx = cx - p.x, dy = cy - p.y, d = Math.hypot(dx, dy) || 1;
      if (d < 260) { const f = (260 - d) / 260 * .09; p.vx += dx / d * f - dy / d * f * .8; p.vy += dy / d * f + dx / d * f * .8; }
      p.vx *= .985; p.vy *= .985; p.vx += (Math.random() - .5) * .04; p.vy += (Math.random() - .5) * .04;
      p.x = (p.x + p.vx + W) % W; p.y = (p.y + p.vy + H) % H;
      g.fillStyle = 'rgba(125,211,252,.7)'; g.fillRect(p.x, p.y, 1.8, 1.8);
      if (d < 150) { g.strokeStyle = `rgba(125,211,252,${(150 - d) / 560})`; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(cx, cy); g.stroke(); }
    }
  }

  // カーソル（マウスのみ）
  type Follower = HTMLElement & { x: number; y: number; ph?: number };
  let ring: Follower | null = null; let tags: Follower[] = [];
  if (fine) {
    ring = el('div', 'nm-cur ring') as unknown as Follower; ring.x = mouse.x; ring.y = mouse.y;
    tags = ([['知識', '#7dd3fc', 0], ['判断', '#fbbf24', 2.1], ['実行', '#c084fc', 4.2]] as [string, string, number][]).map(([name, c, ph]) => {
      const t = el('div', 'nm-cur tag', `<span>${name}</span>`) as unknown as Follower; t.style.setProperty('--c', c); t.ph = ph; t.x = innerWidth / 2; t.y = 300; return t;
    });
    [ring, ...tags].forEach(n => { n.setAttribute('aria-hidden', 'true'); document.body.append(n); });
    addEventListener('pointerover', e => ring!.classList.toggle('big', !!(e.target as Element).closest?.('a,button,summary')));
    $$('.button, .brand, header nav a, .text-link').forEach(m => {
      m.classList.add('nm-mag');
      m.addEventListener('pointermove', e => { const r = m.getBoundingClientRect(); m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; });
      m.addEventListener('pointerleave', () => { m.style.transform = ''; });
    });
    $$('.nm-tilt').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', (x - .5) * 4 + 'deg'); card.style.setProperty('--rx', (.5 - y) * 3.5 + 'deg');
        card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
      });
      card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });
  }
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; }, { passive: true });

  const off = [0, 0]; let lastY = scrollY, boost = 0;
  function frame(t: number) {
    if (root.classList.contains('motion-paused')) { requestAnimationFrame(frame); return; }
    const y = scrollY; boost = boost * .92 + Math.abs(y - lastY) * .08; lastY = y;
    bands.forEach((b, i) => {
      const row = b.firstElementChild as HTMLElement, one = (row.firstElementChild as HTMLElement).offsetWidth || 1;
      off[i] = (off[i] + .7 + boost * .5) % one;
      row.style.transform = `translate3d(${i ? off[i] - one : -off[i]}px,0,0)`;
    });
    for (const f of fills) {
      const r = f.getBoundingClientRect(); const p = Math.max(0, Math.min(1, (innerHeight * .8 - r.top) / (r.height + innerHeight * .2)));
      f.style.setProperty('--fill', p.toFixed(3));
    }
    if (ring) {
      ring.x += (mouse.x - ring.x) * .2; ring.y += (mouse.y - ring.y) * .2;
      ring.style.transform = `translate(${ring.x}px,${ring.y}px)`;
      tags.forEach(n => {
        const a = t / 1500 + (n.ph || 0);
        const tx = mouse.seen ? mouse.x + Math.cos(a) * 130 : innerWidth * (.5 + .36 * Math.cos(a * .6));
        const ty = mouse.seen ? mouse.y + Math.sin(a) * 90 : innerHeight * (.5 + .28 * Math.sin(a * .9));
        n.x += (tx - n.x) * .045; n.y += (ty - n.y) * .045; n.style.transform = `translate(${n.x}px,${n.y}px)`;
      });
    }
    drawDots(t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // 起動演出（1回の訪問につき1回・約2.3秒・押すかキーで飛ばせる）
  let seen = false;
  try { seen = sessionStorage.getItem('core-intel-boot') === '1'; sessionStorage.setItem('core-intel-boot', '1'); } catch { /* 保存できない端末でも動く */ }
  const reveal = () => { root.classList.add('nm-ready'); h1.classList.add('nm-in'); };
  if (seen || location.hash) { reveal(); return; }
  root.classList.add('nm-booting');
  const boot = el('div', '', '<div class="orbit"><i></i><i></i><i></i></div><div class="log" aria-hidden="true"></div><div class="count" aria-hidden="true">0</div>');
  boot.id = 'nm-boot'; boot.setAttribute('role', 'button'); boot.setAttribute('aria-label', '演出を飛ばす'); boot.tabIndex = 0;
  document.body.append(boot);
  OS_LIST.forEach((os, i) => {
    const a = i / OS_LIST.length * Math.PI * 2;
    const b = el('div', 'wire'); b.dataset.l = os.name.toUpperCase();
    b.style.cssText = `left:${50 + Math.cos(a) * 34 - 8}%;top:${48 + Math.sin(a) * 30 - 5}%;width:16%;height:10%;animation-delay:${.25 + i * .13}s;--c:${os.color}`;
    boot.append(b);
  });
  const count = $('.count', boot)!, log = $('.log', boot)!, start = performance.now();
  const lines = ['会社の知識を集める', '部署のOSをつなぐ', '判断を準備する', '仕事を任せる'];
  let done = false;
  const finish = () => {
    if (done) return; done = true; boot.classList.add('out');
    root.classList.remove('nm-booting');
    setTimeout(reveal, 300);
    setTimeout(() => boot.remove(), 1100);
  };
  const timer = setInterval(() => {
    const p = Math.min(1, (performance.now() - start) / 2000);
    count.textContent = String(Math.round(p * 100));
    log.innerHTML = lines.slice(0, Math.ceil(p * lines.length)).join('<br>');
    if (p >= 1 || done) { clearInterval(timer); setTimeout(finish, 250); }
  }, 40);
  setTimeout(finish, 4000);
  boot.addEventListener('click', finish);
  addEventListener('keydown', finish, { once: true });
}
