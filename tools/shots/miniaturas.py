"""Miniaturas de las salas para la hoja de obras (src/assets/miniaturas/<tipo>.png).

Desde las capturas de `tools/shots/galeria.mjs` (a zoom 4) de nivel 1, ancho 1 y de día:

    NIVELES=1 node tools/shots/galeria.mjs <carpeta> 4173
    python3 tools/shots/miniaturas.py <carpeta>

Cada una se reduce a 1:1 y se recorta al hueco de dentro (sin los muros ni las vigas): 112×92.
El Roble, que tiene su casa aparte, sale de `roble-hojas.mjs`, a la mitad: el roble entero no cabe
de otra forma. En la misma carpeta (vale sola, sin las demás):

    NIVELES=3 ORBES=40 HORAS=dia ZOOM=1 ANCHO=500 ALTO=640 node tools/shots/roble-hojas.mjs <carpeta>

La torre, que es alta y estrecha, se queda con la parte de arriba sobre el cielo; la cámara del
tesoro, a medio llenar.
"""

import sys
from pathlib import Path

from PIL import Image

W, H = 112, 92
src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / "src/assets/miniaturas"
out.mkdir(parents=True, exist_ok=True)


def save(pic, kind):
    # A paleta (sin tramado): el pixel art cabe en 128 colores y pesa la cuarta parte.
    pic = pic.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pic.save(out / f"{kind}.png", optimize=True)
    print(kind, pic.size)


for f in sorted(src.glob("*-a1-n1-dia.png")):
    kind = f.name.split("-")[0]
    if kind.startswith("tesoro_") and kind != "tesoro_o50":
        continue
    kind = kind.split("_")[0]
    im = Image.open(f).convert("RGB")
    im = im.resize((im.width // 4, im.height // 4), Image.NEAREST)
    if kind == "torre":
        pic = Image.new("RGB", (W, H), im.getpixel((2, 2)))
        pic.paste(im.crop((0, 0, im.width, H)), ((W - im.width) // 2, 0))
    else:
        x = (im.width - W) // 2
        pic = im.crop((x, 20, x + W, 20 + H))
    save(pic, kind)

tree = src / "n3-o40-dia.png"
if tree.exists():
    im = Image.open(tree).convert("RGB")
    x, ground = im.width // 2, im.height // 2 + 205
    box = (x - W, ground + 6 - 2 * H, x + W, ground + 6)
    save(im.crop(box).resize((W, H), Image.BOX), "roble")
