#!/usr/bin/env python3
"""AI検索の読み取り診断（標準ライブラリだけ・外部AIの利用料なし）

  python3 llmo_check.py https://example.com/ --name 会社名 --out report.html
  --via https://preview.example  … 同じ点検を別の配信元で行う（対策前後の比較用）

公開ページをGETで読むだけ。AIの回答に出るかどうかは測らない（別工程）。
お客様の許可を得たサイトにだけ使う。"""
import argparse, html, json, re, sys, time, urllib.error, urllib.request, urllib.robotparser
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit

UA = 'Mozilla/5.0 (compatible; LLMO-Check/1.0)'
SEARCH_BOTS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot']
OK, WARN, NG, HUMAN = '良好', '改善', '要対応', '人が確認'

class Page(HTMLParser):
    SKIP = {'script', 'style', 'noscript', 'template', 'svg'}
    def __init__(s, text):
        super().__init__(convert_charrefs=True)
        s.skip = 0; s.body = False; s.cur = None
        s.title = ''; s.h1 = []; s.text = []; s.canonical = ''; s.robots = ''; s.desc = ''; s.ld = []; s.links = []
        s.feed(text); s.close()
        s.chars = len(re.sub(r'\s+', '', ''.join(s.text)))
    def handle_starttag(s, t, a):
        a = {k: v or '' for k, v in a}
        if t == 'script' and 'ld+json' in a.get('type', ''): s.cur = 'ld'; s.ld.append('')
        if t in s.SKIP: s.skip += 1
        elif t == 'body': s.body = True
        elif t == 'title' and not s.title: s.cur = 'title'
        elif t == 'h1': s.cur = 'h1'; s.h1.append('')
        elif t == 'a': s.links.append(a.get('href', ''))
        elif t == 'link' and 'canonical' in a.get('rel', '').lower().split(): s.canonical = a.get('href', '')
        elif t == 'meta':
            n = a.get('name', '').lower()
            if n == 'robots': s.robots = a.get('content', '').lower()
            if n == 'description': s.desc = a.get('content', '')
    def handle_endtag(s, t):
        if t in s.SKIP: s.skip = max(0, s.skip - 1)
        if t in ('title', 'h1', 'script'): s.cur = None
    def handle_data(s, d):
        if s.cur == 'ld': s.ld[-1] += d
        if s.skip: return
        if s.cur == 'title': s.title += d
        if s.cur == 'h1': s.h1[-1] += d
        if s.body: s.text.append(d + ' ')

class Net:
    def __init__(s, via): s.via = via.rstrip('/') if via else None
    def get(s, url):
        real = url
        if s.via:
            p = urlsplit(url); real = s.via + (p.path or '/') + (f'?{p.query}' if p.query else '')
        try:
            r = urllib.request.urlopen(urllib.request.Request(real, headers={'User-Agent': UA}), timeout=20)
        except urllib.error.HTTPError as e: r = e
        except (urllib.error.URLError, TimeoutError, OSError) as e: return 0, '', '', str(e)
        final = r.geturl()
        if s.via and final.startswith(s.via): q = urlsplit(url); final = f'{q.scheme}://{q.netloc}' + final[len(s.via):]
        time.sleep(.15)
        raw = r.read(5_000_000); enc = r.headers.get_content_charset() or 'utf-8'
        try: body = raw.decode(enc, 'replace')
        except LookupError: body = raw.decode('utf-8', 'replace')
        return r.status, r.headers.get_content_type(), body, final

norm = lambda u: urlunsplit((*urlsplit(u)[:2], urlsplit(u).path.rstrip('/') or '/', '', ''))
def ld_nodes(x):
    if isinstance(x, list):
        for i in x: yield from ld_nodes(i)
    elif isinstance(x, dict):
        yield x
        for v in x.values():
            if isinstance(v, (dict, list)): yield from ld_nodes(v)

def sitemap_urls(net, url, depth=0):
    st, _, body, _ = net.get(url)
    if st != 200 or not re.search(r'<(urlset|sitemapindex)\b', body): return None
    locs = [html.unescape(x.strip()) for x in re.findall(r'<loc>(.*?)</loc>', body, re.S)]
    if '<sitemapindex' in body and depth < 2: return [u for l in locs[:20] for u in (sitemap_urls(net, l, depth + 1) or [])]
    return locs

