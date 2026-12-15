"""LLMO対策の公開物を、現行リリースの写しに対して組み立てる。
使い方: python3 build_release.py <release_dir> <base_release_dir>
置換対象が1つでも見つからなければ止まる（黙って素通りさせない）。"""
import html, json, re, sys
from pathlib import Path
from content import GUIDES, UPDATED
REL, BASE = Path(sys.argv[1]), Path(sys.argv[2])
CORP, STUDIO = 'https://www.core-ai.jp', 'https://studio.core-ai.jp'
NTA = 'https://www.houjin-bangou.nta.go.jp/henkorireki-johoto.html?selHouzinNo=5140001144190'
out = {}  # name -> text 

def src(name): return out.get(name) or (BASE / 'site' / name).read_text()
def sub(name, pairs):
    t = src(name)
    for a, b in pairs:
        assert t.count(a) >= 1, f'{name}: 見つからない: {a[:50]}'
        t = t.replace(a, b)
    out[name] = t

# ---------- 会社情報（構造化データ） ----------
def enrich(name):
    t = src(name); hit = 0
    def one(m):
        nonlocal hit
        d = json.loads(m.group(2))
        for x in d.get('@graph', [d]):
            if x.get('@id') == f'{CORP}/#org' and x.get('@type') == 'Organization':
                x['legalName'] = '株式会社CORE'
                x['alternateName'] = ['CORE Inc.', '株式会社ＣＯＲＥ']
                x['identifier'] = {'@type': 'PropertyValue', 'propertyID': '法人番号', 'value': '5140001144190'}
                x['sameAs'] = [NTA]
                x['foundingDate'] = '2026'
                x['disambiguatingDescription'] = '兵庫県神戸市東灘区に本社を置く、2026年設立のAI変革・AI開発・映像制作の会社。代表取締役は井出直毅。同名の他社とは別法人。'
                x['founder'] = {'@type': 'Person', '@id': f'{CORP}/#founder', 'name': '井出 直毅', 'url': 'https://naokiide.core-ai.jp/'}
                x['brand'] = {'@type': 'Brand', 'name': 'CORE Studio', 'url': f'{STUDIO}/studio'}
                hit += 1
            if x.get('@id') == f'{CORP}/#founder':
                x['url'] = 'https://naokiide.core-ai.jp/'; x['sameAs'] = ['https://naokiide.core-ai.jp/']
        return m.group(1) + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + m.group(3)
    t = re.sub(r'(<script[^>]*ld\+json[^>]*>)(.*?)(</script>)', one, t, flags=re.S)
    assert hit == 1, (name, hit); out[name] = t

# 画面部品(#root)の外に置くので、Reactの描画後も人とAIの両方に見える
def guide_nav(site):
    items = ''.join(f'<li><a href="{(CORP if g["site"]=="corp" else STUDIO)+g["path"] if g["site"]!=site else g["path"]}">{g["crumb"]}</a></li>' for g in GUIDES)
    return ('<nav class="core-guides" aria-label="解説記事"><style>.core-guides{background:#f6f7f9;color:#1b1b1f;border-top:1px solid #e3e5ea;'
      "font-family:'Noto Sans JP',system-ui,sans-serif;padding:32px 20px 112px}.core-guides div{max-width:1080px;margin:0 auto}"
      '.core-guides p{font-size:15px;font-weight:700;margin:0 0 8px}.core-guides ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:0 32px}'
      '.core-guides a{display:inline-flex;align-items:center;min-height:44px;color:#0033a0;font-size:15px;text-underline-offset:4px}</style>'
      f'<div><p>費用と進め方の解説</p><ul>{items}</ul></div></nav>')
def add_nav(name, site):
    t = src(name); assert t.count('</body>') == 1 and 'core-guides' not in t
    out[name] = t.replace('</body>', guide_nav(site) + '\n  </body>')

