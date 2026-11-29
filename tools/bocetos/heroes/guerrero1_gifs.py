import sys, math, os, json, numpy as np
MODE = os.environ.get('MODE', 'negro')
sys.path.insert(0, 'tools/bocetos/enemigos')
from PIL import Image, ImageDraw, ImageFont
from calco3 import kmedias, hexc
SRC = Image.open(sys.argv[1]).convert('RGBA'); OUT = sys.argv[2]
A0 = np.array(SRC)
# fuera el ataque_4 de la hoja (la hoz): lo conectado a su cabeza
_m = A0[..., 3] > 128; _seen = np.zeros_like(_m); _st = [(470, 425)]
while _st:
    _y, _x = _st.pop()
    if not (0 <= _y < _m.shape[0] and 0 <= _x < _m.shape[1]) or _seen[_y, _x] or not _m[_y, _x]: continue
    _seen[_y, _x] = True; _st += [(_y + 1, _x), (_y - 1, _x), (_y, _x + 1), (_y, _x - 1)]
print('hoz fuera:', _seen.sum()); A0[_seen, 3] = 0
CON_ARMA = {'quieto_1','quieto_2','quieto_3','quieto_4','quieto_5','ataque_1','ataque_2','ataque_3','ataque_4','celebrar_1','celebrar_2'}
R = [(30, 205), (235, 405), (435, 600), (635, 795), (815, 985), (985, 1190)]
COLS = {
 'quieto': [(13,107),(125,216),(238,329),(350,445),(462,556)],
 'andar': [(12,97),(129,209),(237,325),(353,434),(469,543),(578,658),(687,775),(800,882)],
 'ataque': [(9,97),(121,209),(237,398),(574,662)],
 'herido': [(20,125),(139,220),(251,336),(364,441)],
 'caida': [(20,93),(128,210),(227,335),(335,447),(447,565),(565,700),(700,842)],
 'celebrar': [(16,114),(121,210),(241,329),(353,438)],
}
SC = 162 / 24
def caja(A, x0, x1, y0, y1):
    sub = A[y0:y1, x0:x1, 3] > 128; ys = np.nonzero(sub.any(1))[0]; xs = np.nonzero(sub.any(0))[0]
    return (x0 + xs[0], y0 + ys[0], x0 + xs[-1] + 1, y0 + ys[-1] + 1)
def comps(m):
    lab = np.zeros(m.shape, int); out = []; h, w = m.shape
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        st = [(y, x)]; lab[y, x] = len(out) + 1; pts = []
        while st:
            cy, cx = st.pop(); pts.append((cy, cx))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = len(out) + 1; st.append((ny, nx))
        out.append(np.array(pts))
    return out
MANUAL = {'celebrar_1': ((1040, 102), (994, 50)), 'celebrar_2': ((1046, 132), (990, 188))}
def quita_manual(A, rng, grip, tip):
    x0, x1, y0, y1 = rng; grip = np.array(grip, float); tip = np.array(tip, float)
    sub = A[y0:y1, x0:x1].astype(int); r, g, b = sub[..., 0], sub[..., 1], sub[..., 2]
    dd = tip - grip; L = np.linalg.norm(dd); dn = dd / L
    yy, xx = np.mgrid[y0:y1, x0:x1]; v = np.stack([yy - grip[0], xx - grip[1]], -1)
    along = v @ dn; perp = np.abs(v @ np.array([-dn[1], dn[0]]))
    skin = (r > g + 15) & (g > b) & (r - b > 35) & (r < 210) & (g > 50)
    A[y0:y1, x0:x1, 3][(along > 6) & (along < L + 10) & (perp < 10) & ~skin] = 0
    return (grip[0], grip[1], dn, L)