def check(start, via=None, limit=30):
    net = Net(via); sp = urlsplit(start); origin = f'{sp.scheme}://{sp.netloc}'; res = []
    add = lambda t, s, found, fix='': res.append({'title': t, 'status': s, 'found': found, 'fix': fix})
    st, _, body, final = net.get(start)
    if st != 200: raise SystemExit(f'最初のページを読めません: {start} → {st or final}')

    # 1 クローラー
    rs, _, rtxt, _ = net.get(origin + '/robots.txt'); maps = []
    if rs == 200 and not rtxt.lstrip().startswith('<'):
        rp = urllib.robotparser.RobotFileParser(); rp.parse(rtxt.splitlines()); maps = rp.site_maps() or []
        blocked = [b for b in SEARCH_BOTS if not rp.can_fetch(b, start)]
        add('AIの検索用クローラーを拒否していない', NG if blocked else OK, f'拒否しているもの：{"、".join(blocked)}' if blocked else f'{len(SEARCH_BOTS)}種類すべてを許可しています。', 'robots.txtで、検索に使うクローラーを許可します。')
    elif rs in (404, 410): add('AIの検索用クローラーを拒否していない', OK, 'robots.txtはありません（拒否なしとして扱われます）。')
    else: add('AIの検索用クローラーを拒否していない', WARN, f'robots.txtを正しく読めません（応答 {rs}）。', 'robots.txtを文字のファイルとして返します。')

    # 4 サイトマップ（対象ページの一覧にも使う）
    locs = None; used = ''
    for m in maps + [origin + '/sitemap.xml']:
        locs = sitemap_urls(net, m)
        if locs: used = m; break
    direct = sitemap_urls(net, origin + '/sitemap.xml')
    own = [u for u in dict.fromkeys(locs or []) if urlsplit(u).netloc == sp.netloc]
    targets = [start] + [u for u in own if norm(u) != norm(start)]
    if not own:
        targets += [u for u in dict.fromkeys(norm(urljoin(final, l)) for l in Page(body).links if not l.startswith(('mailto:', 'tel:', '#', 'javascript:'))) if urlsplit(u).netloc == sp.netloc and u != norm(start)]
    pages, bad = {}, []
    for u in targets[:limit]:
        st, ct, b, fin = net.get(u)
        if st == 200 and ct == 'text/html': pages[u] = (Page(b), fin)
        elif st != 200: bad.append(f'{u}（{st or "接続不可"}）')

    thin = [(u, p.chars) for u, (p, _) in pages.items() if p.chars < 200]
    add('JavaScriptなしで本文が読める', NG if thin else OK, f'本文がほとんど読めないページ {len(thin)}件：' + '、'.join(f'{u}（{c}文字）' for u, c in thin[:5]) if thin else f'確認した{len(pages)}ページすべてで、本文を200文字以上読めました。', '本文を最初からHTMLに入れて配信します。')

    fs, _, fb, _ = net.get(f'{origin}/llmo-check-not-found-7f3a')
    add('存在しないURLが404を返す', OK if fs in (404, 410) else NG, f'存在しないURLの応答は {fs} でした。' + ('' if fs in (404, 410) else f'「{Page(fb).title.strip()[:40] or "題名なし"}」が表示されます。'), '存在しないURLには404を返し、主要ページへの案内を置きます。')

    if not locs: add('サイトマップが正しい', WARN, 'サイトマップを読めません。', '見せたいページの一覧をsitemap.xmlに載せます。')
    else:
        foreign = [u for u in (direct or []) if urlsplit(u).netloc != sp.netloc]; noidx = [u for u, (p, _) in pages.items() if 'noindex' in p.robots and u in own]
        msg = []
        if foreign: msg.append(f'/sitemap.xml に別サイトのURLが{len(foreign)}件入っています')
        if bad: msg.append(f'開けないページ {len(bad)}件：' + '、'.join(bad[:3]))
        if noidx: msg.append(f'検索に出さない設定のページが{len(noidx)}件載っています')
        add('サイトマップが正しい', NG if foreign or bad else WARN if noidx else OK, '。'.join(msg) + '。' if msg else f'{len(own)}ページが載り、確認した範囲はすべて開けます。', '正しいサイトのURLだけを載せ、開けないURLを外します。')

    wrong = [u for u, (p, f) in pages.items() if p.canonical and norm(urljoin(u, p.canonical)) not in (norm(u), norm(f))]; none = [u for u, (p, _) in pages.items() if not p.canonical]
    add('各ページの正規URLが正しい', NG if wrong else WARN if none else OK, (f'別のURLを指すページ {len(wrong)}件：' + '、'.join(wrong[:4])) if wrong else (f'指定がないページ {len(none)}件：' + '、'.join(none[:4])) if none else '全ページが自分自身を指しています。', '各ページのcanonicalを、そのページ自身のURLにします。')

    titles = {}
    for u, (p, _) in pages.items(): titles.setdefault(p.title.strip(), []).append(u)
    dup = [t for t, us in titles.items() if len(us) > 1 or not t]; noh = [u for u, (p, _) in pages.items() if not any(h.strip() for h in p.h1)]
    add('題名と大見出しで内容が分かる', WARN if dup or noh else OK, '。'.join(x for x in [f'題名が重複または空 {len(dup)}種類' if dup else '', f'大見出しがないページ {len(noh)}件：' + '、'.join(noh[:4]) if noh else ''] if x) + ('。' if dup or noh else '確認した全ページに、重複しない題名と大見出しがあります。'), 'ページごとに、会社名と内容が分かる題名と大見出しを付けます。')

    alltext = ' '.join(''.join(p.text) for p, _ in pages.values())
    price = re.search(r'[¥￥]\s?\d[\d,]*|\d[\d,]*\s?(?:円|万円)', alltext); addr = re.search(r'〒?\d{3}-\d{4}|(?:都|道|府|県).{1,12}(?:市|区|町|村)', alltext)
    miss = [n for n, x in [('料金', price), ('所在地', addr)] if not x]
    add('料金・所在地が文字で書かれている', WARN if miss else OK, f'文字として見つからないもの：{"、".join(miss)}。' if miss else '料金と所在地を、どちらも文字で読み取れました。', '画像だけでなく、本文の文字でも書きます。')

    nodes, broken = [], []
    for u, (p, _) in pages.items():
        for raw in p.ld:
            try: nodes += list(ld_nodes(json.loads(raw)))
            except ValueError: broken.append(u)
    types = {t for n in nodes for t in (n.get('@type') if isinstance(n.get('@type'), list) else [n.get('@type')]) if isinstance(t, str)}
    org = [n for n in nodes if re.search(r'Organization|LocalBusiness|Corporation|ProfessionalService', str(n.get('@type'))) and n.get('name')]
    full = any(n.get('address') and (n.get('sameAs') or n.get('identifier')) for n in org)
    add('会社情報を構造化データで示している', NG if broken else OK if full else WARN, f'壊れているページ {len(broken)}件：{"、".join(broken[:3])}' if broken else '社名・住所・外部の確認先を読み取れました。' if full else '会社情報がありますが、住所か外部の確認先が足りません。' if org else '会社情報の構造化データがありません。', '社名・住所・法人番号や公式プロフィールを、画面の内容と同じ形で示します。')
    names = sorted({n['name'] for n in org if isinstance(n['name'], str)})
    add('社名・サービス名が統一されている', HUMAN, '読み取れた名称：' + ('、'.join(names[:8]) or 'なし') + '。表記ゆれがないか確認します。')
    copy = sorted(set(re.findall(r'(?:©|\(c\)|Copyright)\s*(20\d\d)', alltext, re.I)))
    add('古い料金や終了したサービスが残っていない', HUMAN, '機械では判断できません。担当者と一緒に確認します。' + (f'著作権表示の年：{"、".join(copy)}。' if copy else ''))
    return {'url': start, 'date': date.today().isoformat(), 'via': via, 'pages': len(pages), 'limit': limit, 'found': len(targets), 'types': sorted(types), 'checks': res}

