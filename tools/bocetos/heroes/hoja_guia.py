from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 13)
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 18)
# 1) Hoja-guía: lo que pediría por clase y sexo.
rows = [('quieto', 5), ('andar', 8), ('ataque', 6), ('herido', 4), ('caida', 6), ('celebrar', 4)]
BW, BH, LAB = 130, 180, 22
W = 8 * BW + 20; H = 60 + len(rows) * (BH + LAB + 10)
g = Image.new('RGB', (W, H), '#f4efe0'); d = ImageDraw.Draw(g)
d.text((10, 10), 'HOJA GUÍA · guerrero_m  (una por clase y sexo; mirando a la derecha; figura ~160 px; fondo transparente)', font=F, fill='#222')
d.text((10, 30), 'calvo y sin tocado · ropa de un solo color fuerte · piel tono medio · metal gris · su arma en la mano', font=F, fill='#555')
y = 60
for name, n in rows:
    for i in range(n):
        x = 10 + i * BW
        d.rectangle([x + 4, y, x + BW - 4, y + BH], outline='#9a8f74', width=2)
        d.line([x + 4, y + BH - 12, x + BW - 4, y + BH - 12], fill='#cfc6ad')  # línea de pies
        d.rectangle([x + 4, y + BH, x + BW - 4, y + BH + LAB], fill='#3b3326')
        d.text((x + 10, y + BH + 3), f'{name}_{i+1}', font=F, fill='#f4efe0')
    y += BH + LAB + 10
g.save('hoja-guia.png')
# 2) Lámina de revisión con nombre en cada fotograma (formato que entregaría).
src = Image.open('lamina-hoy.png')  # celdas 30x34 a escala 4
cw, ch = 120, 136
cols = ['quieto', 'andar_1', 'andar_3', 'celebrar', 'guardia', 'carga', 'golpe', 'estocada', 'contrab.']
rws = ['guerrero_m', 'guerrero_f', 'picaro_m', 'picaro_f', 'mago_m', 'mago_f', 'clerigo_m', 'explor_f']
out = Image.new('RGB', (120 + cw * len(cols), (ch + 18) * len(rws)), '#e6e0cc'); d = ImageDraw.Draw(out)
for r, rn in enumerate(rws):
    yy = r * (ch + 18)
    d.text((6, yy + ch // 2), rn, font=F, fill='#222')
    for c, cn in enumerate(cols):
        out.paste(src.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)), (120 + c * cw, yy))
        d.rectangle([120 + c * cw + 2, yy + ch, 120 + (c + 1) * cw - 2, yy + ch + 16], fill='#3b3326')
        d.text((120 + c * cw + 6, yy + ch + 1), f'{rn[:3]}·{cn}', font=F, fill='#f4efe0')
out.save('lamina-con-nombres.png')
