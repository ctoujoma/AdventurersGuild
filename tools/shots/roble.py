"""Junta las capturas de `roble-hojas.mjs` en las hojas de `capturas/roble/`.

Uso: python3 tools/shots/roble.py <carpeta de capturas> <salida>

En la carpeta, por subcarpetas: `hoja` (todos los niveles, de día y de noche, con 0, 20 y 150 orbes), `niveles`
(cada nivel en grande, con los orbes de `BY_LEVEL`),
`color` (COLORES=1), `nace` (NUEVO=1), `paseo` (PASEO=…) y sueltas (`lejos`, `patio`, `cerca`).
"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
FONT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 16)
BAR = 28


def sheet(name, rows):
    """Una hoja: filas de (rótulo, captura)."""
    rows = [[(t, Image.open(p).convert("RGB")) for t, p in r if p.exists()] for r in rows]
    rows = [r for r in rows if r]
    if not rows:
        return print("falta", name)
    w = max(sum(i.width + 6 for _, i in r) for r in rows)
    h = sum(max(i.height for _, i in r) + BAR + 6 for r in rows)
    o = Image.new("RGB", (w, h), "#1a1524")
    d = ImageDraw.Draw(o)
    y = 0
    for r in rows:
        x = 0
        for t, i in r:
            d.text((x + 6, y + 4), t, fill="#e6d2a6", font=FONT)
            o.paste(i, (x, y + BAR))
            x += i.width + 6
        y += max(i.height for _, i in r) + BAR + 6
    o.save(out / f"{name}.webp", lossless=True, method=4)
    print(name, o.size)


HOUR = {"dia": "día", "noche": "noche"}
sheet(
    "hoja",
    [
        [
            (f"Nivel {n}, {HOUR[k]}, {o} orbes", src / "hoja" / f"n{n}-o{o}-{k}.png")
            for k in HOUR
            for o in (0, 20, 150)
        ]
        for n in range(4)
    ],
)
# (En orden: guerrero, pícaro, mago, clérigo, explorador.)
BY_LEVEL = {0: 0, 1: 15, 2: 40, 3: 77}
TITLES = {0: "Nivel 0: la ruina", 1: "Nivel 1", 2: "Nivel 2", 3: "Nivel 3"}
for k in HOUR:
    ims = [
        (f"{TITLES[n]}, con {o} orbes", src / "niveles" / f"n{n}-o{o}-{k}.png")
        for n, o in BY_LEVEL.items()
    ]
    sheet(f"niveles-{k}", [ims[:2], ims[2:]])
NAMES = {
    "frutos": "Frutos (puesta): coral, orquídea, añil, miel, menta",
    "heraldica": "Heráldica: rojo, morado, azul, dorado, verde",
    "lunas": "Lunas: rosa, lila, celeste, crema, agua",
}
sheet(
    "colores",
    [
        [(f"{t}, {HOUR[k]}", src / "color" / f"color-{c}-n3-o40-{k}.png") for c, t in NAMES.items()]
        for k in HOUR
    ],
)
STEPS = ["yema", "crece", "casi", "ya es orbe", "destello", "se asienta"]
nace = [(t, src / "nace" / f"nace-{i + 1}-noche.png") for i, t in enumerate(STEPS)]
sheet("nace", [nace[:3], nace[3:]])
sheet("cronista", [[(t, src / "paseo" / f"paseo-{i}.png") for i, t in ((0, "deja el atril"), (2, "sube"), (4, "mira los orbes"))]])
sheet("ruina-lejos", [[("Partida nueva: la ruina, de lejos", src / "lejos" / "lejos-n0-o0-dia.png")]])
sheet("patio", [[(HOUR[k], src / "patio" / f"n3-o20-{k}.png") for k in HOUR]])
sheet("dentro", [[(HOUR[k], src / "cerca" / f"n3-o77-{k}.png") for k in HOUR]])
sheet("grande", [[(HOUR[k], src / "grande" / f"n3-o77-{k}.png") for k in HOUR]])
# El terreno sin anexo, entero y de cerca, y la partida real por niveles (`roble.mjs`, en `obras`).
# (En `parcelas/3`, `4` y `5`, el anexo con esos solares: `SOLARES=3 CX=-300 ZOOM=1.5 NIVELES=0`.)
real = lambda n, k: src / "obras" / f"roble-{n}-{k}.png"
sheet("terreno-lejos", [[(f"Partida nueva, {HOUR[k]}", real("inicio", k))] for k in HOUR])
sheet(
    "terreno",
    [
        [(f"{t}, {HOUR[k]}", src / d / f"n0-o0-{k}.png")]
        for d, t in (("terreno-casa", "Junto a la casa"), ("terreno-ruina", "Junto a la ruina"))
        for k in HOUR
    ],
)
sheet(
    "con-anexo",
    [[(f"{TITLES[n]}, {HOUR[k]}", real(f"n{n}", k))] for n, k in ((0, "dia"), (1, "noche"), (3, "dia"))],
)
sheet(
    "anexo-parcelas",
    [
        [(f"Anexo de {n} solares, {HOUR[k]}", src / "parcelas" / str(n) / f"roble-n0-{k}.png")]
        for n, k in ((3, "dia"), (3, "noche"), (4, "dia"), (5, "dia"))
    ],
)
