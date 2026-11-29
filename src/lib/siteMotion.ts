// ============================================================
// siteMotion — 会社トップ(/corp)と CORE Studio(/studio) の「動きの層」(2026-11-29)
//
// 井出直毅サイト(naokiide.core-ai.jp)の動き版が好評だったので、同じ文法を会社サイトに移した。
// 元: ide-naoki-cloudflare-20261126 / site/assets/motion.{css,js}
//
// 守っていること
//  - 動きを減らす設定の端末では何もしない（本文はそのまま読める）
//  - React が持つ文字は書き換えない。見出しは「見た目だけの写し」を重ねて1文字ずつ動かす
//    （React が後で文字を変えても壊れない。写しは自動で作り直す）
//  - 足した要素は画面を離れると全部外す（タブ切替で残骸を残さない）
//  - 起動演出は1回の訪問につき1回・押すかキーで飛ばせる・JSが止まっても4秒で自動で消える
// ============================================================
import './siteMotion.css';

export interface SiteMotionConfig {
  key: 'corp' | 'studio';
  /** 本体が描画済みかを判定する要素。無ければ何もしない */
  ready: string[];
  hero: string;
  heroTitle: string;
  /** 巨大な縁取り文字を入れる場所（この要素の先頭に入る） */
  giantInto: string;
  giantText: string;
  /** 走査線と四隅の枠を付ける要素（映像） */
  frame: string;
  bands: [string, string];
  /** 1文字ずつ現れる見出し */
  split: string;
  /** 横から滑り込む要素 */
  slide: string;
  /** 傾くカード（枠線が描かれる） */
  tilt: string;
  /** カーソルに吸い寄せられるボタン */
  magnet: string;
  tags: [string, string][];
  bootLines: string[];
  bootWires: string[];
}

export const BOOT_SEEN_KEY = (key: string) => `core-motion-boot-${key}`;

