# Tráiler v2 (61,6 s, 1080p a 60 fotogramas)

Todo sale del juego con la **Beta activa**: las peleas y los duelos se simulan de verdad y se pintan con su visor, sin
navegador; la taberna se graba con Playwright y el reloj parado. La música está sintetizada. No es parte del juego.

`T` es la carpeta de trabajo, fuera del repositorio. Lleva `fuentes/` (Silkscreen 400 y 700 en TTF: `silk400.ttf`,
`silk700.ttf`), `spec/` (copia de `specs/`), `rec/` (tomas) y `pz/` (piezas).

1. **Compilar** los pintores: `node tools/textos/esbuild.mjs tools/trailer/v2/pelea.ts p1 <spec> lista` y lo mismo con
   `duelo.ts` como `d1` y `piezas.ts` como `pz`. `lista` enseña qué pasa y cuándo en cada pelea.
2. **Peleas:** `python3 tomas.py T [id…]` saca las tomas de `edl.py`; solo rehace las que hayan cambiado.
3. **Taberna:** desde `T`, con `npx vite preview --port 4173` en marcha y una partida en `PARTIDA=<json>`, los guiones de
   `capturas/`. El Palomar necesita el servidor de desarrollo (`PUERTO=4174`).
4. **Música:** `python3 musica.py T/musica.wav`.
5. **Montar:** `./monta.sh T salida.mp4`. Para mirar fotogramas sueltos: `python3 comp.py T <carpeta> <desde> <hasta> <cada>`.

`edl.py` es el guion: qué pelea va en cada tramo, qué instante cae en qué pulso (150 por minuto), a qué velocidad, su
encuadre, sus golpes y los textos. Los jefes no se nombran y solo se anuncia lo que ya se puede jugar.
La partida guardada y el vídeo no se suben.
