#!/usr/bin/env node
// ============================================================
// CORE IMMERSIVE — immersive.html を src/immersive/content.mjs から書き出す
//   node scripts/buildImmersive.mjs
// 金額・サービス・ギャラリーは content.mjs が正本。この HTML を手で直さない。
// ============================================================
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
  SITE, SERVICES, ENTRY, PERMANENT, PRICE_ROWS, PRICE_TERMS, PLANS, PLAN_NOTES, CALENDAR, INDUSTRIES, ROAI_KPIS, OS_FEATURES,
  SIM, GALLERY, SEASONS, COMPARE, yen, priceText,
} from '../src/immersive/content.mjs';

// 日本語パスで new URL().pathname を使うと化ける（memory: env_url_pathname_percent_encodes_japanese_path）
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const URL_ = `${SITE.origin}${SITE.path}`;
const TITLE = 'CORE IMMERSIVE｜AI映像・プロジェクションマッピング・空間演出｜株式会社CORE';
const DESC = 'CORE IMMERSIVEは、AI映像制作とプロジェクションマッピングを組み合わせた株式会社COREの空間演出サービス。小規模な店舗・ホテル・クリニックから商品発表会、コンサート、観光施設まで。トライアル98,000円〜、常設導入と月額の映像更新にも対応します。';
const OG = `${SITE.origin}/immersive/og-immersive-v1.jpg`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** レスポンシブ画像。eager はヒーローだけ */
function pic(name, alt, { eager = false, cls = '', sizes = '100vw' } = {}) {
  return `<img class="${cls}" src="/immersive/${name}-1280.webp" srcset="/immersive/${name}-768.webp 768w, /immersive/${name}-1280.webp 1280w, /immersive/${name}-1600.webp 1600w" sizes="${sizes}" alt="${esc(alt)}" width="1600" height="1067" ${eager ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"'}>`;
}
const arrow = '<svg class="im-arrow" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
const label = (no, en) => `<p class="im-label"><span>${no}</span><span class="im-label-sep" aria-hidden="true">/</span>${en}</p>`;
const concept = '<span class="im-concept">CONCEPT VISUAL ／ AI生成による演出イメージ</span>';

const btnPrimary = (where, text = '無料で空間演出を相談する') => `<a class="im-btn" href="#contact" data-cta="${where}">${text} ${arrow}</a>`;

// ---------------- FAQ（表示と構造化データで同じものを使う） ----------------
const FAQ = [
  ['小規模な店舗でも依頼できますか？', 'できます。壁1面やテーブル1卓、商品1点からご相談いただけます。まず写真と図面で検討する空間演出トライアル（98,000円〜・税別）もご用意しています。'],
  ['費用はいくらかかりますか？', 'このページの料金表が参考開始価格（税別）です。機材費・施工費・当日運営費・交通費は条件により別途で、ヒアリングと必要に応じた現地調査のあとに正式なお見積もりをお出しします。'],
  ['どのような場所でも投影できますか？', '壁面、床面、商品、建築物など、さまざまな対象に対応できます。ただし、素材、色、周囲の明るさ、投影距離などに応じた技術検証が必要です。鏡面やガラス、直射日光の当たる面は効果が出にくいことがあります。'],
  ['明るい場所や屋外でも利用できますか？', '周囲の明るさや投影面積に応じて機材を選びます。日中の屋外など、条件によって十分な演出効果が得られない場合もあり、その場合は事前にお伝えします。'],
  ['映像制作だけを依頼できますか？', 'できます。マッピング専用AI映像制作（148,000円〜・税別）で、お手持ちのプロジェクターやイベント会社の機材、施設の常設設備に合わせた映像をつくります。'],
  ['プロジェクターを持っていなくても依頼できますか？', 'できます。案件に応じて機材の構成をご提案し、レンタル・購入・リースの別と金額を見積もりに明記します。'],
  ['既存のプロジェクターを活用できますか？', '機材の仕様や設置環境を確認し、利用できるかを判断します。'],
  ['写真を送れば、すぐに演出イメージを作ってもらえますか？', '自動ですぐに作る仕組みはありません。トライアルでは、いただいた写真と図面をもとに、担当者がコンセプトを考えて制作します。'],
  ['音楽に合わせた演出は可能ですか？', '楽曲の構成に合わせた映像制作や、音楽と映像を連動させる演出をご提案できます。'],
  ['常設型の導入はできますか？', 'できます（常設導入 980,000円〜・税別）。施設の環境に応じた機材選定、設置、運用方法、映像の更新プランをご提案します。'],
  ['人の動きに反応する映像も作れますか？', 'センサーや映像制御の技術を使った個別開発として、対応を検討します。'],
  ['映像を定期的に変更できますか？', '月額のコンテンツ更新（CONTINUOUS EXPERIENCE）で、季節やイベントに合わせた映像の更新をご提案します。'],
  ['全国対応していますか？', '神戸・大阪を中心に、関西一円と全国の案件についてご相談いただけます。現地調査、交通費、施工体制などは個別に確認します。'],
  ['導入にはどのくらいの期間がかかりますか？', '規模、制作内容、機材の調達、現地での施工などによって異なります。ご希望の開催日や導入日を踏まえて工程をご提案します。'],
  ['文化財や歴史的建造物への投影はできますか？', '施設管理者の許可、文化財の保護、安全性、光環境などの条件を確認したうえで企画します。業務用の高輝度機材と専門の施工会社との協力が前提です。'],
  ['施工の実績はありますか？', 'CORE IMMERSIVEは2026年12月に始めた新しいサービスで、このページの画像は生成AIでつくった演出イメージです。映像制作の実績はCORE Studioの実績ページでご覧いただけます。施工事例ができ次第、イメージとは分けて掲載します。'],
  ['AI映像の著作権はどうなりますか？', '使用する素材、生成AIサービス、音楽などの利用条件を確認し、案件に応じて契約時に使用範囲を定めます。'],
];