def quita_arma(A, rng):
    """Borra la espada de la hoja; devuelve (empuñadura y, x en la hoja, dirección unitaria, largo) o None."""
    x0, x1, y0, y1 = rng; sub = A[y0:y1, x0:x1].astype(int)
    r, g, b, al = sub[..., 0], sub[..., 1], sub[..., 2], sub[..., 3]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    m = (al > 128) & (mx - mn < 34) & (mx > 105)
    cs = [c for c in comps(m) if len(c) > 30]
    cs = [c for c in cs if np.linalg.svd(c - c.mean(0), compute_uv=False)[0] > 2.2 * max(1, np.linalg.svd(c - c.mean(0), compute_uv=False)[1])]
    if not cs: return None
    c = max(cs, key=len).astype(float)
    mu = c.mean(0); d = np.linalg.svd(c - mu)[2][0]
    t = (c - mu) @ d; e1, e2 = mu + d * t.min(), mu + d * t.max()
    body = np.argwhere((al > 128) & ~m).mean(0)
    grip, tip = (e1, e2) if np.linalg.norm(e1 - body) < np.linalg.norm(e2 - body) else (e2, e1)
    dd = tip - grip; L = np.linalg.norm(dd); dn = dd / L
    yy, xx = np.mgrid[:sub.shape[0], :sub.shape[1]]
    v = np.stack([yy - grip[0], xx - grip[1]], -1)
    along = v @ dn; perp = np.abs(v @ np.array([-dn[1], dn[0]]))
    skin = (r > g + 15) & (g > b) & (r - b > 35) & (r < 210) & (g > 50)
    kill = (along > 4) & (along < L + 8) & (perp < 9) & ~skin
    A[y0:y1, x0:x1, 3][kill] = 0
    return (grip[0] + y0, grip[1] + x0, dn, L)
def paleta(A, boxes, n, keep):
    a = A.astype(float); op = a[..., 3] > 200
    px = np.vstack([a[y0:y1, x0:x1, :3][op[y0:y1, x0:x1]] for x0, y0, x1, y1 in boxes])
    sel = px[np.random.default_rng(1).choice(len(px), min(len(px), 20000), replace=False)]
    return [hexc(c) for c in kmedias(sel, n)] + list(keep)
lum = lambda c: sum(int(c[j:j + 2], 16) * w for j, w in ((1, .3), (3, .59), (5, .11)))
def reduce(A, box, pal, S=SC):
    """Como encoge.directo, pero devuelve también el origen (para llevar puntos de la hoja al calco)."""
    a = A.astype(float); P = np.array([[int(c[j:j + 2], 16) for j in (1, 3, 5)] for c in pal], float)
    pre = a.copy(); pre[..., :3] *= pre[..., 3:4] / 255
    img = Image.fromarray(pre.astype(np.uint8), 'RGBA')
    x0, y0, x1, y1 = box; m = a[y0:y1, x0:x1, 3] > 128
    ys = np.nonzero(m.any(1))[0]; bot = y0 + ys[-1] + 1
    low = m[max(0, ys[-1] - int(3 * S)):ys[-1] + 1]; left = x0 + np.nonzero(low.any(0))[0][0]
    fx0 = left - S * np.ceil((left - x0) / S); fy1 = bot
    w = int(np.ceil((x1 - fx0) / S)); h = int(np.ceil((fy1 - y0) / S)); fy0 = fy1 - h * S
    r = np.array(img.resize((w, h), Image.BOX, box=(fx0, fy0, fx0 + w * S, fy1))).astype(float)
    g = [[None] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            al = r[y, x, 3]
            if al >= 128: g[y][x] = pal[int(np.argmin(((P - r[y, x, :3] * 255 / al) ** 2).sum(1)))]
    dark = min(pal, key=lum); g0 = [q[:] for q in g]
    def oscuro(c):
        v = np.array([int(c[j:j + 2], 16) for j in (1, 3, 5)], float) * 0.5
        return pal[int(np.argmin(((P - v) ** 2).sum(1)))]
    for y in range(h):
        for x in range(w):
            if MODE == 'sin': break
            if g0[y][x] and (MODE == 'fino' or lum(g0[y][x]) < 140) and any(not (0 <= y + dy < h and 0 <= x + dx < w) or not g0[y + dy][x + dx] for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0))):
                g[y][x] = dark if MODE == 'negro' else oscuro(g0[y][x])
    return g, fx0, fy0