enrich('corp.html'); enrich('studio.html')
sub('corp.html', [
  ('<li><strong>PRISM</strong> — ひとり社長の経理・請求書・営業文を引き受けるAI参謀。月2,980円から・3日間無料。</li>',
   '<li><strong>CORE Intelligence</strong> — 経営・営業・顧客対応の情報と仕事を一つの運用に整理する企業AI OS。月9,800円／29,800円／49,800円（税込）。</li>'),
  ('<li><strong>IRIS / GUILD / RESONANCE / LUME / CRYSTAL / PULSE</strong> — 制作・業務・顧客対応・集客・電話応対などの領域別AIプロダクト。</li>',
   '<li><strong>PRISM / IRIS</strong> — 新規の受付を停止しています。</li>'),
  ('<dt>設立</dt><dd>2026年</dd>', '<dt>法人番号</dt><dd>5140001144190</dd>\n              <dt>設立</dt><dd>2026年</dd>'),
])
sub('studio.html', [
  ('当社はAIエージェントをはじめとする8つの自社サービスを開発・運営しています。', '当社はAIプロダクトを自社で開発・運営しています。'),
  ('17件の実績を見る', '18件の実績を見る'), ('制作実績（いずれも公開中）', '制作実績')])
sub('studio-about.html', [('当社はAIエージェントをはじめとする8つの自社サービスを開発・運営しています。', '当社はAIプロダクトを自社で開発・運営しています。')])
sub('studio-contact.html', [('映像制作</a>（¥89,800〜）', '映像制作</a>（税込 ¥98,000〜）')])
add_nav('corp.html', 'corp'); add_nav('studio.html', 'studio')

# 受付停止中のサービスは検索・AIの対象から外す（会社の説明と混ざるのを防ぐ）
for n in ['index.html', 'iris.html', 'invite.html']:
    t = src(n); assert 'name="robots"' not in t
    out[n] = t.replace('<title>', '<meta name="robots" content="noindex, follow" />\n    <title>', 1)

# ---------- /corp/sier の静的本文（画面部品 sierData.ts と同じ文言） ----------
SIER_FAQ = [
 ('まだ受注前ですが相談できますか？', 'できます。むしろ提案の材料が必要な段階からのご相談を歓迎します。要件が固まっていなくても構いません。'),
 ('エンドクライアントとの商談に同席できますか？', 'できます。技術側の説明や見積りの根拠が必要な商談にご一緒します。日程が合えば同席し、難しい場合は資料の形でご用意します。'),
 ('COREから顧客へ直接営業されることはありませんか？', '御社を経由しない直接営業を行わない運用を、契約条件としてご相談いただけます。着手前の書面で取り決めます。'),
 ('PoCだけお願いできますか？', 'できます。開発まで続けるかどうかは、動くものを見てから判断いただいて構いません。'),
 ('開発の一部分だけお願いできますか？', 'できます。AI部分だけを切り出しての依頼、既存チームの一部として参加する形、どちらも承ります。'),
 ('NDAは締結できますか？', 'できます。打ち合わせの前に締結できます。御社の書式でも構いません。'),
 ('どの程度の案件規模から対応できますか？', 'PoC・小規模の検証からご相談いただけます。規模の下限は設けていません。目安は〈案件規模の目安〉をご覧ください。'),
]
BANDS = [('PoC / プロトタイプ','100〜500万円程度','まず動くものを見せる段階'),('AI機能追加','200〜1,000万円程度','既存システムへの機能追加'),
 ('生成AIシステム','300〜1,500万円程度','RAG・社内AI等の新規構築'),('業務システム開発','500〜2,000万円程度','AI前提の業務システム一式'),('大型案件','個別相談','規模・範囲に応じて個別にお見積り')]
FLOW = [('案件相談','受注前・提案前でも構いません。案件の状況をお伺いします。'),('COREと技術・要件整理','技術的に何ができて何ができないか、その場で切り分けます。'),
 ('必要なら提案支援','商談への同席、提案資料の技術部分の作成を承ります。'),('PoC / 開発','合意した範囲だけを、二週間ごとに動くものでお見せしながら進めます。'),('SIerからエンドクライアントへ提供','成果物は御社を経由してお客様へお届けいただきます。')]
