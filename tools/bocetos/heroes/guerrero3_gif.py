import json, os
from PIL import Image, ImageDraw, ImageFont
S = os.environ['S']; D = json.load(open(f'{S}/hoja3.json'))
def foot(g):
    xs = [x for r in g[-3:] for x, c in enumerate(r) if c]; return sum(xs) / len(xs)
q, an, at, he, ca, ce = (D[k] for k in ('quieto', 'andar', 'ataque', 'herido', 'caida', 'celebrar'))
def seqf(k, f):
    if k == 'quieto': s = [0, 1, 2, 3, 2, 1]; return q[s[(f // 3) % len(s)]], f'quieto_{s[(f // 3) % len(s)] + 1}'
    if k == 'andar': i = (f // 1) % 8; return an[i], f'andar_{i + 1}'
    if k == 'ataque': s = [0] * 6 + [1] * 3 + [2] * 4 + [3] * 3 + [4] * 5 + [5] * 4 + [0] * 7; i = s[f % len(s)]; return at[i], f'ataque_{i + 1}'
    if k == 'herido': s = [0] * 8 + [1] * 3 + [2] * 5 + [3] * 4 + [0] * 12; i = s[f % len(s)]; return he[i], f'herido_{i + 1}'
    if k == 'caida': s = [0] * 5 + [1] * 3 + [2] * 3 + [3] * 3 + [4] * 3 + [5] * 15; i = s[f % len(s)]; return ca[i], f'caida_{i + 1}'
    if k == 'celebrar': s = [0] * 4 + [1] * 4 + [2] * 3 + [3] * 4 + [2] * 3 + [3] * 4; i = s[f % len(s)]; return ce[i], f'celebrar_{i + 1}'
K = 6; PW, PH, LAB = 40 * K, 32 * K, 20
Fn = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 13)
kinds = ['quieto', 'andar', 'ataque', 'herido', 'caida', 'celebrar']
frames = []
for f in range(48):
    im = Image.new('RGB', (PW * 3, 2 * (PH + LAB)), '#e6e0cc'); d = ImageDraw.Draw(im)
    for n, k in enumerate(kinds):
        c, r = n % 3, n // 3
        g, nm = seqf(k, f); h = len(g)
        ox = c * PW + PW // 2 - round(foot(g) * K); base = r * (PH + LAB) + PH - 6
        for y in range(h):
            for x, v in enumerate(g[y]):
                if v: d.rectangle([ox + x * K, base - (h - y) * K, ox + x * K + K - 1, base - (h - y) * K + K - 1], fill=v)
        d.rectangle([c * PW + 2, base + 6, (c + 1) * PW - 2, base + LAB + 4], fill='#3b3326')
        d.text((c * PW + 6, base + 8), f'gue·{nm}', font=Fn, fill='#f4efe0')
    frames.append(im)
frames[0].save(f'{S}/guerrero3.gif', save_all=True, append_images=frames[1:], duration=90, loop=0)
# lámina con todos los fotogramas y nombres
rows = [(k, D[k]) for k in kinds]; K2 = 5; CW, CH = 34 * K2, 30 * K2
im = Image.new('RGB', (8 * CW, len(rows) * (CH + 16)), '#e6e0cc'); d = ImageDraw.Draw(im)
for r, (k, fr) in enumerate(rows):
    for c, g in enumerate(fr):
        h = len(g); ox = c * CW + CW // 2 - round(foot(g) * K2); base = r * (CH + 16) + CH - 2
        for y in range(h):
            for x, v in enumerate(g[y]):
                if v: d.rectangle([ox + x * K2, base - (h - y) * K2, ox + x * K2 + K2 - 1, base - (h - y) * K2 + K2 - 1], fill=v)
        d.rectangle([c * CW + 2, base + 1, (c + 1) * CW - 2, base + 15], fill='#3b3326')
        d.text((c * CW + 5, base + 2), f'{k}_{c + 1} {len(g[0])}×{h}', font=Fn, fill='#f4efe0')
im.save(f'{S}/guerrero3-lamina.png')