# --- armas pintadas a 24 px ---
INK = '#1c1820' if MODE == 'negro' else '#3a3038'
def dib(g, pts):
    for (x, y, c) in pts:
        if 0 <= y < len(g) and 0 <= x < len(g[0]): g[y][x] = c
def grow(g, pad):
    h, w = len(g), len(g[0])
    return [[None] * (w + 2 * pad) for _ in range(pad)] + [[None] * pad + row + [None] * pad for row in g] + [[None] * (w + 2 * pad) for _ in range(pad)]
def linea(x0, y0, dx, dy, n0, n1):
    out = []
    for k in range(int(n0 * 4), int(n1 * 4) + 1):
        t = k / 4; p = (round(x0 + dx * t), round(y0 + dy * t))
        if p not in out: out.append(p)
    return out
def arma(g, gx, gy, dx, dy, kind):
    """Pinta el arma desde la empuñadura (gx, gy) en dirección (dx, dy), con contorno."""
    px_, py_ = -dy, dx
    if px_ < 0 or (abs(px_) < 0.2 and py_ > 0): px_, py_ = -px_, -py_
    pts = []
    if kind == 'espada':
        pts += [(x, y, '#5a3a22') for x, y in linea(gx, gy, dx, dy, -1.5, 0.5)]
        pts += [(round(gx + dx * 1.2 + px_ * s), round(gy + dy * 1.2 + py_ * s), '#d8a43a') for s in (-1, 0, 1)]
        pts += [(x, y, '#e4e9ef') for x, y in linea(gx, gy, dx, dy, 2, 10)]
    elif kind == 'hacha':
        pts += [(x, y, '#7a4e2c') for x, y in linea(gx, gy, dx, dy, -1.5, 8)]
        for s in (1, 2):
            for t in (6, 7, 8):
                pts.append((round(gx + dx * t + px_ * s), round(gy + dy * t + py_ * s), '#c4cad4' if s == 1 else '#eef2f6'))
        pts.append((round(gx + dx * 7 + px_ * 3), round(gy + dy * 7 + py_ * 3), '#eef2f6'))
    elif kind == 'maza':
        pts += [(x, y, '#7a4e2c') for x, y in linea(gx, gy, dx, dy, -1.5, 6)]
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                pts.append((round(gx + dx * 7.5 + a), round(gy + dy * 7.5 + b), '#9aa1ac' if (a + b) % 2 else '#d6dbe2'))
    # contorno solo alrededor del arma, en huecos vacíos
    mine = {(x, y) for x, y, _ in pts}
    dib(g, pts)
    for x, y in list(mine):
        for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + ddx, y + ddy)
            if q not in mine and 0 <= q[1] < len(g) and 0 <= q[0] < len(g[0]) and g[q[1]][q[0]] is None:
                g[q[1]][q[0]] = INK
def al_cinto(g, kind):
    """Andando sin arma en la hoja: envainada al cinto (espada) o colgada (hacha, maza)."""
    h = len(g); ys = range(h)
    cols = [x for x in range(len(g[0])) if any(g[y][x] for y in ys)]
    cx = (cols[0] + cols[-1]) / 2; y = round(h * 0.52)
    xs = [x for x in range(len(g[0])) if g[y][x]]; bx = xs[0] + 2 if xs else cx
    if kind == 'espada': arma(g, bx, y, -0.45, 0.89, 'espada')
    else: arma(g, bx, y, -0.3, 0.95, kind)
def trim(g):
    while g and not any(g[0]): g.pop(0)
    while g and not any(g[-1]): g.pop()
    cols = [x for x in range(len(g[0])) if any(r[x] for r in g)]
    return [r[cols[0]:cols[-1] + 1] for r in g]
names, rngs = [], []
for (k, xs), (y0, y1) in zip(COLS.items(), R):
    for i, (x0, x1) in enumerate(xs):
        names.append(f'{k}_{i+1}'); rngs.append((max(0, x0 - 4), min(SRC.width, x1 + 4), y0, y1))