faq_html = lambda f: ''.join(f'<h3>{html.escape(q)}</h3><p>{html.escape(a)}</p>' for q, a in f)
faq_ld = lambda f: {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in f]}
def crumbs(site, name, path):
    home = (CORP + '/corp', '株式会社CORE') if site == 'corp' else (STUDIO + '/studio', 'CORE Studio')
    base = CORP if site == 'corp' else STUDIO
    return {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': home[1], 'item': home[0]}, {'@type': 'ListItem', 'position': 2, 'name': name, 'item': base + path}]}
ld = lambda *g: '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@graph': list(g)}, ensure_ascii=False, separators=(',', ':')) + '</script>'
sier = ('<style>#pre-corp{max-width:820px;margin:0 auto;padding:56px 20px 80px;color:#b9bcc4;font-family:\'Noto Sans JP\',system-ui,sans-serif;line-height:1.9}#pre-corp h1,#pre-corp h2,#pre-corp h3{color:#fff;line-height:1.5}#pre-corp a{color:#fff}#pre-corp td,#pre-corp th{border:1px solid #23262c;padding:9px;text-align:left}</style>'
 '<div id="pre-corp"><main><p>SIer 向け</p><h1>AI案件の技術側を、御社の内側から引き受けます。</h1><p>AI案件の営業同行・要件整理・PoC・設計・開発まで、必要な部分だけCOREが支援します。提案前・要件未確定・PoCのみ ── どの段階からでもご相談いただけます。</p>'
 '<h2>「外注先」ではなく、御社の裏にいるAI開発チーム。</h2><p>エンドクライアントとの契約は御社のまま。COREは御社の内側で、技術の部分だけを担当します。</p>'
 '<h2>できることを、具体的に。</h2><ul><li>生成AI / LLM：RAG、社内AI、AIチャット、文書検索、FAQ自動応答、ナレッジ検索、AIエージェント</li><li>AI × 業務システム：営業支援、問い合わせ自動化、書類処理、データ整理、レポート生成、社内業務効率化</li><li>既存システムへのAI機能追加：AI検索、AI要約、AI分類、AI生成、AI分析</li><li>PoC / プロトタイプ</li></ul>'
 '<h2>案件規模の目安</h2><table><tbody>' + ''.join(f'<tr><th>{a}</th><td>{b}</td><td>{c}</td></tr>' for a, b, c in BANDS) + '</tbody></table><p>※ 固定料金ではなく、ご相談いただきやすい案件規模の目安です。実際の見積りは、要件を伺ったうえで個別にお出しします。</p>'
 '<h2>相談から提供まで、5ステップ。</h2><ol>' + ''.join(f'<li><strong>{a}</strong>：{b}</li>' for a, b in FLOW) + '</ol><h2>よくあるご質問</h2>' + faq_html(SIER_FAQ) +
 '<p>受託開発（SIer協業を含む）の導入実績・案件数は、実績として公開できる段階に至るまでは記載しません。</p><p>ご相談：<a href="mailto:info@core-ai.jp">info@core-ai.jp</a>　<a href="/corp">株式会社CORE について</a></p></main></div>')
sub('corp-sier.html', [('<div id="root"></div>', f'<div id="root">{sier}</div>'),
  ('</head>', ld({'@type': 'Service', 'name': 'SIer向けAI開発パートナー', 'serviceType': 'AI開発支援', 'url': CORP + '/corp/sier', 'areaServed': {'@type': 'Country', 'name': '日本'}, 'provider': {'@id': CORP + '/#org', '@type': 'Organization', 'name': '株式会社CORE'}}, crumbs('corp', 'SIer向けAI開発パートナー', '/corp/sier'), faq_ld(SIER_FAQ)) + '\n  </head>')])