def counts(r): return {s: sum(c['status'] == s for c in r['checks']) for s in (NG, WARN, OK, HUMAN)}

def render(results, name):
    e = html.escape; cls = {OK: 'ok', WARN: 'warn', NG: 'ng', HUMAN: 'hu'}; secs = ''
    def urls(t): return re.sub(r'https?://[^\s、（）。]+', lambda m: f'<span class="u">{m[0]}</span>', e(t))
    for label, r in results:
        c = counts(r)
        secs += f'<section><h2>{e(label)}</h2><p class="m">{e(r["url"])}　／　{r["pages"]}ページを確認' + (f'（{r["found"]}ページ中、上限{r["limit"]}）' if r['found'] > r['limit'] else '') + f'</p><p class="sum">要対応 <b>{c[NG]}</b>　改善 <b>{c[WARN]}</b>　良好 <b>{c[OK]}</b>　人が確認 <b>{c[HUMAN]}</b></p><table><thead><tr><th>項目</th><th>判定</th><th>分かったこと</th></tr></thead><tbody>'
        for x in sorted(r['checks'], key=lambda x: [NG, WARN, HUMAN, OK].index(x['status'])):
            secs += f'<tr><th>{e(x["title"])}</th><td><span class="{cls[x["status"]]}">{x["status"]}</span></td><td>{urls(x["found"])}' + (f'<p class="fix">直し方：{e(x["fix"])}</p>' if x['fix'] and x['status'] in (NG, WARN) else '') + '</td></tr>'
        secs += '</tbody></table></section>'
    return f'''<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>AI検索の読み取り診断｜{e(name)}</title><style>
@page{{size:A4;margin:16mm}}*{{box-sizing:border-box}}body{{margin:0 auto;max-width:860px;padding:32px 20px;color:#1b1b1f;font:15px/1.8 'Hiragino Sans','Noto Sans JP',sans-serif}}h1{{font-size:27px;line-height:1.4;margin:0}}h2{{font-size:20px;margin:36px 0 0;break-after:avoid}}.m{{color:#5b606b;margin:2px 0;overflow-wrap:anywhere}}.sum b{{font-size:22px;margin-right:10px}}
table{{width:100%;border-collapse:collapse;table-layout:fixed}}th,td{{text-align:left;vertical-align:top;padding:10px 8px;border-bottom:1px solid #d9dce3;font-size:14px}}thead th{{border-bottom:2px solid #1b1b1f}}thead th:first-child{{width:31%}}thead th:nth-child(2){{width:84px}}tr{{break-inside:avoid}}.u{{overflow-wrap:anywhere}}.fix{{margin:4px 0 0;color:#0b1f4d}}
td span.ok,td span.warn,td span.ng,td span.hu{{font-weight:700;white-space:nowrap}}.ok{{color:#176b3a}}.warn{{color:#8a5200}}.ng{{color:#b3201f}}.hu{{color:#4a4f5c}}.note{{margin-top:36px;padding-top:14px;border-top:1px solid #d9dce3;color:#5b606b;font-size:13px}}</style>
<h1>AI検索の読み取り診断</h1><p class="m">{e(name)}　／　診断日 {results[0][1]["date"]}　／　株式会社CORE</p>{secs}
<p class="note">公開ページをAIが読み取れる状態かを確認した結果です。AIの回答に実際に出る割合は、別の測定で確認します。検索順位やAIの回答への掲載を保証するものではありません。</p></html>'''

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('url', nargs='+'); ap.add_argument('--name', required=True); ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--label', action='append'); ap.add_argument('--via', action='append', help='URLごとの配信元。使わない所は -'); ap.add_argument('--limit', type=int, default=30); a = ap.parse_args()
    results = []
    for i, u in enumerate(a.url):
        via = a.via[i] if a.via and i < len(a.via) and a.via[i] != '-' else None
        r = check(u, via, a.limit); results.append((a.label[i] if a.label and i < len(a.label) else urlsplit(u).netloc, r)); print(results[-1][0], counts(r))
    a.out.write_text(render(results, a.name)); a.out.with_suffix('.json').write_text(json.dumps([{'label': l, **r} for l, r in results], ensure_ascii=False, indent=1))