A1 = A0.copy(); infos = [quita_manual(A1, r_, *MANUAL[n]) if n in MANUAL else quita_arma(A1, r_) if n in CON_ARMA else None for n, r_ in zip(names, rngs)]
print('con arma:', [n for n, i in zip(names, infos) if i])
boxes = [caja(A1, *r_) for r_ in rngs]
pal = paleta(A1, boxes, 15, ())
base = []
for bx, inf in zip(boxes, infos):
    g, fx0, fy0 = reduce(A1, bx, pal); pad = 12; g = grow(g, pad)
    hand = None
    if inf:
        gy, gx, dn, L = inf; hand = ((gx - fx0) / SC + pad, (gy - fy0) / SC + pad, dn[1], dn[0])
    base.append((g, hand))
def variant(kind):
    out = []
    for n, (g, hand) in zip(names, base):
        g = [r[:] for r in g]
        if hand: arma(g, round(hand[0]), round(hand[1]), hand[2], hand[3], kind)
        elif n.startswith('andar') or n.startswith('herido'): al_cinto(g, kind)
        out.append(trim(g))
    return out
VAR = [(k, variant(k)) for k in ('espada', 'hacha', 'maza')]
json.dump({'names': names, 'esp': VAR[0][1]}, open(OUT.replace('.gif', '.json'), 'w'))
def pie(g):
    xs = [x for row in g[-3:] for x, c in enumerate(row) if c]; return sum(xs) / len(xs)
seq = lambda k: [names.index(f'{k}_{i}') for i in range(1, len(COLS[k]) + 1)]
q, an, at, he, ca, ce = (seq(k) for k in COLS)
def panel(k, f):
    if k == 'quieto': pp = q + q[-2:0:-1]; return pp[(f // 2) % len(pp)]
    if k == 'andar': return an[f % len(an)]
    if k == 'ataque': s = [q[0]] * 8 + [at[0]] * 3 + [at[1]] * 3 + [at[2]] * 6 + [at[3]] * 6 + [q[0]] * 14; return s[f % len(s)]
    if k == 'herido': s = [q[0]] * 10 + [he[0]] * 3 + [he[1]] * 3 + [he[2]] * 3 + [he[3]] * 5 + [q[0]] * 16; return s[f % len(s)]
    if k == 'caida': s = [q[0]] * 6 + sum(([c] * 3 for c in ca), []) + [ca[-1]] * 13; return s[f % len(s)]
    if k == 'celebrar': s = [ce[0]] * 4 + [ce[1]] * 4 + [ce[2]] * 3 + [ce[3]] * 3 + [ce[2]] * 3 + [ce[3]] * 3; return s[f % len(s)]
K = 5; PW, PH = 44 * K, 34 * K; LAB = 18; RL = 64; N = 40
Fn = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 12)
kinds = list(COLS); frames = []
for f in range(N):
    im = Image.new('RGB', (RL + PW * len(kinds), len(VAR) * (PH + LAB)), '#e6e0cc'); d = ImageDraw.Draw(im)
    for r, (vn, FR) in enumerate(VAR):
        d.text((6, r * (PH + LAB) + PH // 2), vn, font=Fn, fill='#222')
        for c, k in enumerate(kinds):
            i = panel(k, f); g = FR[i]; h = len(g)
            ox = RL + c * PW + PW // 2 - round(pie(g) * K); oy = r * (PH + LAB) + PH - 6 - h * K
            for y in range(h):
                for x, col in enumerate(g[y]):
                    if col: d.rectangle([ox + x * K, oy + y * K, ox + x * K + K - 1, oy + y * K + K - 1], fill=col)
            d.rectangle([RL + c * PW + 2, r * (PH + LAB) + PH, RL + (c + 1) * PW - 2, r * (PH + LAB) + PH + LAB - 2], fill='#3b3326')
            d.text((RL + c * PW + 6, r * (PH + LAB) + PH + 2), f'{vn[:3]}·{names[i]}', font=Fn, fill='#f4efe0')
    frames.append(im)
frames[0].save(OUT, save_all=True, append_images=frames[1:], duration=100, loop=0)
frames[22].save(OUT.replace('.gif', '-f22.png')); frames[16].save(OUT.replace('.gif', '-f16.png'))
