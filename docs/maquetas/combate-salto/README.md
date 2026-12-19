# El salto del cuerpo a cuerpo (y el hueco de 1,5 pasos)

Fotogramas del visor de verdad (`salto.ts`), en el encuadre de la pelea en directo con Beta: la
Reina con sus tres esqueletos y dos guerreros delante. El cuerpo a cuerpo ya no anda de ida y
vuelta: **salta** adelante a pegar y **salta atrás** al acabar, de cara al enemigo (un arco bajo:
de 4 a 7 px de la escena según lo que recorre). Los de lejos no se mueven; la carga de los
enemigos sigue igual (lanzada a la ida, andando a la vuelta).

- `salto-esc.png` (escritorio, ×5), de arriba abajo; `salto-mov.png` (móvil, ×2), de izquierda
  a derecha y de arriba abajo: quietos · el héroe salta adelante · salta atrás · un esqueleto
  salta a por él.

Cómo se rehacen los fotogramas (las láminas son cuatro de ellos, recortados):

```sh
node tools/textos/esbuild.mjs docs/maquetas/combate-salto/salto.ts salto <carpeta>
```