export function startSiteMotion(cfg: SiteMotionConfig): () => void {
  const noop = () => {};
  if (typeof window === 'undefined') return noop;
  const root = document.documentElement;
  const bootEl = document.getElementById('nm-boot');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);
  const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
  if (reduce || !cfg.ready.every(s => $(s))) { bootEl?.remove(); return noop; }

  const added: Element[] = [];
  const offs: (() => void)[] = [];
  const on = <K extends keyof WindowEventMap>(t: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => {
    addEventListener(t, f, o); offs.push(() => removeEventListener(t, f));
  };
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = '') => {
    const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e;
  };
  const deco = <T extends Element>(e: T) => { e.setAttribute('aria-hidden', 'true'); added.push(e); return e; };
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('nm', 'nm-' + cfg.key);

  // ── 見出しを1文字ずつ（React の文字はそのまま・見た目だけの写しを重ねる）──
  const STICK = '、。，．,.」』）)！？!?ー…・';
  const splitHosts: HTMLElement[] = [];
  function buildClone(host: HTMLElement) {
    host.querySelector(':scope > .nm-clone')?.remove();
    const clone = host.cloneNode(true) as HTMLElement;
    const wrap = el('span', 'nm-clone');
    wrap.setAttribute('aria-hidden', 'true');
    let i = 0;
    const walk = (n: Node) => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        let prev: HTMLElement | null = null;
        for (const ch of c.textContent ?? '') {
          if (!ch.trim()) { f.append(ch); prev = null; continue; }
          if (prev && STICK.includes(ch)) { prev.textContent += ch; continue; }
          const s = el('span', 'nm-ch'); s.textContent = ch;
          s.style.setProperty('--i', String(i++));
          s.style.setProperty('--dx', (Math.random() * 240 - 120) + 'px');
          s.style.setProperty('--dy', (Math.random() * 200 - 100) + 'px');
          s.style.setProperty('--dr', (Math.random() * 90 - 45) + 'deg');
          f.append(s); prev = s;
        }
        c.replaceWith(f);
      } else if (c.nodeType === 1) {
        const e = c as HTMLElement;
        if (e.classList.contains('nm-clone')) { e.remove(); return; }
        e.removeAttribute('id');
        if (e.tagName !== 'BR') walk(e);
      }
    });
    walk(clone);
    wrap.append(...clone.childNodes);
    host.append(wrap);
  }
  function split(host: HTMLElement) {
    if (host.classList.contains('nm-host') || !host.textContent?.trim()) return;
    const cs = getComputedStyle(host);
    if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') return;
    host.classList.add('nm-host');
    if (cs.position === 'static') host.classList.add('nm-host-rel');
    buildClone(host);
    splitHosts.push(host);
    // React が文字を変えたら写しを作り直す
    const mo = new MutationObserver(list => {
      if (list.some(m => ![...m.addedNodes, ...m.removedNodes].every(n => (n as Element).classList?.contains('nm-clone')))) {
        mo.disconnect(); buildClone(host); host.classList.add('nm-in'); mo.observe(host, { childList: true, characterData: true, subtree: true });
      }
    });
    mo.observe(host, { childList: true, characterData: true, subtree: true });
    offs.push(() => { mo.disconnect(); host.querySelector(':scope > .nm-clone')?.remove(); host.classList.remove('nm-host', 'nm-host-rel', 'nm-in'); });
  }

  // ── ヒーロー ──
  const hero = $(cfg.hero)!, title = $(cfg.heroTitle)!;
  split(title);
  // ── 流れる帯（Studio は巨大文字をこの中に入れるので先に作る）──
  const band = (cls: string, html: string) => deco(el('div', 'nm-band ' + cls, `<div><span>${html}</span><span>${html}</span><span>${html}</span></div>`));
  const bands = [band('', cfg.bands[0]), band('rev', cfg.bands[1])];
  const bandBox = deco(el('div', 'nm-bands'));
  bandBox.append(...bands); hero.after(bandBox);

  const giant = deco(el('div', 'nm-giant', [...cfg.giantText].map((c, i) => `<b style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</b>`).join('')));
  const giantInto = $(cfg.giantInto)!;
  giantInto.prepend(giant);
  const frame = $(cfg.frame);
  if (frame) frame.append(...[el('i', 'nm-scan'), ...['a', 'b', 'c', 'd'].map(k => el('i', 'nm-corner ' + k))].map(deco));

  // ── スクロールで現れる ──
  const io = new IntersectionObserver(items => items.forEach(i => {
    if (i.isIntersecting) { i.target.classList.add('nm-in'); io.unobserve(i.target); }
  }), { threshold: 0.12 });
  offs.push(() => io.disconnect());
  $$(cfg.split).forEach(n => { if (n !== title && !n.closest(cfg.tilt)) { split(n); if (n.classList.contains('nm-host')) io.observe(n); } });
  $$(cfg.slide).forEach(n => { n.classList.add('nm-slide'); io.observe(n); offs.push(() => n.classList.remove('nm-slide', 'nm-in')); });
  $$(cfg.tilt).forEach(n => {
    n.classList.add('nm-frame', 'nm-tilt');
    const svg = deco(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    svg.setAttribute('class', 'nm-draw');
    svg.innerHTML = '<rect x="0" y="0" width="100%" height="100%" pathLength="1"/>';
    n.append(svg); io.observe(n);
    offs.push(() => { n.classList.remove('nm-frame', 'nm-tilt', 'nm-in'); n.style.removeProperty('transform'); });
  });

  // ── 引き寄せられる粒（画面全体・クリックは素通り）──
  const bg = deco(el('canvas', 'nm-bg'));
  document.body.append(bg);
  const g = bg.getContext('2d')!;
  let W = 0, H = 0;
  const mouse = { x: innerWidth * 0.65, y: innerHeight * 0.35, seen: false };
  const dots = Array.from({ length: innerWidth < 760 ? 34 : 80 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: Math.random() - 0.5, vy: Math.random() - 0.5 }));
  const resize = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; bg.width = W * d; bg.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  on('resize', resize); resize();
  const dotRgb = getComputedStyle(root).getPropertyValue('--nm-dot').trim() || '0,100,216';
  function drawDots(t: number) {
    g.clearRect(0, 0, W, H);
    const cx = mouse.seen ? mouse.x : W * (0.5 + 0.3 * Math.cos(t / 2600)), cy = mouse.seen ? mouse.y : H * (0.45 + 0.25 * Math.sin(t / 1900));
    for (const p of dots) {
      const dx = cx - p.x, dy = cy - p.y, d = Math.hypot(dx, dy) || 1;
      if (d < 260) { const f = (260 - d) / 260 * 0.09; p.vx += dx / d * f - dy / d * f * 0.8; p.vy += dy / d * f + dx / d * f * 0.8; }
      p.vx *= 0.985; p.vy *= 0.985; p.vx += (Math.random() - 0.5) * 0.04; p.vy += (Math.random() - 0.5) * 0.04;
      p.x = (p.x + p.vx + W) % W; p.y = (p.y + p.vy + H) % H;
      g.fillStyle = `rgba(${dotRgb},.55)`; g.fillRect(p.x, p.y, 1.8, 1.8);
      if (d < 150) { g.strokeStyle = `rgba(${dotRgb},${(150 - d) / 600})`; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(cx, cy); g.stroke(); }
    }
  }

  // ── 追いかけるカーソル・吸い寄せボタン・傾くカード（マウスの端末だけ）──
  type Follower = HTMLElement & { x: number; y: number; ph: number };
  let ring: Follower | null = null;
  let tags: Follower[] = [];
  if (fine) {
    ring = deco(el('div', 'nm-cur ring')) as unknown as Follower; ring.x = mouse.x; ring.y = mouse.y;
    tags = cfg.tags.map(([name, c], k) => {
      const t = deco(el('div', 'nm-cur tag', `<span>${name}</span>`)) as unknown as Follower;
      t.style.setProperty('--c', c); t.ph = k * 2.1; t.x = innerWidth / 2; t.y = 300; return t;
    });
    document.body.append(ring, ...tags);
    on('pointerover', e => ring!.classList.toggle('big', !!(e.target as Element).closest?.('a,button,summary')));
    $$(cfg.magnet).forEach(m => {
      m.classList.add('nm-mag');
      const mv = (e: PointerEvent) => { const r = m.getBoundingClientRect(); m.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.35}px`; };
      const lv = () => { m.style.translate = ''; };
      m.addEventListener('pointermove', mv); m.addEventListener('pointerleave', lv);
      offs.push(() => { m.removeEventListener('pointermove', mv); m.removeEventListener('pointerleave', lv); m.classList.remove('nm-mag'); m.style.translate = ''; });
    });
    $$('.nm-tilt').forEach(card => {
      const mv = (e: PointerEvent) => {
        const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', (x - 0.5) * 3.5 + 'deg'); card.style.setProperty('--rx', (0.5 - y) * 3 + 'deg');
        card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
      };
      const lv = () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); };
      card.addEventListener('pointermove', mv); card.addEventListener('pointerleave', lv);
      offs.push(() => { card.removeEventListener('pointermove', mv); card.removeEventListener('pointerleave', lv); });
    });
  }
  on('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true;
    if (frame) { frame.style.setProperty('--px', (0.5 - e.clientX / innerWidth) * 14 + 'px'); frame.style.setProperty('--py', (0.5 - e.clientY / innerHeight) * 10 + 'px'); }
  }, { passive: true });

  // ── 毎フレーム ──
  const off = [0, 0];
  let lastY = scrollY, boost = 0, raf = 0;
  function tick(t: number) {
    const y = scrollY; boost = boost * 0.92 + Math.abs(y - lastY) * 0.08; lastY = y;
    const gr = giant.getBoundingClientRect();
    if (gr.bottom > -200 && gr.top < innerHeight + 200) giant.style.transform = `translate3d(${-y * 0.18}px,0,0)`;
    bands.forEach((b, i) => {
      const row = b.firstElementChild as HTMLElement, one = (row.firstElementChild as HTMLElement).offsetWidth || 1;
      off[i] = (off[i] + 0.7 + boost * 0.6) % one;
      row.style.transform = `translate3d(${i ? off[i] - one : -off[i]}px,0,0)`;
    });
    if (ring) {
      ring.x += (mouse.x - ring.x) * 0.2; ring.y += (mouse.y - ring.y) * 0.2;
      ring.style.transform = `translate(${ring.x}px,${ring.y}px)`;
      tags.forEach(n => {
        const a = t / 1500 + n.ph;
        const tx = mouse.seen ? mouse.x + Math.cos(a) * 130 : innerWidth * (0.5 + 0.36 * Math.cos(a * 0.6));
        const ty = mouse.seen ? mouse.y + Math.sin(a) * 90 : innerHeight * (0.5 + 0.28 * Math.sin(a * 0.9));
        n.x += (tx - n.x) * 0.045; n.y += (ty - n.y) * 0.045; n.style.transform = `translate(${n.x}px,${n.y}px)`;
      });
    }
    if (!document.hidden) drawDots(t);
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  offs.push(() => cancelAnimationFrame(raf));

  // ── 起動演出（HTML側で置いた #nm-boot があるときだけ）──
  let done = false, timer = 0;
  const reveal = () => { root.classList.add('nm-ready'); title.classList.add('nm-in'); };
  function finish() {
    if (done) return; done = true;
    try { sessionStorage.setItem(BOOT_SEEN_KEY(cfg.key), '1'); } catch { /* 保存できなくても動きは続ける */ }
    const b = document.getElementById('nm-boot');
    if (b) { b.classList.add('out'); setTimeout(() => b.remove(), 1000); setTimeout(reveal, 320); } else reveal();
  }
  if (bootEl && !location.hash) {
    bootEl.querySelector('.nm-boot-log')?.setAttribute('aria-hidden', 'true');
    cfg.bootWires.forEach((l, k) => {
      const [x, y, w, h] = [[6, 14, 34, 18], [62, 16, 26, 58], [8, 40, 24, 20], [34, 66, 22, 14], [70, 78, 18, 10]][k % 5];
      const b = el('div', 'nm-wire'); b.dataset.l = l; b.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%;animation-delay:${0.35 + k * 0.22}s`; bootEl.append(b);
    });
    const count = bootEl.querySelector('.nm-boot-count'), log = bootEl.querySelector('.nm-boot-log'), start = performance.now();
    timer = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / 1700);
      if (count) count.textContent = String(Math.round(p * 100));
      if (log) log.innerHTML = cfg.bootLines.slice(0, Math.ceil(p * cfg.bootLines.length)).join('<br>');
      if (p >= 1 || done) { clearInterval(timer); setTimeout(finish, 200); }
    }, 40);
    bootEl.addEventListener('click', finish);
    on('keydown', finish, { once: true });
    offs.push(() => clearInterval(timer));
  } else {
    bootEl?.remove();
    // 描画の次の瞬間に現す（最初から表示済みに見えると動きが消えるため）
    requestAnimationFrame(() => requestAnimationFrame(() => { done = true; reveal(); }));
  }

  return () => {
    offs.forEach(f => f());
    added.forEach(e => e.remove());
    document.getElementById('nm-boot')?.remove();
    root.classList.remove('nm', 'nm-' + cfg.key, 'nm-ready');
  };
}