const ld = [
  {
    '@context': 'https://schema.org', '@type': 'Organization', '@id': 'https://www.core-ai.jp/#organization',
    name: '株式会社CORE', url: 'https://www.core-ai.jp/corp', email: SITE.email,
    logo: 'https://www.core-ai.jp/core-512-v2.png',
  },
  {
    '@context': 'https://schema.org', '@type': 'Service', '@id': `${URL_}#service`,
    name: 'CORE IMMERSIVE', serviceType: '空間演出・プロジェクションマッピング・AI映像制作',
    description: DESC, url: URL_, provider: { '@id': 'https://www.core-ai.jp/#organization' },
    areaServed: [{ '@type': 'Country', name: '日本' }],
    hasOfferCatalog: {
      '@type': 'OfferCatalog', name: 'CORE IMMERSIVE のサービス',
      itemListElement: [
        ...PRICE_ROWS.map(s => ({
          '@type': 'Offer', name: `${s.en}：${s.ja}`, description: s.scope,
          priceSpecification: { '@type': 'PriceSpecification', minPrice: s.price, priceCurrency: 'JPY', valueAddedTaxIncluded: false },
        })),
        ...PLANS.filter(p => p.price != null).map(p => ({
          '@type': 'Offer', name: `CONTINUOUS EXPERIENCE ${p.name}`, description: p.fit,
          priceSpecification: { '@type': 'UnitPriceSpecification', minPrice: p.price, priceCurrency: 'JPY', unitText: 'MON', valueAddedTaxIncluded: false },
        })),
      ],
    },
  },
  {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'CORE Studio', item: `${SITE.origin}/studio` },
      { '@type': 'ListItem', position: 2, name: 'CORE IMMERSIVE', item: URL_ },
    ],
  },
  {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  },
];

// ---------------- 部品 ----------------
const services = SERVICES.map((s, i) => `
      <article class="im-svc${i % 2 ? ' is-rev' : ''}" id="svc-${s.id}" data-track-service="${s.id}">
        <figure class="im-svc-media im-reveal">${pic(s.img, s.alt, { sizes: '(min-width: 960px) 58vw, 100vw' })}<figcaption>${concept}</figcaption></figure>
        <div class="im-svc-body im-reveal">
          <p class="im-svc-no"><span>${s.no}</span> — ${s.en}<span class="im-svc-mood">${s.mood}</span></p>
          <h3 class="im-svc-title">${s.ja}</h3>
          <p class="im-svc-lead">${s.lead}</p>
          <p class="im-svc-text">${s.body}</p>
          ${s.note ? `<p class="im-svc-note">${s.note}</p>` : ''}
          <p class="im-svc-sub">主な対象</p>
          <ul class="im-tags">${s.targets.map(t => `<li>${t}</li>`).join('')}</ul>
          <p class="im-svc-price"><span class="im-svc-price-label">参考開始価格</span><strong>${yen(s.price)}〜</strong><span class="im-tax">税別・機材費等別途</span></p>
          <a class="im-link" href="#contact" data-service="${s.id}" data-cta="service-${s.id}">${s.en}について無料で相談する ${arrow}</a>
        </div>
      </article>`).join('');

const compare = `
        <div class="im-ba-tabs" role="tablist" aria-label="比較する空間を選ぶ">
          ${COMPARE.map((c, i) => `<button type="button" role="tab" id="ba-tab-${c.id}" aria-selected="${i === 0}" aria-controls="im-ba" tabindex="${i === 0 ? 0 : -1}" class="im-ba-tab" data-ba="${c.id}">${c.ja}</button>`).join('')}
        </div>
        <div class="im-ba" id="im-ba" role="tabpanel" aria-labelledby="ba-tab-${COMPARE[0].id}" style="--pos:50%">
          ${COMPARE.map((c, i) => `<div class="im-ba-set${i === 0 ? ' is-on' : ''}" data-ba="${c.id}">
            <div class="im-ba-after">${pic(c.after, c.altA, { sizes: '(min-width: 1240px) 1200px, 100vw' })}</div>
            <div class="im-ba-before">${pic(c.before, c.altB, { sizes: '(min-width: 1240px) 1200px, 100vw' })}</div>
          </div>`).join('')}
          <span class="im-ba-tag im-ba-tag-b" aria-hidden="true">BEFORE</span>
          <span class="im-ba-tag im-ba-tag-a" aria-hidden="true">AFTER</span>
          <span class="im-ba-line" aria-hidden="true"><span class="im-ba-knob"></span></span>
          <input class="im-ba-range" type="range" min="0" max="100" value="50" step="1" aria-label="投影前と投影後の境目を動かす（左が投影前、右が投影後）" aria-valuetext="投影前 50%・投影後 50%">
          <span class="im-ba-badge">${concept}</span>
        </div>
        <p class="im-ba-hint">つまみを左右に動かすと、投影する前と後を見比べられます。キーボードでは矢印キーで動かせます。</p>`;

const industries = INDUSTRIES.map(x => `
          <article class="im-ind im-reveal">
            <h3>${x.ja}</h3>
            <p class="im-ind-issue"><span>よくある課題</span>${x.issue}</p>
            <p class="im-ind-value">${x.value}</p>
            <p class="im-ind-kpi"><span>測れる指標の例</span>${x.kpi.join('・')}</p>
          </article>`).join('');

const entry = ENTRY.map(e => `
          <article class="im-entry${e.id === 'poc' ? ' is-key' : ''}" id="${e.id === 'poc' ? 'trial' : 'content-only'}">
            <div class="im-entry-head">
              <p class="im-entry-en">${e.en}</p>
              ${e.id === 'poc' ? '<span class="im-entry-badge">はじめての方に</span>' : ''}
            </div>
            <h3>${e.ja}</h3>
            <p class="im-entry-lead">${e.lead}</p>
            <p class="im-entry-price"><span class="im-entry-price-label">参考開始価格</span><strong>${e.price.toLocaleString('ja-JP')}</strong><span class="im-entry-yen">円〜</span><span class="im-tax">税別</span></p>
            <p class="im-entry-sub">${e.id === 'poc' ? 'ご提供内容' : '対応範囲'}</p>
            <ul class="im-entry-list">${e.items.map(t => `<li>${t}</li>`).join('')}</ul>
            <p class="im-entry-ex"><span>含まれないもの</span>${e.excludes}</p>
            <a class="im-btn${e.id === 'poc' ? '' : ' im-btn-ghost'}" href="#contact" data-service="${e.id}" data-cta="entry-${e.id}">${e.id === 'poc' ? 'トライアルについて相談する' : '映像制作について相談する'} ${arrow}</a>
          </article>`).join('');