# ---------- 解説ページ ----------
CSS = """:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#fff;color:#1b1b1f;font-family:'Noto Sans JP',system-ui,-apple-system,'Hiragino Sans',sans-serif;font-size:16px;line-height:1.9;overflow-wrap:anywhere}
a{color:#0033a0;text-underline-offset:3px}a:focus-visible{outline:3px solid #0033a0;outline-offset:3px}
header,footer{border-bottom:1px solid #e3e5ea}header div,footer div,main{max-width:800px;margin:0 auto;padding:0 20px}
header div{display:flex;justify-content:space-between;align-items:center;min-height:64px}header a{display:inline-flex;align-items:center;min-height:44px;font-weight:700;text-decoration:none;color:#1b1b1f}header a+a{color:#0033a0;font-size:15px}
main{padding-top:40px;padding-bottom:72px}.c{font-size:14px;color:#5b606b;margin:0 0 20px}h1{font-size:clamp(27px,5.4vw,40px);line-height:1.45;margin:0 0 12px;text-wrap:balance;word-break:auto-phrase}
.lead{font-size:17px;margin:24px 0 0;padding:20px;background:#f3f6fc;border-radius:8px}h2{font-size:clamp(21px,3.6vw,26px);line-height:1.5;margin:56px 0 14px;word-break:auto-phrase}h3{font-size:17px;line-height:1.6;margin:28px 0 4px}p{margin:0 0 16px}ul,ol{padding-left:1.5em;margin:0 0 16px}li{margin:0 0 8px}
.t{overflow-x:auto;margin:0 0 14px}table{border-collapse:collapse;width:100%;min-width:560px;font-size:15px;line-height:1.7}th,td{border-bottom:1px solid #d9dce3;padding:12px 10px;text-align:left;vertical-align:top}thead th{border-bottom:2px solid #1b1b1f}
.cta{margin-top:56px;padding:28px 24px;background:#0b1f4d;color:#fff;border-radius:8px}.cta h2{margin:0 0 8px;color:#fff}.cta a{display:inline-flex;align-items:center;min-height:48px;padding:0 24px;margin-top:8px;background:#fff;color:#0b1f4d;font-weight:700;border-radius:6px;text-decoration:none}
footer{border:0;border-top:1px solid #e3e5ea;font-size:14px;color:#5b606b}footer div{padding-top:24px;padding-bottom:48px}"""
for g in GUIDES:
    corp = g['site'] == 'corp'; base = CORP if corp else STUDIO; url = base + g['path']
    home = ('/corp', '株式会社CORE') if corp else ('/studio', 'CORE Studio')
    contact = 'mailto:info@core-ai.jp' if corp else '/studio/contact'
    org = {'@type': 'Organization', '@id': CORP + '/#org', 'name': '株式会社CORE', 'url': CORP + '/corp'}
    art = {'@type': 'Article', '@id': url + '#article', 'headline': g['h1'], 'description': g['desc'], 'datePublished': UPDATED, 'dateModified': UPDATED, 'inLanguage': 'ja', 'mainEntityOfPage': url, 'author': org, 'publisher': org, 'image': base + ('/og-core-v8.png' if corp else '/og-studio-v4.png')}
    e = html.escape
    out[g['file']] = f'''<!doctype html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{e(g['title'])}</title>
<meta name="description" content="{e(g['desc'])}" />
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large" />
<link rel="canonical" href="{url}" />
<link rel="icon" type="image/svg+xml" href="/core-icon-v2.svg" />
<meta property="og:type" content="article" /><meta property="og:url" content="{url}" /><meta property="og:title" content="{e(g['title'])}" /><meta property="og:description" content="{e(g['desc'])}" /><meta property="og:image" content="{art['image']}" /><meta property="og:locale" content="ja_JP" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700&display=swap" />
<style>{CSS}</style>
{ld(art, crumbs(g['site'], g['crumb'], g['path']), faq_ld(g['faq']))}
<script defer src="/ga.js" data-ga-site="{'corp' if corp else 'studio'}"></script>
</head>
<body>
<header><div><a href="{home[0]}">{home[1]}</a><a href="{contact}">無料で相談する</a></div></header>
<main>
<p class="c"><a href="{home[0]}">{home[1]}</a> ／ {g['crumb']}</p>
<h1>{e(g['h1'])}</h1>
<p class="c">株式会社CORE ／ 最終更新 <time datetime="{UPDATED}">2026年12月15日</time></p>
<p class="lead">{e(g['lead'])}</p>
{g['body']}
<h2>よくある質問</h2>
{faq_html(g['faq'])}
<h2>関連ページ</h2>
<ul>{''.join(f'<li><a href="{u}">{n}</a></li>' for u, n in g['related'])}</ul>
<section class="cta"><h2>ご相談・お見積り</h2><p>ご相談からお見積りのご提示までは無料です。1営業日以内にご返信します。</p><a href="{contact}">相談する</a></section>
</main>
<footer><div>株式会社CORE（法人番号 5140001144190）<br />〒658-0025 兵庫県神戸市東灘区魚崎南町7丁目11番7号 ／ <a href="mailto:info@core-ai.jp">info@core-ai.jp</a></div></footer>
</body>
</html>
'''
out['404.html'] = f'''<!doctype html><html lang="ja"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="robots" content="noindex" /><title>ページが見つかりません｜株式会社CORE</title><link rel="icon" type="image/svg+xml" href="/core-icon-v2.svg" /><style>{CSS}</style></head><body><main><h1>ページが見つかりません</h1><p>URLが変わったか、公開を終了した可能性があります。</p><ul><li><a href="{CORP}/corp">株式会社CORE 公式サイト</a></li><li><a href="{STUDIO}/studio">CORE Studio（映像・ウェブ・システム制作）</a></li><li><a href="{CORP}/academy/">CORE Academy（AI研修）</a></li><li><a href="mailto:info@core-ai.jp">お問い合わせ info@core-ai.jp</a></li></ul></main></body></html>
'''