// ── サイトごとの言葉と場所 ──
export const CORP_MOTION: SiteMotionConfig = {
  key: 'corp',
  ready: ['.ch-brand-hero', '.ch-brand-title', '.ch-brand-intro'],
  hero: '.ch-brand-hero',
  heroTitle: '.ch-brand-title',
  giantInto: '.ch-brand-intro',
  giantText: 'CORE',
  frame: '.ch-brand-stage',
  bands: [
    '核とは、人。 <em>CORE IS HUMAN</em> — AI <em>TRANSFORMATION</em> COMPANY — ',
    '考える <em>THINK</em> ・ つなぐ <em>CONNECT</em> ・ 変える <em>TRANSFORM</em> ・ ',
  ],
  split: '.ch-manifesto-h, .cv-section h2, .lp-section-pad h2, .cs-bleed-h, .cs-invite h2',
  slide: '.cv-card-intro p, .ch-hero-line',
  tilt: '.cv-card, .ch-card, .cs-neri-card',
  magnet: '.ch-cta-row a, .lp-nav-link',
  tags: [['人', '#7fb2ff'], ['技術', '#9fe0cf'], ['変革', '#e7c98f']],
  bootLines: ['課題を聴く', '核を見抜く', '仕組みを組み直す', '動かし続ける'],
  bootWires: ['FILM', 'CREED', 'TRANSFORM', 'SERVICES', 'COMPANY'],
};

