# De la hoja del fondo en PNG (tools/fondo.ts) al WebP sin pérdida del juego, comprobando que es igual.
import os
from PIL import Image

png, webp = 'src/assets/fondo.png', 'src/assets/fondo.webp'
a = Image.open(png).convert('RGBA')
semi = sum(a.getchannel('A').histogram()[1:255])
assert semi == 0, f'{semi} píxeles a medio transparentar: el navegador podría redondearlos'
a.save(webp, lossless=True, quality=100, method=6, exact=True)
assert Image.open(webp).convert('RGBA').tobytes() == a.tobytes()
os.remove(png)
print(f'{webp}: {os.path.getsize(webp) // 1024} KB')