const seasons = `
        <div class="im-season-stage" aria-live="polite">
          ${SEASONS.map((s, i) => `<figure class="im-season-img${i === 0 ? ' is-on' : ''}" data-season="${s.id}">${pic(s.img, s.alt, { sizes: '(min-width: 1240px) 1200px, 100vw' })}</figure>`).join('')}
          <span class="im-season-badge">${concept}</span>
        </div>
        <div class="im-season-tabs" role="radiogroup" aria-label="季節を選ぶ">
          ${SEASONS.map((s, i) => `<button type="button" role="radio" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}" class="im-season-tab" data-season="${s.id}"><span class="en">${s.en}</span><span class="ja">${s.ja}</span></button>`).join('')}
        </div>`;

const plans = PLANS.map(p => `
        <article class="im-plan${p.id === 'signature' ? ' is-key' : ''}">
          <p class="im-plan-name">${p.name}</p>
          <p class="im-plan-price">${p.price == null ? '<strong class="im-plan-ask">個別見積もり</strong>' : `<span class="im-plan-unit">月額</span><strong>${yen(p.price)}〜</strong><span class="im-tax">税別</span>`}</p>
          <p class="im-plan-fit">${p.fit}</p>
          <ul>${p.items.map(t => `<li>${t}</li>`).join('')}</ul>
        </article>`).join('');

const radios = (name, list, legend) => `
          <fieldset class="im-sim-q">
            <legend>${legend}</legend>
            <div class="im-chips">${list.map(o => `<label class="im-chip"><input type="radio" name="${name}" value="${o.v}"><span>${o.label}</span></label>`).join('')}</div>
          </fieldset>`;

const strengths = [
  ['AI CREATIVE', 'AI映像制作', '新しい生成AIと人のクリエイティブディレクションを組み合わせ、ブランドや空間に合わせたオリジナル映像をつくります。'],
  ['SPATIAL DESIGN', '空間演出設計', '投影する対象の形、空間の構造、光の環境、見る人の視点を踏まえて映像を設計します。'],
  ['MUSIC & ART', '音楽・芸術との融合', '映像だけでなく、音楽や芸術の表現を組み合わせた、総合的な体験をつくります。'],
  ['AI ENGINEERING', 'AI・システム開発', '株式会社COREのAI開発の技術を活かし、センサー連動やインタラクティブ演出、コンテンツ管理を案件に応じて設計します。'],
  ['CONTINUOUS CONTENT', '継続的な空間更新', '設置して終わりにせず、季節やイベントに合わせて映像を更新し、空間の価値を高め続けます。'],
];
const tech = [
  ['AI Generative Visuals', '生成AIによる映像制作'], ['Projection Mapping', '形に合わせた投影'],
  ['Multi-Projection & Edge Blending', '複数台をつなぐ投影'], ['Real-time Visual Rendering', 'その場で描く映像'],
  ['Audio Reactive Visuals', '音に反応する映像'], ['Interactive Sensors', '人の動きを読むセンサー'],
  ['Remote Content Management', '遠隔での映像更新'], ['Custom AI Development', '案件ごとのAI開発'],
];
const steps = [
  ['CONSULTATION', 'ヒアリング', '利用目的、ご予算、演出したい空間、開催時期、ブランドのイメージを伺います。ここまでは無料です。'],
  ['SITE SURVEY', '現地調査・技術検証', '投影距離、明るさ、投影面、電源、安全性、施工の条件などを確かめます。写真と図面での事前確認も可能です。'],
  ['CONCEPT DESIGN', '企画・演出設計', '空間のコンセプト、映像の方向性、演出の構成、機材の構成、正式なお見積もりをご提案します。'],
  ['PRODUCTION', '映像制作', 'AI映像、CG、音楽、グラフィックなどを組み合わせ、オリジナルのコンテンツを制作します。途中段階でご確認いただきます。'],
  ['INSTALLATION', '設営・マッピング調整', 'プロジェクターを設置し、投影面に合わせて映像を調整します。必要に応じて複数台を制御し、リハーサルを行います。'],
  ['EXPERIENCE', '本番・運用開始', 'イベントの本番、または常設での運用を始めます。'],
  ['EVOLUTION', '継続的なアップデート', 'ご希望に応じて、季節やイベントに合わせた映像の更新と、効果の振り返りを続けます。'],
];

const galleryConcept = GALLERY.filter(g => g.kind === 'concept');
const galleryCases = GALLERY.filter(g => g.kind === 'case');
const galleryItem = (g, i) => `<li class="im-gal-item${i === 0 || i === 5 ? ' is-wide' : ''}"><button type="button" class="im-gal-btn" data-gal="${GALLERY.indexOf(g)}" aria-label="${esc(g.title)}を大きく見る">${pic(g.img, g.alt, { sizes: '(min-width: 960px) 50vw, 100vw' })}<span class="im-gal-cap"><span class="im-gal-kind">${g.kind === 'case' ? '施工事例' : 'CONCEPT VISUAL'}</span>${g.title}</span></button></li>`;

const osMock = `
        <div class="im-os" aria-label="CORE SPACE OS の画面イメージ（構想段階のモックアップ）" role="img">
          <div class="im-os-bar"><span class="im-os-logo">CORE SPACE OS</span><span class="im-os-flag">CONCEPT ／ FUTURE VISION</span></div>
          <div class="im-os-body">
            <aside class="im-os-side">
              <p class="im-os-h">施設</p>
              <ul><li class="is-on"><i class="ok"></i>神戸 ラウンジ</li><li><i class="ok"></i>大阪 ダイニング</li><li><i class="warn"></i>京都 ギャラリー</li></ul>
              <p class="im-os-h">メニュー</p>
              <ul class="im-os-menu"><li class="is-on">プレビュー</li><li>カレンダー</li><li>コンテンツ</li><li>機器の状態</li><li>分析</li></ul>
            </aside>
            <div class="im-os-main">
              <div class="im-os-preview"><img src="/immersive/season-autumn-768.webp" alt="" width="768" height="512" loading="lazy" decoding="async"><span>再生中：AUTUMN ／ 紅葉</span></div>
              <div class="im-os-grid">
                <div class="im-os-card"><p class="im-os-h">今週の予定</p><ul class="im-os-cal"><li><b>月</b>紅葉</li><li><b>金</b>ディナー特別演出</li><li><b>土</b>記念日コース</li></ul></div>
                <div class="im-os-card"><p class="im-os-h">機器</p><ul class="im-os-status"><li><i class="ok"></i>投影機 A</li><li><i class="ok"></i>投影機 B</li><li><i class="warn"></i>再生機</li></ul></div>
                <div class="im-os-card"><p class="im-os-h">分析（画面の例）</p><div class="im-os-bars" aria-hidden="true"><span style="height:38%"></span><span style="height:52%"></span><span style="height:46%"></span><span style="height:64%"></span><span style="height:58%"></span><span style="height:72%"></span><span style="height:66%"></span></div></div>
              </div>
            </div>
          </div>
        </div>
        <p class="im-os-note">画面は将来の構想を描いたモックアップで、数字や施設名は架空の表示例です。CORE SPACE OSは現在提供していません。いまは導入先の環境に合わせて、遠隔での映像更新を個別に構築しています。</p>`;

const budgets = ['30万円未満', '30〜50万円', '50〜100万円', '100〜300万円', '300〜500万円', '500〜1,000万円', '1,000万円以上', '未定・相談したい'];
const scaleOpts = ['商品・小型オブジェ', '小規模な室内', '中規模な室内', '大規模な施設', '屋外・建築物', 'まだ決まっていない'];
const offerOpts = [...ENTRY, ...SERVICES, PERMANENT];

const html = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${TITLE}</title>
  <meta name="description" content="${DESC}" />
  <link rel="canonical" href="${URL_}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <meta name="theme-color" content="#050505" />
  <meta name="color-scheme" content="dark" />
  <link rel="icon" type="image/svg+xml" href="/core-icon-v2.svg" />
  <link rel="icon" type="image/png" sizes="192x192" href="/core-192-v2.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/core-180-v2.png" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="CORE Studio" />
  <meta property="og:locale" content="ja_JP" />
  <meta property="og:url" content="${URL_}" />
  <meta property="og:title" content="CORE IMMERSIVE — Beyond the Screen. 空間に、生命を。" />
  <meta property="og:description" content="${DESC}" />
  <meta property="og:image" content="${OG}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="CORE IMMERSIVE — Beyond the Screen." />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="CORE IMMERSIVE — Beyond the Screen. 空間に、生命を。" />
  <meta name="twitter:description" content="${DESC}" />
  <meta name="twitter:image" content="${OG}" />
  <link rel="preload" as="image" href="/immersive/hero-1280.webp" imagesrcset="/immersive/hero-768.webp 768w, /immersive/hero-1280.webp 1280w, /immersive/hero-1600.webp 1600w" imagesizes="100vw" fetchpriority="high" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400;500;600&family=Noto+Serif+JP:wght@500;600&family=Noto+Sans+JP:wght@400;500&display=swap" media="print" onload="this.media='all'" />
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400;500;600&family=Noto+Serif+JP:wght@500;600&family=Noto+Sans+JP:wght@400;500&display=swap" /></noscript>
  <style>html,body{margin:0;background:#050505;color:#F5F5F5}</style>
  ${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n  ')}
</head>
<body class="im">
  <a class="im-skip" href="#main">本文へ移動</a>

  <header class="im-header" id="top">
    <div class="im-header-in">
      <a class="im-logo" href="/immersive" aria-label="CORE IMMERSIVE トップ"><span class="im-logo-core">CORE</span><span class="im-logo-imm">IMMERSIVE</span></a>
      <nav class="im-nav" aria-label="CORE IMMERSIVE メニュー">
        <a href="#experiences">サービス</a>
        <a href="#before-after">導入前後</a>
        <a href="#trial">トライアル</a>
        <a href="#investment">料金</a>
        <a href="#continuous">月額更新</a>
        <a href="#gallery">ギャラリー</a>
        <a href="#faq">よくある質問</a>
        <a class="im-nav-studio" href="/studio">CORE Studio</a>
      </nav>
      <a class="im-btn im-btn-sm im-header-cta" href="#contact" data-cta="header">無料で相談する</a>
      <button type="button" class="im-menu-btn" aria-expanded="false" aria-controls="im-drawer"><span class="im-visually-hidden">メニューを開く</span><span aria-hidden="true"></span><span aria-hidden="true"></span></button>
    </div>
    <div class="im-drawer" id="im-drawer" hidden>
      <nav aria-label="CORE IMMERSIVE メニュー（モバイル）">
        <a href="#experiences">6つのサービス</a>
        <a href="#before-after">導入前と導入後</a>
        <a href="#industries">業種別の導入価値</a>
        <a href="#gallery">演出イメージ</a>
        <a href="#trial">空間演出トライアル</a>
        <a href="#investment">料金</a>
        <a href="#continuous">月額の映像更新</a>
        <a href="#simulator">概算予算を確認する</a>
        <a href="#faq">よくある質問</a>
        <a href="#contact">無料で相談する</a>
        <a href="/studio">CORE Studio トップへ</a>
        <a href="/studio/works">CORE Studio の制作実績</a>
      </nav>
    </div>
  </header>

  <main id="main">
    <section class="im-hero" aria-labelledby="im-hero-title">
      <div class="im-hero-media">${pic('hero', '巨大な建築空間の柱と床に、金と青と白の光の粒子が投影され、奥に一人の人物が立っている演出イメージ', { eager: true, cls: 'im-hero-img' })}</div>
      <canvas class="im-hero-particles" aria-hidden="true"></canvas>
      <div class="im-hero-shade" aria-hidden="true"></div>
      <div class="im-hero-copy">
        <nav class="im-crumbs" aria-label="パンくずリスト"><ol><li><a href="/studio">CORE Studio</a></li><li aria-current="page">CORE IMMERSIVE</li></ol></nav>
        <p class="im-hero-kicker">A CREATIVE DIVISION OF CORE STUDIO</p>
        <h1 id="im-hero-title"><span class="im-hero-brand">CORE IMMERSIVE</span><span class="im-hero-tag">Beyond the Screen.</span><span class="im-hero-main">空間に、生命を。</span></h1>
        <p class="im-hero-concept">現実空間を、メディアに変える。<span>AI × ART × SPACE</span></p>
        <p class="im-hero-sub">株式会社COREによる、AI映像とプロジェクションマッピングの空間演出サービス。<br class="im-br-pc">店舗・ホテルの壁面1面から、商品発表会、コンサート、観光施設まで。<br class="im-br-pc">企画・映像制作・投影設計・運用まで一貫してお引き受けします。</p>
        <div class="im-hero-cta">
          ${btnPrimary('hero')}
          <a class="im-btn im-btn-ghost" href="#trial" data-cta="hero-trial">トライアルプランを見る</a>
        </div>
        <p class="im-hero-links"><a href="#simulator" data-cta="hero-budget">概算予算を確認する</a><a href="#gallery" data-cta="hero-gallery">演出イメージを見る</a></p>
      </div>
      <p class="im-hero-note">${concept}</p>
    </section>

    <section class="im-sec im-vision" id="vision" aria-labelledby="vision-h">
      <div class="im-wrap">
        ${label('01', 'OUR VISION')}
        <h2 id="vision-h" class="im-h2 im-reveal">空間は、もう<br class="im-br-sp">固定されたものではない。</h2>
        <div class="im-vision-grid">
          <div class="im-vision-lines im-reveal">
            <p>壁は<em>キャンバス</em>に。</p>
            <p>建築は<em>スクリーン</em>に。</p>
            <p>音楽は<em>光</em>に。</p>
          </div>
          <div class="im-vision-text im-reveal">
            <p>AIが生み出す映像と、現実の空間を重ねることで、私たちは空間そのものを新しい表現の媒体へと変えていきます。</p>
            <p>大きな施設や大がかりな工事がなくても、空間は変えられます。小さな個室の壁1面、ひとつの商品、一夜のステージから。その場所だけの物語を、光で描きます。</p>
            <p>CORE IMMERSIVEは、CORE Studioの映像制作部門から生まれた、株式会社COREの空間演出サービスです。AI映像、芸術、空間演出、継続的な映像の更新、AI開発をひとつにまとめています。</p>
          </div>
        </div>
        <figure class="im-vision-media im-reveal">${pic('gal-lobby', 'ホテルロビーの高い壁に墨と金箔の風景が投影され、ゲストが歩いている演出イメージ', { sizes: '(min-width: 1240px) 1200px, 100vw' })}<figcaption>${concept}</figcaption></figure>
        <div class="im-positioning im-reveal">
          <p><span>CORE Studio</span>映像を創る。</p>
          <p><span>CORE IMMERSIVE</span>現実を演出する。</p>
        </div>
      </div>
    </section>

    <section class="im-sec" id="experiences" aria-labelledby="exp-h">
      <div class="im-wrap">
        ${label('02', 'OUR EXPERIENCES')}
        <h2 id="exp-h" class="im-h2 im-reveal">あらゆる空間を、<br class="im-br-sp">唯一無二の体験へ。</h2>
        <p class="im-intro im-reveal">商品ひとつから建築物全体まで。6つの領域で、導入目的と空間の条件に合わせた演出をご提案します。</p>
      </div>
      <div class="im-svc-list">${services}
      </div>
    </section>

    <section class="im-sec" id="before-after" aria-labelledby="ba-h">
      <div class="im-wrap">
        ${label('03', 'BEFORE / AFTER')}
        <h2 id="ba-h" class="im-h2 im-reveal">同じ空間が、<br class="im-br-sp">光ひとつで変わる。</h2>
        <p class="im-intro im-reveal">建物・家具・撮影位置はすべて同一です。違いは、投影した光と映像のみ。内装工事を伴わずに、空間の印象を変えられます。</p>
        ${compare}
      </div>
    </section>

    <section class="im-sec" id="industries" aria-labelledby="ind-h">
      <div class="im-wrap">
        ${label('04', 'VALUE BY INDUSTRY')}
        <h2 id="ind-h" class="im-h2 im-reveal">空間演出を、<br class="im-br-sp">経費ではなく投資に。</h2>
        <p class="im-intro im-reveal">私たちは「何を映すか」より先に、「何を改善したいか」を伺います。以下は業種ごとの代表的な課題と、導入前後で比較できる指標の例です。</p>
        <div class="im-inds">${industries}
        </div>
        <div class="im-roai" id="roai">
          <div class="im-roai-head">
            <p class="im-label">ROAI — RETURN ON AI</p>
            <h3 class="im-h3">空間演出の効果を、測れる形に。</h3>
            <p>COREは、AIへの投資がどれだけ返ってきたかを数字で確かめる考え方（ROAI）を大切にしています。空間演出でも、お客様の事業の目的に合わせて、導入の前と後で比べる指標を一緒に決める支援を構想しています。指標と測り方は案件ごとに定めます。COREに既存の測定システムや導入成果があるわけではありません。</p>
            <ul class="im-kpis">${ROAI_KPIS.map(k => `<li>${k}</li>`).join('')}</ul>
          </div>
          <form class="im-roi" id="im-roi" novalidate aria-labelledby="roi-h">
            <p id="roi-h" class="im-roi-h">仮定で試算する（数字はお客様ご自身で入力）</p>
            <div class="im-roi-grid">
              <label class="im-field"><span>月間の来店・来場者数（人）</span><input name="visitors" type="number" inputmode="numeric" min="0" step="1" placeholder="例：1200"></label>
              <label class="im-field"><span>平均の客単価（円）</span><input name="spend" type="number" inputmode="numeric" min="0" step="100" placeholder="例：8000"></label>
              <label class="im-field"><span>来店・来場者数の変化の仮定（%）</span><input name="dv" type="number" inputmode="decimal" step="0.5" placeholder="例：3"></label>
              <label class="im-field"><span>客単価の変化の仮定（%）</span><input name="ds" type="number" inputmode="decimal" step="0.5" placeholder="例：2"></label>
              <label class="im-field"><span>初期費用（円）</span><input name="init" type="number" inputmode="numeric" min="0" step="1000" placeholder="例：980000"></label>
              <label class="im-field"><span>月額費用（円）</span><input name="monthly" type="number" inputmode="numeric" min="0" step="1000" placeholder="例：110000"></label>
            </div>
            <div class="im-roi-out" id="im-roi-out" aria-live="polite"><p>6つを入力すると、仮定どおりになった場合の計算結果が出ます。</p></div>
            <p class="im-roi-note">これは入力された仮定を掛け合わせただけの計算で、COREの実績や予測ではありません。成果を保証するものでもありません。</p>
          </form>
        </div>
      </div>
    </section>

    <section class="im-sec" id="gallery" aria-labelledby="gal-h">
      <div class="im-wrap">
        ${label('05', 'EXPERIENCE GALLERY')}
        <h2 id="gal-h" class="im-h2 im-reveal">想像を超える<br class="im-br-sp">空間体験。</h2>
        <p class="im-intro">掲載画像は、生成AIで制作した演出イメージです（実際の施工事例ではありません）。画像を選ぶと拡大表示します。</p>
        <ul class="im-gal">${galleryConcept.map(galleryItem).join('')}</ul>
        ${galleryCases.length ? `<h3 class="im-h3">施工事例</h3><ul class="im-gal">${galleryCases.map(galleryItem).join('')}</ul>` : ''}
      </div>
      <dialog class="im-lightbox" id="im-lightbox" aria-label="演出イメージを大きく表示">
        <figure><img alt="" src="data:," width="1600" height="1067"><figcaption></figcaption></figure>
        <button type="button" class="im-lb-prev" aria-label="前の画像">‹</button>
        <button type="button" class="im-lb-next" aria-label="次の画像">›</button>
        <button type="button" class="im-lb-close" aria-label="閉じる">×</button>
      </dialog>
    </section>

    <section class="im-sec" id="trial-sec" aria-labelledby="trial-h">
      <div class="im-wrap">
        ${label('06', 'START SMALL')}
        <h2 id="trial-h" class="im-h2 im-reveal">まずは小さく検証し、<br>確かな判断で導入へ。</h2>
        <p class="im-intro im-reveal">本格導入の前に、貴社の空間で実現できる演出と必要な費用を、小規模に確認いただけます。社内でのご検討・稟議に必要な材料を揃えるための、最初のステップです。</p>
        <div class="im-entries">${entry}
        </div>
      </div>
    </section>

    <section class="im-sec im-invest" id="investment" aria-labelledby="inv-h">
      <div class="im-wrap">
        ${label('07', 'INVESTMENT')}
        <h2 id="inv-h" class="im-h2 im-reveal">料金と、その内訳を<br class="im-br-sp">明確に。</h2>
        <p class="im-intro">表示はすべて参考開始価格（税別）です。料金に含まれるもの・別途となるものを、ご契約前にすべて明示します。</p>
        <div class="im-table-scroll" tabindex="0" role="region" aria-label="料金表（横にスクロールできます）">
          <table class="im-table im-table-wide">
            <caption>サービス別の参考開始価格（税別）</caption>
            <thead><tr><th scope="col">サービス</th><th scope="col">基本制作範囲</th><th scope="col">投影対象</th><th scope="col">参考開始価格</th></tr></thead>
            <tbody>${PRICE_ROWS.map(s => `<tr><th scope="row"><span class="en">${s.en}</span>${s.ja}</th><td class="im-td-text">${s.scope}</td><td class="im-td-text">${s.surface}</td><td class="im-td-price">${yen(s.price)}〜</td></tr>`).join('')}</tbody>
          </table>
        </div>
        <dl class="im-terms">${PRICE_TERMS.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="im-hero-cta">${btnPrimary('pricing', '企画・見積もりを無料で相談する')}<a class="im-btn im-btn-ghost" href="#simulator" data-cta="pricing-sim">概算予算を確認する</a></div>
      </div>
    </section>

    <section class="im-sec im-living" id="living" aria-labelledby="living-h">
      <div class="im-wrap">
        ${label('08', 'LIVING SPACE')}
        <h2 id="living-h" class="im-h2 im-reveal">空間は、何度でも<br class="im-br-sp">生まれ変わる。</h2>
        <p class="im-intro im-reveal">同じレストラン、同じ家具、同じ視点のまま。投影する映像を替えるだけで、空間の印象はここまで変わります。季節を選んでご覧ください。</p>
        ${seasons}
        <p class="im-living-note">内装工事を繰り返すことなく、映像で空間の印象を更新します。季節、イベント、新商品、キャンペーンに合わせて、空間を育て続けられます。</p>
      </div>
    </section>

    <section class="im-sec" id="continuous" aria-labelledby="cont-h">
      <div class="im-wrap">
        ${label('09', 'CONTINUOUS EXPERIENCE')}
        <h2 id="cont-h" class="im-h2 im-reveal">空間を、<br class="im-br-sp">継続的にアップデートする。</h2>
        <p class="im-en-sub">CORE IMMERSIVE / CONTINUOUS EXPERIENCE</p>
        <p class="im-intro im-reveal">一度きりの演出で終わらせず、店舗・施設の映像を毎月更新する月額サービスです。施設ごとに、年間の演出カレンダーをご提案します。</p>
        <ol class="im-cal" aria-label="年間の演出カレンダーの例">${CALENDAR.map(c => `<li><span class="m">${c.m}</span><span class="t">${c.t}</span></li>`).join('')}</ol>
        <div class="im-plans">${plans}
        </div>
        <ul class="im-notes">${PLAN_NOTES.map(n => `<li>${n}</li>`).join('')}</ul>
        <a class="im-link" href="#contact" data-service="monthly" data-cta="plans">月額の映像更新について相談する ${arrow}</a>
      </div>
    </section>

    <section class="im-sec im-ossec" id="space-os" aria-labelledby="os-h">
      <div class="im-wrap">
        ${label('10', 'CORE SPACE OS — FUTURE VISION')}
        <h2 id="os-h" class="im-h2 im-reveal">空間を、ひとつの<br class="im-br-sp">ソフトウェアのように。</h2>
        <p class="im-en-sub">Space as a Service.</p>
        <p class="im-intro im-reveal">複数の店舗や施設の映像を、ひとつの画面から配信・予約・確認できる仕組みを構想しています。いまは提供していない、これから育てていく計画です。</p>
        ${osMock}
        <ul class="im-osf" aria-label="構想している機能">${OS_FEATURES.map(f => `<li>${f}</li>`).join('')}</ul>
      </div>
    </section>

    <section class="im-sec" id="why" aria-labelledby="why-h">
      <div class="im-wrap">
        ${label('11', 'WHY CORE')}
        <h2 id="why-h" class="im-h2 im-reveal">AIの技術と、人の感性。<br>その両方で、体験をつくる。</h2>
        <ol class="im-why">${strengths.map(([en, ja, body], i) => `<li class="im-reveal"><span class="im-why-no">${String(i + 1).padStart(2, '0')}</span><p class="im-why-en">${en}</p><h3>${ja}</h3><p>${body}</p></li>`).join('')}</ol>
        <h3 class="im-h3" id="technology">映像技術とAIが、現実を拡張する。</h3>
        <ul class="im-tech-list">${tech.map(([en, ja]) => `<li><span class="en">${en}</span><span class="ja">${ja}</span></li>`).join('')}</ul>
        <div class="im-tech-note">
          <p>お客様が手に入れるのは機材ではなく、空間での体験です。プロジェクター、映像を制御する機材、ソフトウェア、施工の方法は、案件の規模と会場の条件に合わせて選びます。</p>
          <p>大きな会場や明るい場所など、高い輝度や大がかりな設営が必要な演出は、業務用機材の調達と専門の施工会社との協力を前提にご提案します。協力先は案件ごとに確認し、お見積もりに明記します。</p>
        </div>
      </div>
    </section>

    <section class="im-sec" id="process" aria-labelledby="proc-h">
      <div class="im-wrap">
        ${label('12', 'PROCESS')}
        <h2 id="proc-h" class="im-h2 im-reveal">構想から、現実へ。</h2>
        <ol class="im-steps">${steps.map(([en, ja, body], i) => `<li class="im-reveal"><p class="im-step-no">STEP ${String(i + 1).padStart(2, '0')} — ${en}</p><h3>${ja}</h3><p>${body}</p></li>`).join('')}</ol>
        <div class="im-survey">
          <h3 class="im-h3">現地調査で確かめること</h3>
          <ul class="im-tags">${['投影距離と設置位置', '周囲の明るさ', '投影面の素材・色', '電源と配線', '来場者の動線と安全', '設置・撤去の時間', '施設の許可と規則'].map(t => `<li>${t}</li>`).join('')}</ul>
        </div>
      </div>
    </section>

    <section class="im-sec im-sim" id="simulator" aria-labelledby="sim-h">
      <div class="im-wrap">
        ${label('13', 'BUDGET SIMULATION')}
        <h2 id="sim-h" class="im-h2 im-reveal">貴社の空間に合う<br class="im-br-sp">プランを確認する。</h2>
        <p class="im-intro">4つの項目を選ぶと、適したサービスと参考開始価格を表示します。正式な金額は、条件を伺ったうえでお見積もりします。</p>
        <form class="im-sim-form" id="im-sim" novalidate>
          ${radios('purpose', SIM.purpose, '1. 利用目的')}
          ${radios('scale', SIM.scale, '2. 空間の規模')}
          ${radios('usage', SIM.usage, '3. 利用形態')}
          ${radios('update', SIM.update, '4. 映像の更新')}
          <div class="im-sim-row">
            <label class="im-field"><span>5. 開催・導入の予定時期（任意）</span><input type="month" name="when" autocomplete="off"></label>
            <label class="im-field"><span>6. 都道府県・設置地域（任意）</span><input type="text" name="area" maxlength="40" placeholder="例：兵庫県神戸市"></label>
          </div>
        </form>
        <div class="im-sim-result" id="im-sim-result" aria-live="polite">
          <p class="im-sim-empty">上の4つを選ぶと、ここに結果が出ます。</p>
        </div>
      </div>
    </section>

    <section class="im-sec" id="faq" aria-labelledby="faq-h">
      <div class="im-wrap im-narrow">
        ${label('14', 'FAQ')}
        <h2 id="faq-h" class="im-h2">よくあるご質問</h2>
        <div class="im-faq">${FAQ.map(([q, a]) => `<details><summary><span>Q.</span>${q}</summary><p>${a}</p></details>`).join('')}</div>
        <a class="im-link" href="#contact" data-cta="faq">ここに無いことを無料で質問する ${arrow}</a>
      </div>
    </section>

    <section class="im-sec im-brand" id="brand" aria-labelledby="brand-h">
      <div class="im-wrap">
        ${label('15', 'CORE FAMILY')}
        <h2 id="brand-h" class="im-h2 im-reveal">映像から、空間へ。<br>空間から、体験へ。</h2>
        <p class="im-intro">CORE Studioで培ったAI映像制作の技術と、株式会社COREのAI開発の技術、音楽・芸術との重なりによって、デジタルと現実の境目を越える体験をつくります。</p>
        <div class="im-tree">
          <a class="im-tree-root" href="${SITE.corpUrl}"><span class="en">株式会社CORE</span><span class="ja">会社のサイトへ</span></a>
          <ul class="im-tree-kids">
            <li><a href="/studio"><span class="en">CORE Studio</span><span class="ja">AI映像制作・広告クリエイティブ</span></a></li>
            <li class="is-here"><span class="en">CORE IMMERSIVE</span><span class="ja">プロジェクションマッピング・空間体験</span></li>
            <li><a href="${SITE.corpUrl}"><span class="en">CORE AI</span><span class="ja">AI開発・インタラクティブシステム</span></a></li>
            <li><span class="en">GAUCHE</span><span class="ja">音楽・芸術との連携</span></li>
          </ul>
        </div>
        <div class="im-trust">
          <div>
            <h3>確かめられること</h3>
            <ul>
              <li><a href="${SITE.worksUrl}">CORE Studio の映像・サイトの制作実績</a></li>
              <li><a href="${SITE.aboutUrl}">株式会社CORE の会社案内</a></li>
              <li>このページの料金表と、別になる費用の一覧</li>
              <li>導入の流れと、現地調査で確かめること</li>
            </ul>
          </div>
          <div>
            <h3>運営</h3>
            <p>株式会社CORE（CORE Studio）<br>代表 井出直毅<br>神戸・大阪を中心に対応<br><a href="mailto:${SITE.email}">${SITE.email}</a></p>
          </div>
        </div>
        <a class="im-link" href="/studio" data-cta="back-studio">CORE Studio のサービスを見る ${arrow}</a>
      </div>
    </section>

    <section class="im-final" aria-labelledby="final-h">
      <div class="im-final-media">${pic('cta', '黒い石の回廊の床から奥の壁へ、金色の光の粒子が流れていく演出イメージ', { sizes: '100vw' })}</div>
      <div class="im-final-shade" aria-hidden="true"></div>
      <div class="im-final-copy im-wrap">
        <p class="im-final-en">Every Space Has a Story.</p>
        <h2 id="final-h" class="im-final-h">その空間だけの物語を。</h2>
        <p class="im-final-sub">構想段階のご相談も歓迎しています。空間の写真や図面、ご予算、実現したいイメージをもとに、最適な演出をご提案します。ご相談からお見積もりのご提示までは無料です。</p>
        <div class="im-hero-cta">
          ${btnPrimary('final')}
          <a class="im-btn im-btn-ghost" href="${SITE.bookingUrl}" target="_blank" rel="noopener" data-cta="booking" data-booking="1">オンラインで打ち合わせする</a>
        </div>
        <p class="im-final-small">オンライン打ち合わせは、日程予約のページ（TimeRex）が新しいタブで開きます。</p>
      </div>
    </section>

    <section class="im-sec im-contact" id="contact" aria-labelledby="contact-h">
      <div class="im-wrap im-narrow">
        <p class="im-label">CONTACT</p>
        <h2 id="contact-h" class="im-h2">無料で空間演出を相談する</h2>
        <p class="im-intro">必須の入力は5項目です。図面や施工条件の詳細は、お打ち合わせの際に伺います。「相談を送信する」を押すと、担当者へ直接届きます。</p>
        <form class="im-form" id="im-form" method="post" novalidate>
          <div class="im-form-grid">
            <label class="im-field"><span>会社名 <b>必須</b></span><input name="company" required maxlength="120" autocomplete="organization"></label>
            <label class="im-field"><span>ご担当者名 <b>必須</b></span><input name="name" required maxlength="80" autocomplete="name"></label>
            <label class="im-field"><span>メールアドレス <b>必須</b></span><input name="email" type="email" required maxlength="200" autocomplete="email" inputmode="email"></label>
            <label class="im-field"><span>用途 <b>必須</b></span><select name="service" required><option value="">選んでください</option>${offerOpts.map(s => `<option value="${s.id}">${s.en}：${s.ja}</option>`).join('')}<option value="monthly">月額の映像更新</option><option value="undecided">まだ決まっていない</option></select></label>
            <label class="im-field im-field-full"><span>ご相談の内容 <b>必須</b></span><textarea name="message" required maxlength="2000" rows="5" placeholder="例：神戸の飲食店です。個室の壁に季節の映像を映したい。予算感を知りたい。"></textarea></label>
          </div>
          <details class="im-more">
            <summary>詳しく伝える（任意）</summary>
            <div class="im-form-grid">
              <label class="im-field"><span>電話番号</span><input name="phone" type="tel" maxlength="40" autocomplete="tel" inputmode="tel"></label>
              <label class="im-field"><span>設置・開催の予定地域</span><input name="area" maxlength="60" placeholder="例：大阪府大阪市"></label>
              <label class="im-field"><span>会場の規模</span><select name="scale"><option value="">選んでください</option>${scaleOpts.map(o => `<option>${o}</option>`).join('')}</select></label>
              <label class="im-field"><span>開催・導入の予定日</span><input name="date" maxlength="40" placeholder="例：2027年4月上旬"></label>
              <label class="im-field"><span>ご予算</span><select name="budget"><option value="">選んでください</option>${budgets.map(o => `<option>${o}</option>`).join('')}</select></label>
              <label class="im-field"><span>導入の目的</span><input name="purpose" maxlength="200" placeholder="例：記念日の予約を増やしたい"></label>
              <fieldset class="im-field im-field-full"><legend>単発／常設</legend><div class="im-chips">${['単発イベント', '期間限定の展示', '常設で導入', 'まだ決まっていない'].map(o => `<label class="im-chip"><input type="radio" name="usage" value="${o}"><span>${o}</span></label>`).join('')}</div></fieldset>
            </div>
          </details>
          <p class="im-form-attach">空間の写真や図面は、担当者からのメールへの返信か、LINEのトークでお送りください（このページには写真をアップロードする場所はありません）。</p>
          <input class="im-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
          <label class="im-check"><input type="checkbox" name="agree" required><span><a href="${SITE.privacyUrl}" target="_blank" rel="noopener">プライバシーポリシー（別タブ）</a>に同意します <b>必須</b></span></label>
          <p class="im-form-error" id="im-form-error" role="alert" hidden></p>
          <p class="im-form-attach">送信した内容は当社で180日間保存し、担当者へメールで通知します。迷惑送信を防ぐため、IPアドレスを約1時間保存します（いずれも Cloudflare 社のサービスを利用します）。</p>
          <noscript><p class="im-form-attach">このフォームは JavaScript が必要です。お手数ですが <a href="mailto:${SITE.email}">${SITE.email}</a> か <a href="${SITE.lineUrl}">LINE</a> でご連絡ください。</p></noscript>
          <button class="im-btn im-btn-wide" type="submit" id="im-submit" disabled>相談を送信する</button>
        </form>
        <div class="im-sendbox" id="im-done" hidden tabindex="-1" role="region" aria-labelledby="im-done-h">
          <p class="im-sendbox-h" id="im-done-h">ご相談を受け付けました</p>
          <p>担当者が内容を確認し、ご入力のメールアドレスにご連絡します。写真や図面は、そのメールへの返信でお送りいただけます。</p>
          <p class="im-sendbox-copy">受付番号：<span id="im-done-id"></span></p>
        </div>
        <div class="im-sendbox" id="im-sendbox" hidden tabindex="-1" role="region" aria-labelledby="im-sendbox-h">
          <p class="im-sendbox-h" id="im-sendbox-h">まだ送信されていません</p>
          <p id="im-sendbox-why">送信できませんでした。お手数ですが、下のどちらかでお送りください。</p>
          <p>下のどちらかで送ると、ご相談が届きます。メールはお使いのメールアプリが開き、本文は入力済みです。最後に送信ボタンを押してください。</p>
          <div class="im-sendbox-btns">
            <a class="im-btn" id="im-send-mail" href="mailto:${SITE.email}" data-cta="form-mail">メールで送る（${SITE.email}）</a>
            <button type="button" class="im-btn im-btn-ghost" id="im-send-line">相談文をコピーしてLINEで送る</button>
          </div>
          <p class="im-sendbox-copy" id="im-copy-status" role="status"></p>
          <details class="im-sendbox-preview"><summary>作成した相談文を見る</summary><pre id="im-preview"></pre></details>
          <button type="button" class="im-textbtn" id="im-edit">入力に戻って直す</button>
        </div>
        <div class="im-contact-alt">
          <a href="${SITE.bookingUrl}" target="_blank" rel="noopener" data-cta="booking-contact" data-booking="1">オンラインで打ち合わせを予約する（TimeRex・新しいタブ）</a>
          <a href="${SITE.lineUrl}" target="_blank" rel="noopener" data-cta="line">LINEで直接相談する（トーク画面が開きます）</a>
        </div>
      </div>
    </section>
  </main>

  <footer class="im-footer">
    <div class="im-wrap">
      <p class="im-logo"><span class="im-logo-core">CORE</span><span class="im-logo-imm">IMMERSIVE</span></p>
      <p class="im-footer-div">A Creative Division of CORE Studio — Beyond the Screen.</p>
      <nav aria-label="フッター">
        <a href="/studio">CORE Studio</a>
        <a href="/studio/film">映像制作</a>
        <a href="/studio/works">制作実績</a>
        <a href="/studio/about">会社案内</a>
        <a href="${SITE.corpUrl}">株式会社CORE</a>
        <a href="${SITE.privacyUrl}">プライバシーポリシー</a>
      </nav>
      <p class="im-footer-small">掲載している画像は、生成AIでつくった演出のイメージです。実際の施工事例ではありません。価格はすべて税別の参考開始価格です。<br>© 株式会社CORE</p>
    </div>
  </footer>

  <div class="im-dock" id="im-dock"><a class="im-btn im-btn-wide" href="#contact" data-cta="dock">無料で空間演出を相談する</a></div>

  <script type="module" src="/src/immersive/main.ts"></script>
</body>
</html>
`;

writeFileSync(resolve(ROOT, 'immersive.html'), html);
console.log('wrote immersive.html', html.length, 'bytes');
