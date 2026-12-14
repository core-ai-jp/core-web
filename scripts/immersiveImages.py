#!/usr/bin/env python3
"""CORE IMMERSIVE の画像を public/immersive/ に書き出す（768/1280/1600 の webp と OGP）。
元画像: ~/マイル/core-immersive-20261214-record/immersive-src/raw/*.png（Codex の画像生成で作った演出イメージ。容量が大きいのでリポジトリ外。IMMERSIVE_SRC で変更可）"""
import glob, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.environ.get('IMMERSIVE_SRC', os.path.expanduser('~/マイル/core-immersive-20261214-record/immersive-src/raw')); OUT = os.path.join(ROOT, 'public', 'immersive')
os.makedirs(OUT, exist_ok=True)
for f in sorted(glob.glob(os.path.join(RAW, '*.png'))):
    name = os.path.splitext(os.path.basename(f))[0]
    im = Image.open(f).convert('RGB')
    for w in (768, 1280, 1600):
        out = os.path.join(OUT, f'{name}-{w}.webp')
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS) if im.width > w else im
        r.save(out, 'WEBP', quality=78 if w < 1600 else 74, method=6)
    print(name, im.size)
# OGP 1200x630
hero = Image.open(os.path.join(RAW, 'hero.png')).convert('RGB')
W, H = 1200, 630
s = max(W / hero.width, H / hero.height)
bg = hero.resize((round(hero.width * s), round(hero.height * s)), Image.LANCZOS)
x = (bg.width - W) // 2; y = (bg.height - H) // 2
bg = bg.crop((x, y, x + W, y + H))
shade = Image.new('L', (W, H))
d = ImageDraw.Draw(shade)
for i in range(H):
    d.line([(0, i), (W, i)], fill=int(40 + 175 * (i / H) ** 1.4))
black = Image.new('RGB', (W, H), (5, 5, 5))
og = Image.composite(black, bg, shade)
d = ImageDraw.Draw(og)
def font(paths, size):
    for p in paths:
        if os.path.exists(p):
            try: return ImageFont.truetype(p, size)
            except Exception: pass
    return ImageFont.load_default()
en_thin = font(['/System/Library/Fonts/HelveticaNeue.ttc'], 66)
en_small = font(['/System/Library/Fonts/HelveticaNeue.ttc'], 20)
ja = font(['/System/Library/Fonts/ヒラギノ角ゴシック W5.ttc', '/System/Library/Fonts/Hiragino Sans GB.ttc'], 40)
def spaced(xy, text, f, fill, sp):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=f, fill=fill); x += d.textlength(ch, font=f) + sp
spaced((72, 398), 'CORE IMMERSIVE', en_thin, (245, 245, 245), 7)
spaced((76, 480), 'BEYOND THE SCREEN.', en_small, (201, 173, 120), 9)
d.text((74, 518), '空間に、生命を。', font=ja, fill=(245, 245, 245))
og.save(os.path.join(OUT, 'og-immersive-v1.jpg'), 'JPEG', quality=86, optimize=True, progressive=True)
print('og ok')