# ---------- AI向けの案内・料金 ----------
t = src('llms-corp.txt')
a, b = t.index('## 自社プロダクト'), t.index('## 関連サイト')
t = t[:a] + '''## 提供中のサービスと料金（2026-12-15 時点・税込）

| サービス | 内容 | 料金 |
|---|---|---|
| AI Transformation | 経営目標から逆算した業務再設計・AI導入・計測 | 初回相談と見積り提示は無料、以降は個別見積り |
| CORE Intelligence | 経営・営業・顧客対応の情報と仕事を整理する企業AI OS | 月9,800円／29,800円／49,800円 |
| CORE NERI | 話すだけで会社の仕事が進む、経営者向けの音声AI | 月39,800円／113,800円／168,800円 |
| CORE Academy（法人研修） | 経営者AI講演90分／3時間研修／全4回の部門別研修 | 55,000円／220,000円／440,000円 |
| CORE Security | PC・共有設定・業務手順の点検と継続改善 | 月33,000円（PC1台込み）、追加PC1台 月3,300円 |
| SIer向けAI開発パートナー | SIerの内側でPoC・AI開発を担当 | PoC 100〜500万円程度が目安 |

- CORE Prism と CORE Iris は新規の受付を停止している。料金を案内しないこと。
- CORE Robots・ASHITAKA PROJECT・REGIONAL OS は構想または研究開発準備の段階で、販売中の製品ではない。

## 解説記事

- [中小企業のAI導入にかかる費用と進め方](https://www.core-ai.jp/guide/ai-cost)
- [LLMO（AI検索対策）とは。10の点検項目と測り方](https://www.core-ai.jp/guide/llmo)
- [AI動画制作の費用はいくら？](https://studio.core-ai.jp/studio/guide/ai-video-cost)

''' + t[b:]
for x, y in [('約3分', '約2分'), ('最終更新: 2026-09-06（CORE WEB 2035）', f'最終更新: {UPDATED}'),
  ('- 設立: 2026年\n', '- 法人番号: 5140001144190（国税庁 法人番号公表サイトで確認できる）\n- 設立: 2026年\n- 同名の会社が他にもある。本資料の株式会社COREは、神戸市東灘区に本社を置き、井出直毅が代表を務める法人\n'),
  ('- CORE NERI（音声先行の会社OS）: https://nexus.core-ai.jp/lp/', '- CORE NERI（音声先行の会社OS）: https://nexus.core-ai.jp/lp/\n- CORE Academy（AI研修）: https://www.core-ai.jp/academy/\n- CORE Security: https://www.core-ai.jp/corp/security\n- 代表 井出直毅の公式サイト: https://naokiide.core-ai.jp/')]:
    assert x in t, x; t = t.replace(x, y)