export const STUDIO_MOTION: SiteMotionConfig = {
  key: 'studio',
  ready: ['.st-hero', '.st-hero-h1', '.st-hero-copy'],
  hero: '.st-hero',
  heroTitle: '.st-hero-h1',
  giantInto: '.nm-bands',
  giantText: 'CORE STUDIO',
  frame: '.st-reel-main',
  bands: [
    '映像 <em>FILM</em> — ウェブ <em>WEB</em> — 開発 <em>DEVELOPMENT</em> — ',
    '撮る <em>SHOOT</em> ・ つくる <em>BUILD</em> ・ 届ける <em>DELIVER</em> ・ ',
  ],
  split: 'h2.st-serif',
  slide: '.st-peek, .st-workcard',
  tilt: '.st-svc-card, .st-card',
  magnet: '.st-btn',
  tags: [['映像', '#D4A94F'], ['ウェブ', '#9fe0cf'], ['成果', '#f2f2f2']],
  bootLines: ['企画', '撮影', '編集', '公開'],
  bootWires: ['REEL', 'DIRECTOR', 'WORKS', 'PLANS', 'CONTACT'],
};

/**
 * 画面に本体が描かれてから動きを付け、画面を離れたら外す。
 * 本体が遅れて描かれることがあるので、最大3秒まで待つ（間に合わなければ何もしない＝起動演出だけ閉じる）。
 */
export function mountSiteMotion(cfg: SiteMotionConfig): () => void {
  let stop: (() => void) | null = null, cancelled = false, tries = 0, t = 0;
  const attempt = () => {
    if (cancelled) return;
    if (cfg.ready.every(s => document.querySelector(s)) || tries++ > 30) { stop = startSiteMotion(cfg); return; }
    t = window.setTimeout(attempt, 100);
  };
  t = window.setTimeout(attempt, 0);
  return () => { cancelled = true; clearTimeout(t); stop?.(); };
}
