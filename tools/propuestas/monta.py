"""Monta una de las páginas de decidir con sus imágenes, lista para publicar.

  python3 tools/propuestas/monta.py <habilidades|equipo> <fotogramas> <destino>

<fotogramas>: las carpetas que saca `tools/banco.ts` (una por muestra; los iconos, en `iconos/`).
Pide Pillow.
"""
import glob
import json
import os
import re
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor

from PIL import Image, ImageChops, ImageStat

AQUI = os.path.dirname(os.path.abspath(__file__))


def una(a):
    """Una muestra: su animación y su foto fija (el momento que más se aparta del principio)."""
    carpeta, dst = a
    n = os.path.basename(carpeta)
    fs = [Image.open(x).convert('RGB') for x in sorted(glob.glob(carpeta + '/*.png'))]
    fs[0].save(f'{dst}/{n}.webp', save_all=True, append_images=fs[1:], duration=67, loop=0, lossless=True, quality=70, method=4)
    medio = fs[len(fs) // 3 : int(len(fs) * 0.9)]
    difiere = lambda f: sum(ImageStat.Stat(ImageChops.difference(fs[0], f)).mean)
    return n, max(medio, key=difiere), os.path.getsize(f'{dst}/{n}.webp')


if __name__ == '__main__':
    cual, fotos, dst = sys.argv[1:4]
    datos = {'habilidades': 'arboles.js', 'equipo': 'equipo.js'}[cual]
    os.makedirs(dst + '/img', exist_ok=True)
    for f in ('comun.css', 'comun.js', datos):
        shutil.copy(f'{AQUI}/{f}', dst)
    shutil.copy(f'{AQUI}/{cual}.html', dst + '/index.html')
    usados = set(re.findall(r"'([a-z_]+)'", open(f'{AQUI}/{datos}').read()))
    ds = [d.rstrip('/') for d in glob.glob(fotos + '/**/', recursive=True) if os.path.basename(d.rstrip('/')) in usados]
    with ProcessPoolExecutor() as e:
        t = sorted(e.map(una, [(d, dst + '/img') for d in ds]), key=lambda x: x[0])
    # Las fotos fijas, una debajo de otra; y los iconos, con sus cuatro calidades en fila.
    hoja = Image.new('RGB', (172, 72 * len(t)))
    for i, (_, foto, _) in enumerate(t):
        hoja.paste(foto, (0, 72 * i))
    hoja.save(dst + '/img/fotos.webp', lossless=True)
    ic = [f for f in sorted(glob.glob(f'{fotos}/iconos/i_*.png')) if os.path.basename(f)[2:-4] in usados]
    if ic:
        hoja = Image.new('RGBA', (144, 32 * len(ic)))
        for i, f in enumerate(ic):
            hoja.paste(Image.open(f), (0, 32 * i))
        hoja.save(dst + '/img/iconos.png')
    with open(dst + '/fotos.js', 'w') as f:
        f.write('// En qué fila está cada una en `img/fotos.webp` y en `img/iconos.png` (lo escribe `monta.py`).\n')
        f.write('const FOTOS = ' + json.dumps([x[0] for x in t]) + ';\n')
        f.write('const ICONOS = ' + json.dumps([os.path.basename(x)[2:-4] for x in ic]) + ';\n')
    print(len(t), 'muestras,', round(sum(x[2] for x in t) / 1e6, 1), 'MB')