out['llms-corp.txt'] = t
t = src('llms-studio.txt')
for x, y in [('自社でAIプロダクトを8つ開発・運営している制作会社', '自社でAIプロダクトを開発・運営している制作会社'), ('AIエージェントを含む8つの自社サービスを開発・運営し', 'AIプロダクトを自社で開発・運営し'),
  ('制作実績（いずれも公開中）', '制作実績'), ('最終更新: 2026-12-02', f'最終更新: {UPDATED}'), ('／設立 2026年／', '／法人番号 5140001144190／設立 2026年／'),
  ('**Q. 映像制作はいくらからですか。**\n', '**Q. 映像制作はいくらからですか。**\nA. 15秒1本98,000円、30秒1本140,800円、60秒1本327,800円からです（すべて税込）。\n'),
  ('## 引用について', '## 解説記事\n\n- [AI動画制作の費用はいくら？尺別の料金と選び方](https://studio.core-ai.jp/studio/guide/ai-video-cost)\n\n## 引用について')]:
    assert x in t, x; t = t.replace(x, y)
out['llms-studio.txt'] = t
sub('pricing-corp.md', [('約3分', '約2分'), ('最終更新: 2026-09-06', f'最終更新: {UPDATED}'), ('¥89,800 から（税別・15秒1本／税込 ¥98,780）', '15秒1本 ¥98,000 から（税込）'),
  ('| CORE Prism |', '| CORE Intelligence | 企業AI OS（情報と仕事の整理） | 月 ¥9,800 / ¥29,800 / ¥49,800（税込） |\n| CORE Prism |'),
  ('## 制作（映像・ウェブ・受託開発）', '''## 研修・セキュリティ（税込）
- CORE Academy 法人研修: 講演90分 ¥55,000 / 3時間研修 ¥220,000 / 全4回 ¥440,000 — https://www.core-ai.jp/academy/
- CORE Security: 月 ¥33,000（PC1台込み）、追加PC1台 月 ¥3,300 — https://www.core-ai.jp/corp/security

## 制作（映像・ウェブ・受託開発）''')])

# ---------- サイトマップ・転送 ----------
t = src('sitemap-corp.xml')
for p in ['/corp', '/corp/sier']:
    assert f'<loc>{CORP}{p}</loc>\n    <lastmod>2026-09-06</lastmod>' in t
    t = t.replace(f'<loc>{CORP}{p}</loc>\n    <lastmod>2026-09-06</lastmod>', f'<loc>{CORP}{p}</loc>\n    <lastmod>{UPDATED}</lastmod>')
