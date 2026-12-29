# Tráiler de 60 s

Montaje con escenas reales del juego, música sintetizada y textos en inglés. No es parte del juego. La segunda versión, con lo nuevo, en [`v2/`](v2/README.md), que también tiene la de 1:20.

1. `npm run build && npx vite preview --port 4173` y `npm i --no-save playwright@1.47.2`.
2. Grabar (con el reloj falso de Playwright, fotograma a fotograma, en `rec/` dentro de la carpeta de trabajo):
   - jefes: `node boss3.mjs dragona,reina,jabali 900` y `PRISA=1 node boss3.mjs bestia,ahogado,sierpe 900`;
   - taberna (con una partida en `save478.json`): `node tav3.mjs dia|noche|tormenta`;
   - asaltos: `node raid2.mjs 450` (partida guardada) y `CLASSIC=1 node raid.mjs 540` (partida nueva).
3. Fuentes: pasar a TTF en `fonts/` las del juego (Pixelify 700, Silkscreen 400/700) con fontTools.
4. `python3 music.py tl.json music.wav` y `TRAILER_DIR=<carpeta> python3 comp.py salida.mp4`.

`edl.py` es el guion: qué grabación va en cada tramo, su encuadre y los textos.
