import threading, unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from llmo_check import *

class Base(BaseHTTPRequestHandler):
    good = True
    def log_message(s, *a): pass
    def do_GET(s):
        o = f'http://{s.headers["Host"]}'; g = s.good; code, ct, b = 200, 'text/html; charset=utf-8', ''
        page = lambda p: f'<html><head><title>例{p}</title><link rel="canonical" href="{o}{p}"><script type="application/ld+json">{{"@type":"Organization","name":"例","address":"神戸","identifier":"1"}}</script></head><body><h1>例</h1>{"本文です。" * 60}料金 1,000円 〒650-0001</body></html>'
        if s.path == '/robots.txt': ct = 'text/plain'; b = f'User-agent: *\nAllow: /\nSitemap: {o}/sitemap.xml' if g else 'User-agent: OAI-SearchBot\nDisallow: /'
        elif s.path == '/sitemap.xml': ct = 'application/xml'; b = f'<urlset><url><loc>{o if g else "https://other.example"}/</loc></url><url><loc>{o}/a</loc></url></urlset>'
        elif s.path in ('/', '/a') and g: b = page(s.path)
        elif not g: b = '<html><head><title>同じ</title><script type="application/ld+json">{壊れ</script></head><body><div id="root"></div><script>' + 'x' * 999 + '</script></body></html>'
        else: code = 404
        s.send_response(code); s.send_header('Content-Type', ct); s.end_headers(); s.wfile.write(b.encode())

class T(unittest.TestCase):
    def run_site(s, good):
        srv = HTTPServer(('127.0.0.1', 0), type('H', (Base,), {'good': good})); threading.Thread(target=srv.serve_forever, daemon=True).start()
        try: return {c['title']: c['status'] for c in check(f'http://127.0.0.1:{srv.server_port}/')['checks']}
        finally: srv.shutdown(); srv.server_close()
    def test_good(s):
        r = s.run_site(True); s.assertEqual({k: v for k, v in r.items() if v in (NG, WARN)}, {}); s.assertEqual(len(r), 10)
    def test_bad(s):
        r = s.run_site(False)
        for k in ['AIの検索用クローラーを拒否していない', 'JavaScriptなしで本文が読める', '存在しないURLが404を返す', 'サイトマップが正しい', '会社情報を構造化データで示している']: s.assertEqual(r[k], NG, k)
    def test_escape(s):
        h = render([('<b>', {'url': 'x', 'date': 'd', 'pages': 1, 'found': 1, 'limit': 1, 'checks': [{'title': 't', 'status': NG, 'found': '<script>', 'fix': ''}]})], '<i>')
        s.assertNotIn('<script>', h); s.assertNotIn('<b></h2>', h)

if __name__ == '__main__': unittest.main()