add = ''.join(f'  <url><loc>{CORP}{p}</loc><lastmod>{d}</lastmod></url>\n' for p, d in [('/academy/', '2026-12-14'), ('/intelligence/', '2026-12-14'), ('/guide/ai-cost', UPDATED), ('/guide/llmo', UPDATED)])
out['sitemap-corp.xml'] = t.replace('</urlset>', add + '</urlset>')
t = src('sitemap-studio.xml')
for p in ['', '/about', '/contact']: t = t.replace(f'<loc>{STUDIO}/studio{p}</loc><lastmod>2026-09-06', f'<loc>{STUDIO}/studio{p}</loc><lastmod>{UPDATED}')
out['sitemap-studio.xml'] = t.replace('</urlset>', f'  <url><loc>{STUDIO}/studio/guide/ai-video-cost</loc><lastmod>{UPDATED}</lastmod></url>\n</urlset>')

red = (BASE / 'site/_redirects').read_text()
for l in ['/robots.txt /robots-corp.txt 307\n', '/sitemap.xml /sitemap-corp.xml 307\n', '/llms.txt /llms-corp.txt 307\n', '/pricing.md /pricing-corp.md 307\n']:
    assert l in red; red = red.replace(l, '')
have = {l.split()[0] for l in red.splitlines() if l.strip()}
extra = [(g['path'], '/' + g['file']) for g in GUIDES] + [(g['path'] + '/', '/' + g['file']) for g in GUIDES]
# これまで「何でも受け皿」に頼っていた正規の画面。404化で消さないよう明示する
for p in ['/tokushoho', '/briefings', '/dashboard', '/strategy', '/stripe-status', '/ai-stats', '/ai-cost', '/audit-log', '/cashflow-forecast', '/company-setup', '/error-log', '/knowledge-usage', '/onboard-funnel', '/revenue-dashboard', '/roadmap-votes', '/secrets-health', '/social-shares', '/studio-funnel', '/web-vitals', '/verticals', '/industry', '/industry-ai', '/lp', '/lp/ultima', '/lp/music-school', '/connect/stripe']:
    extra += [(p, '/index.html'), (p + '/', '/index.html')]
for p in ['tokushoho', 'faq']: extra += [(f'/iris/{p}', '/iris.html'), (f'/iris/{p}/', '/iris.html')]
extra += [('/iris/privacy/', '/iris.html'), ('/iris/terms/', '/iris.html'), ('/company/', '/corp.html')]
extra += [(f'/corp/{p}/', f'/corp-{p}.html') for p in ['advisory', 'intelligence', 'academy', 'studio', 'ventures']]
red = red.rstrip('\n') + '\n' + ''.join(f'{a} {b} 200\n' for a, b in extra if a not in have)
(REL / 'site/_redirects').write_text(red)

# core-corp-edge が実際に配るのは /corp と /sitemap-corp.xml だけ。他は site と版が違うので触らない
EDGE = ['corp.html', 'sitemap-corp.xml']
for n in EDGE: assert (BASE / 'site' / n).read_text() == (BASE / 'site-edge' / n).read_text(), n
for n, text in out.items(): (REL / 'site' / n).write_text(text)
for n in EDGE: (REL / 'site-edge' / n).write_text(out[n])
for w, folder in [('core-web', 'site'), ('core-corp-edge', 'site-edge')]:
    cfg = json.loads((BASE / w / 'wrangler.json').read_text())
    cfg['assets']['directory'] = str(REL / folder)
    if w == 'core-web':
        cfg['main'] = 'llmo-entry.mjs'
        cfg['assets']['not_found_handling'] = '404-page'
        cfg['assets']['run_worker_first'] += ['/robots.txt', '/llms.txt', '/pricing.md', '/sitemap.xml', '/master/*', '/billing/*', '/pulse/*']
        (REL / w / 'llmo-entry.mjs').write_text("import previous from './immersive-worker.js';\nimport { withLlmoRoutes } from './llmo-router.mjs';\nexport default withLlmoRoutes(previous);\n")
        (REL / w / 'llmo-router.mjs').write_text((Path(__file__).parent / 'router.mjs').read_text())
    (REL / w / 'wrangler.json').write_text(json.dumps(cfg, indent=2, ensure_ascii=False) + '\n')
print('書き出し', len(out), '件:', ', '.join(sorted(out)))
