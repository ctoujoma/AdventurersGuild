import json, sys
from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]
O = json.load(open(f'{S}/otros.json'))
G = {m: json.load(open(f'{S}/g-{m}.json')) for m in ('negro', 'fino', 'sin')}
def trim(g):
    g = [r for r in g]
    while g and not any(g[0]): g.pop(0)
    while g and not any(g[-1]): g.pop()
    cols = [x for x in range(len(g[0])) if any(r[x] for r in g)]
    return [r[cols[0]:cols[-1] + 1] for r in g]
def walk(m):
    n = G[m]['names']; return [G[m]['esp'][n.index(f'andar_{i}')] for i in range(1, 9)]
def idle(m): return G[m]['esp'][0]
cols = [
  ('guerrero · contorno negro', lambda f: walk('negro')[f % 8], idle('negro')),
  ('guerrero · contorno fino', lambda f: walk('fino')[f % 8], idle('fino')),
  ('guerrero · sin contorno', lambda f: walk('sin')[f % 8], idle('sin')),
  ('contrabandista', lambda f: O['contrabandista']['walk1' if f % 8 < 4 else 'walk2'], O['contrabandista']['idle']),
  ('saqueador (hoy)', lambda f: O['saqueador']['walk1' if f % 8 < 4 else 'walk2'], O['saqueador']['idle']),
  ('héroe de hoy', lambda f: O['heroe_hoy']['walk1' if f % 8 < 4 else 'walk2'], O['heroe_hoy']['idle']),
]
K = 6; PW, PH = 34 * K, 32 * K; LAB = 20
Fn = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 12)
def draw(d, g, cx, base):
    g = trim(g); h = len(g); w = len(g[0])
    xs = [x for r in g[-3:] for x, c in enumerate(r) if c]; foot = sum(xs) / len(xs)
    ox = round(cx - foot * K); oy = base - h * K
    for y in range(h):
        for x, c in enumerate(g[y]):
            if c: d.rectangle([ox + x * K, oy + y * K, ox + x * K + K - 1, oy + y * K + K - 1], fill=c)
    return h
frames = []
for f in range(16):
    im = Image.new('RGB', (PW * len(cols), 2 * (PH + LAB)), '#e6e0cc'); d = ImageDraw.Draw(im)
    for c, (name, wk, idl) in enumerate(cols):
        for r, (g, lab) in enumerate([(idl, 'quieto'), (wk(f), 'andar')]):
            base = r * (PH + LAB) + PH - 6
            for yy in range(0, 34, 2):  # rayas cada 2 px de juego para medir
                d.line([c * PW, base - yy * K, c * PW + 6, base - yy * K], fill='#bdb49a')
            h = draw(d, g, c * PW + PW // 2, base)
            d.rectangle([c * PW + 2, base + 6, (c + 1) * PW - 2, base + LAB + 4], fill='#3b3326')
            d.text((c * PW + 5, base + 8), f'{name[:22]} {h}px', font=Fn, fill='#f4efe0')
    frames.append(im)
frames[0].save(f'{S}/comparacion.gif', save_all=True, append_images=frames[1:], duration=110, loop=0)
frames[0].save(f'{S}/comparacion.png')
